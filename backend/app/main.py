import hashlib
import json
import uuid
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel

from app.core import (
    CHUNK_SIZE,
    STRAND_LENGTH,
    bits_per_nucleotide,
    decode_detailed,
    encode as encode_file,
    simulate_detailed,
)

app = FastAPI(title="magDaNA API")

MAX_UPLOAD = 50 * 1024
RESULTS = Path(__file__).resolve().parents[2] / "experiments" / "results.json"
jobs = {}


class SimulateRequest(BaseModel):
    job_id: str
    loss: float = 0.05
    substitution: float = 0.005
    insertion: float = 0.001
    deletion: float = 0.001
    seed: int = 1


class DecodeRequest(BaseModel):
    job_id: str


def get_job(job_id):
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Unknown job_id")
    return jobs[job_id]


def check_rate(name, value):
    if not 0 <= value <= 1:
        raise HTTPException(status_code=400, detail=f"{name} must be between 0 and 1")


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/encode")
async def encode(file: UploadFile = File(...), redundancy: float = Form(0.10)):
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="File is empty")
    if len(data) > MAX_UPLOAD:
        raise HTTPException(status_code=413, detail="File is larger than 50 KB")
    if not 0 <= redundancy <= 3:
        raise HTTPException(status_code=400, detail="redundancy must be between 0 and 3")

    strands = encode_file(data, redundancy)
    job_id = uuid.uuid4().hex[:8]
    digest = hashlib.sha256(data).hexdigest()
    chunk_count = -(-len(data) // CHUNK_SIZE)
    jobs[job_id] = {
        "filename": file.filename or "file.bin",
        "data": data,
        "sha256": digest,
        "chunk_count": chunk_count,
        "strands": strands,
        "reads": list(strands),  # until /api/simulate runs, the reads are perfect
        "recovered": None,
    }
    total = len(strands) * STRAND_LENGTH
    return {
        "job_id": job_id,
        "filename": file.filename,
        "file_size": len(data),
        "chunk_count": chunk_count,
        "strand_count": len(strands),
        "strand_length": STRAND_LENGTH,
        "total_nucleotides": total,
        "bits_per_nucleotide": round(bits_per_nucleotide(len(data), strands), 3),
        "sha256": digest,
        "preview": strands[:20],
    }


@app.post("/api/simulate")
def simulate(req: SimulateRequest):
    job = get_job(req.job_id)
    for name in ("loss", "substitution", "insertion", "deletion"):
        check_rate(name, getattr(req, name))

    pairs = simulate_detailed(
        job["strands"], req.loss, req.substitution, req.insertion, req.deletion, req.seed
    )
    reads = [corrupted for _, corrupted in pairs if corrupted is not None]
    job["reads"] = reads
    job["recovered"] = None
    examples = [
        {"original": original, "corrupted": corrupted}
        for original, corrupted in pairs
        if corrupted is not None and corrupted != original
    ][:5]
    return {
        "reads_count": len(reads),
        "lost_strands": len(pairs) - len(reads),
        "examples": examples,
    }


@app.post("/api/decode")
def decode(req: DecodeRequest):
    job = get_job(req.job_id)
    result = decode_detailed(job["reads"], job["chunk_count"], len(job["data"]), job["sha256"])
    recovered = result["data"]
    job["recovered"] = recovered
    success = recovered is not None
    return {
        "success": success,
        "recovered_chunks": result["recovered_chunks"],
        "chunk_count": job["chunk_count"],
        "rejected_reads": result["rejected_reads"],
        "sha256_original": job["sha256"],
        "sha256_recovered": hashlib.sha256(recovered).hexdigest() if success else None,
        "download_url": f"/api/download/{req.job_id}" if success else None,
    }


@app.get("/api/download/{job_id}")
def download(job_id: str):
    job = get_job(job_id)
    if job["recovered"] is None:
        raise HTTPException(status_code=404, detail="Nothing recovered yet; run /api/decode first")
    safe = "".join(c for c in job["filename"] if c.isalnum() or c in "._-") or "recovered.bin"
    return Response(
        content=job["recovered"],
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{safe}"'},
    )


@app.get("/api/results")
def results():
    if not RESULTS.exists():
        return []
    return json.loads(RESULTS.read_text())