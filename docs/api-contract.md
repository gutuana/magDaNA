# magDaNA API contract

Base URL in development: `http://localhost:8000`. The frontend calls `/api/...` through the Vite proxy.

## Rules

- Field names use `snake_case`.
- Rates are fractions from 0 to 1 (`0.05` means 5%). The frontend converts to percent for display.
- Errors use FastAPI's default shape: `{ "detail": "message" }` with a 4xx/5xx status.
- Maximum upload size for the demo: 50 KB.
- Any change to this file is agreed by both members before it is pushed.

## GET /api/health

Response:

```json
{ "status": "ok" }
```

## POST /api/encode

Request: `multipart/form-data`

| Field | Type | Default |
|---|---|---|
| `file` | file | required |
| `redundancy` | number | `0.10` |

`redundancy` must be between 0 and 3, otherwise the response is a 400 error.

Response:

```json
{
  "job_id": "abc123",
  "filename": "cat.png",
  "file_size": 16000,
  "chunk_count": 500,
  "strand_count": 550,
  "strand_length": 152,
  "total_nucleotides": 83600,
  "bits_per_nucleotide": 1.531,
  "sha256": "9f86d081884c7d65...",
  "preview": ["ACGTTGCA...", "TTGACGTA..."]
}
```

`preview` holds at most 20 strands.

Each strand is 152 letters: an 8-letter seed, a 128-letter payload (32 bytes) and 16 letters of Reed-Solomon check bytes (4 bytes). Read `strand_length` from the response instead of assuming it.

## POST /api/simulate

Request: `application/json`

```json
{
  "job_id": "abc123",
  "loss": 0.05,
  "substitution": 0.005,
  "insertion": 0.001,
  "deletion": 0.001,
  "seed": 1
}
```

Response:

```json
{
  "reads_count": 523,
  "lost_strands": 27,
  "examples": [
    { "original": "ACGTTGCA...", "corrupted": "ACTTTGCA..." }
  ]
}
```

Every field except `job_id` is optional; a missing field uses the value shown above. Rates must be between 0 and 1, otherwise the response is a 400 error.

These defaults are harsh: with them, decoding needs about 70% redundancy. For the demo use the light setting: `loss` 0.02, `substitution` 0.001, `insertion` 0.0005, `deletion` 0.0005, which recovers every time at 30% redundancy.

`examples` holds at most 5 pairs, taken from reads that have at least one error.

## POST /api/decode

Request: `application/json`

```json
{ "job_id": "abc123" }
```

Response:

```json
{
  "success": true,
  "recovered_chunks": 500,
  "chunk_count": 500,
  "rejected_reads": 12,
  "sha256_original": "9f86d081884c7d65...",
  "sha256_recovered": "9f86d081884c7d65...",
  "download_url": "/api/download/abc123"
}
```

When decoding fails, `success` is `false`, `sha256_recovered` and `download_url` are `null`, and `recovered_chunks` shows how far it got.

A file only counts as recovered if its SHA-256 matches the original, so `success: true` always means the two hashes are identical.

If `/api/simulate` hasn't been called for this job, the decoder uses the strands without errors.

## GET /api/download/{job_id}

Returns the recovered file as `application/octet-stream` with the original filename (characters other than letters, digits, `.`, `_` and `-` are removed).

Returns 404 if `/api/decode` hasn't recovered the file yet.

## GET /api/results

Returns the contents of `experiments/results.json`, or `[]` if the sweep has not run yet:

```json
[
  { "redundancy": 0.10, "loss": 0.05, "substitution": 0.005, "trials": 20, "successes": 20, "bits_per_nucleotide": 1.66 }
]
```