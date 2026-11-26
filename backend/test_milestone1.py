"""Milestone 1: encode a file -> drop strands -> decode -> SHA-256 matches.

Run from inside backend\\ :
    .\\.venv\\Scripts\\python.exe test_milestone1.py
    .\\.venv\\Scripts\\python.exe test_milestone1.py path\\to\\some_file.png
"""

import hashlib
import math
import os
import sys
import time

from app.core import bits_per_nucleotide, decode, decode_detailed, encode, simulate
from app.core.codec import CHUNK_SIZE, passes_screening


def run(data, redundancy, loss, sub=0.0, ins=0.0, dele=0.0, trials=10):
    k = math.ceil(len(data) / CHUNK_SIZE)
    strands = encode(data, redundancy)
    want = hashlib.sha256(data).hexdigest()
    ok, wrong, start = 0, 0, time.time()
    for seed in range(1, trials + 1):
        reads = simulate(strands, loss, sub, ins, dele, seed)
        got = decode(reads, k, len(data), want)  # passing the hash: a wrong file counts as failed
        if got is None:
            continue
        if got == data:
            ok += 1
        else:
            wrong += 1  # must always stay 0
    secs = (time.time() - start) / trials
    print(f"  redundancy={redundancy:.2f} loss={loss:.2f} sub={sub} ins={ins} del={dele}: "
          f"{ok}/{trials} recovered, {wrong} wrong files, {secs:.2f}s per decode")
    return ok, wrong


def main():
    if len(sys.argv) > 1:
        data = open(sys.argv[1], "rb").read()
    else:
        data = os.urandom(16 * 1024)  # 16 KB = 512 chunks
    k = math.ceil(len(data) / CHUNK_SIZE)
    strands = encode(data, 0.10)
    print(f"File: {len(data)} bytes, {k} chunks, {len(strands)} strands of "
          f"{len(strands[0])} nt, {bits_per_nucleotide(len(data), strands):.3f} bits/nt")
    print(f"First strand: {strands[0]}")

    print("\nScreening: every strand has GC 40-60% and no letter more than 3 times in a row")
    assert all(passes_screening(s) for s in strands), "a strand failed screening"
    print("  OK")

    print("\nSanity: no errors at all")
    assert decode(strands, k, len(data)) == data, "decode with no errors failed"
    print("  OK")

    print("\nMilestone 1: drop 5% of strands")
    ok, wrong = run(data, 0.10, 0.05)
    assert wrong == 0

    print("\nLighter errors (sub 0.1%, ins 0.05%, del 0.05%)")
    for redundancy in (0.10, 0.20, 0.30):
        run(data, redundancy, 0.05, 0.001, 0.0005, 0.0005)

    print("\nThe contract's default errors (sub 0.5%, ins 0.1%, del 0.1%)")
    for redundancy in (0.30, 0.70):
        run(data, redundancy, 0.05, 0.005, 0.001, 0.001)


if __name__ == "__main__":
    main()