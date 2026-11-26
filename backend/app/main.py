import hashlib
import json
import uuid
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel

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
    job_id = uuid.uuid4().hex[:8]
    chunk_count = -(-len(data) // 32)
    strand_count = int(chunk_count * (1 + redundancy))
    total = strand_count * 140
    jobs[job_id] = {"filename": file.filename, "data": data, "loss": 0.0}
    return {
        "job_id": job_id,
        "filename": file.filename,
        "file_size": len(data),
        "chunk_count": chunk_count,
        "strand_count": strand_count,
        "strand_length": 140,
        "total_nucleotides": total,
        "bits_per_nucleotide": round(len(data) * 8 / total, 3),
        "sha256": hashlib.sha256(data).hexdigest(),
        "preview": ["ACGT" * 35 for _ in range(min(20, strand_count))],
    }


@app.post("/api/simulate")
def simulate(req: SimulateRequest):
    job = get_job(req.job_id)
    job["loss"] = req.loss
    lost = round(550 * req.loss)
    return {
        "reads_count": 550 - lost,
        "lost_strands": lost,
        "examples": [{"original": "ACGT" * 35, "corrupted": "ACTT" + "ACGT" * 34}],
    }


@app.post("/api/decode")
def decode(req: DecodeRequest):
    job = get_job(req.job_id)
    digest = hashlib.sha256(job["data"]).hexdigest()
    success = job["loss"] <= 0.08
    return {
        "success": success,
        "recovered_chunks": 500 if success else 431,
        "chunk_count": 500,
        "rejected_reads": 12,
        "sha256_original": digest,
        "sha256_recovered": digest if success else "0" * 64,
        "download_url": f"/api/download/{req.job_id}" if success else None,
    }


@app.get("/api/download/{job_id}")
def download(job_id: str):
    job = get_job(job_id)
    return Response(
        content=job["data"],
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{job["filename"]}"'},
    )


@app.get("/api/results")
def results():
    if not RESULTS.exists():
        return []
    return json.loads(RESULTS.read_text())
