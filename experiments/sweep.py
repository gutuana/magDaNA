import argparse
import csv
import hashlib
import json
import random
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.core import CHUNK_SIZE, bits_per_nucleotide, decode, encode, simulate  # noqa: E402

ERROR_SETTINGS = [
    {"name": "loss only", "loss": 0.05, "substitution": 0.0, "insertion": 0.0, "deletion": 0.0},
    {"name": "light", "loss": 0.02, "substitution": 0.001, "insertion": 0.0005, "deletion": 0.0005},
    {"name": "default", "loss": 0.05, "substitution": 0.005, "insertion": 0.001, "deletion": 0.001},
]

REDUNDANCIES = [0.03, 0.05, 0.08, 0.10, 0.15, 0.20, 0.30, 0.50, 0.70, 1.00]

FIELDS = [
    "redundancy",
    "loss",
    "substitution",
    "insertion",
    "deletion",
    "trials",
    "successes",
    "bits_per_nucleotide",
    "seconds_per_decode",
]


def load_data(args):
    if args.file:
        return Path(args.file).read_bytes(), Path(args.file).name
    return random.Random(2026).randbytes(args.size * 1024), f"random {args.size} KB"


def run_cell(data, strands, setting, trials):
    chunk_count = -(-len(data) // CHUNK_SIZE)
    digest = hashlib.sha256(data).hexdigest()
    successes = 0
    start = time.time()
    for seed in range(1, trials + 1):
        reads = simulate(
            strands,
            setting["loss"],
            setting["substitution"],
            setting["insertion"],
            setting["deletion"],
            seed,
        )
        if decode(reads, chunk_count, len(data), digest) == data:
            successes += 1
    return successes, (time.time() - start) / trials


def lowest_perfect(rows, setting):
    perfect = [
        row
        for row in rows
        if row["successes"] == row["trials"]
        and all(row[key] == setting[key] for key in ("loss", "substitution", "insertion", "deletion"))
    ]
    return min(perfect, key=lambda row: row["redundancy"]) if perfect else None


def main():
    parser = argparse.ArgumentParser(description="magDaNA redundancy x error-rate sweep")
    parser.add_argument("--file", help="file to encode (default: random bytes)")
    parser.add_argument("--size", type=int, default=16, help="size in KB of the random test data")
    parser.add_argument("--trials", type=int, default=20, help="trials per setting")
    parser.add_argument("--quick", action="store_true", help="3 trials and fewer settings, for a fast check")
    parser.add_argument("--out", default=str(ROOT / "experiments" / "results.json"))
    args = parser.parse_args()

    trials = 3 if args.quick else args.trials
    redundancies = [0.05, 0.10, 0.30] if args.quick else REDUNDANCIES
    data, label = load_data(args)
    chunk_count = -(-len(data) // CHUNK_SIZE)
    print(f"Data: {label}, {len(data)} bytes, {chunk_count} chunks, {trials} trials per setting\n")

    rows = []
    for redundancy in redundancies:
        strands = encode(data, redundancy)
        bits = round(bits_per_nucleotide(len(data), strands), 3)
        for setting in ERROR_SETTINGS:
            successes, seconds = run_cell(data, strands, setting, trials)
            rows.append(
                {
                    "redundancy": redundancy,
                    "loss": setting["loss"],
                    "substitution": setting["substitution"],
                    "insertion": setting["insertion"],
                    "deletion": setting["deletion"],
                    "trials": trials,
                    "successes": successes,
                    "bits_per_nucleotide": bits,
                    "seconds_per_decode": round(seconds, 3),
                }
            )
            print(
                f"  redundancy {redundancy:>5.0%}  {setting['name']:<9}  "
                f"{successes:>2}/{trials}  {bits:.3f} bits/nt  {seconds:.2f}s per decode"
            )

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(rows, indent=2) + "\n")

    csv_path = out.parent / "results" / "sweep.csv"
    csv_path.parent.mkdir(parents=True, exist_ok=True)
    with csv_path.open("w", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows)

    print(f"\nSaved {out} and {csv_path}\n")
    print(f"Lowest redundancy with {trials}/{trials} recovered:")
    for setting in ERROR_SETTINGS:
        best = lowest_perfect(rows, setting)
        if best:
            print(f"  {setting['name']:<9}  {best['redundancy']:.0%}  ->  {best['bits_per_nucleotide']:.3f} bits/nt")
        else:
            print(f"  {setting['name']:<9}  none of the tested redundancies")


if __name__ == "__main__":
    main()
