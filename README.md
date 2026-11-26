# magDaNA

**Files that survive in DNA.** magDaNA stores any file as DNA letters (A, C, G, T) using a DNA Fountain code, damages the DNA the way real synthesis and sequencing would, and then recovers the original file byte for byte.

Hackathon ASCS project by Guțu Ana (frontend) and Pașa Mădălina (backend).

The project is judged on **bits per nucleotide at zero decode errors**: how much data each DNA letter carries while every file still comes back perfectly.

## How it works

1. **Encode.** The file is split into 32-byte chunks. Each DNA strand carries the XOR of a few chunks, chosen by a seed and a Robust Soliton distribution (`c = 0.03`, `delta = 0.05`).
2. **Strand layout (152 letters).** 8-letter seed, 128-letter payload, 16 letters of Reed-Solomon check bytes. Bits map to letters as `00→A`, `01→C`, `10→G`, `11→T`.
3. **Screening.** Strands must have 40–60% G/C and no letter repeated more than 3 times in a row. Strands that fail are skipped and the next seed is used.
4. **Redundancy.** Extra strands are generated on top of the chunk count, so the file survives lost and damaged strands.
5. **Channel.** The simulator loses whole strands and adds substitutions, insertions and deletions.
6. **Decode.** Reed-Solomon fixes or rejects each read, then Gaussian elimination over XOR rebuilds the chunks. The result counts as recovered only if its SHA-256 matches the original.

## Running it

You need **Python 3.12+** and **Node.js 20.19+ or 22.12+**. Run the backend and the frontend in two separate terminals, from the repo root.

### Backend (port 8000)

macOS:

```bash
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --reload --port 8000
```

Windows (PowerShell):

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

The venv and install steps are only needed the first time. Check that it works at `http://localhost:8000/docs`.

### Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev
```

On Windows use `npm.cmd` instead of `npm`. Open `http://localhost:5173`. The frontend reaches the backend through the Vite proxy (`/api` → port 8000), so no CORS setup is needed.

If the backend isn't running, the page shows a banner saying so. To work on the frontend without the backend, set `USE_MOCK = true` in `frontend/src/api.js`.

## The demo

1. **Upload** a file (max 50 KB) and choose the redundancy.
2. **Encode** to see the strand count, bits per nucleotide and a colored strand preview.
3. **Corrupt it** with the error sliders: strand loss, substitution, insertion, deletion and a random seed.
4. **Decode** to see whether the file came back, with the original and decoded image side by side.
5. **Experiment results** show the sweep: success rate by redundancy and the zero-error score per error setting.

## Running the experiment sweep

From the repo root:

```bash
backend/.venv/bin/python experiments/sweep.py
```

On Windows: `backend\.venv\Scripts\python.exe experiments\sweep.py`

It tests 10 redundancy levels × 3 error settings × 20 trials on a 16 KB test file and takes about a minute. Every trial uses a fixed seed, so the results are the same on every computer. It writes `experiments/results.json`, which the page reads, and a CSV copy in `experiments/results/` that isn't committed.

Options: `--file path/to/file` to use your own file, `--trials N`, `--quick` for a fast check.

## Current results

Lowest redundancy where all 20 trials recovered the file:

| Error setting | Redundancy | Bits per nucleotide |
|---|---|---|
| Loss 5% only | 10% | 1.529 |
| Light: loss 2%, substitution 0.1%, insertion 0.05%, deletion 0.05% | 30% | 1.295 |
| Default: loss 5%, substitution 0.5%, insertion 0.1%, deletion 0.1% | 70% | 0.990 |

Bits per nucleotide counts every letter of every strand (seed, payload and check bytes); primers are not included.

## Project structure

| Folder | What's in it | Owner |
|---|---|---|
| `frontend/` | React + Vite web app | Ana |
| `backend/` | FastAPI server, encoder, decoder and channel (`app/core/`) | Mădălina |
| `experiments/` | Sweep script and results | Ana |
| `docs/api-contract.md` | The API agreed between frontend and backend | both |

Any change to the API contract is agreed by both of us before it is pushed.
