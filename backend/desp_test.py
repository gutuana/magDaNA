"""Run magDaNA strands through DeSP (a realistic DNA storage channel) and decode.

DeSP lives OUTSIDE this repo. Usage, from inside backend\\ :
    .\\.venv\\Scripts\\python.exe desp_test.py D:\\univer\\DeSP
    .\\.venv\\Scripts\\python.exe desp_test.py D:\\univer\\DeSP path\\to\\image.png 0.3
"""

import hashlib
import math
import os
import sys
import time

from app.core import bits_per_nucleotide, decode_detailed, encode
from app.core.codec import CHUNK_SIZE


def load_desp(path):
    """Build DeSP's default pipeline: synthesis -> PCR -> sampling -> sequencing."""
    sys.path.insert(0, path)
    import Model.config as config
    from Model.Model import (DNA_Channel_Model, PCRer, Sampler, Sequencer,
                             Synthesizer)
    arg = config.DEFAULT_PASSER
    return DNA_Channel_Model([
        ("synthesizing", Synthesizer(arg)),
        ("pcring", PCRer(arg=arg)),
        ("sampling", Sampler(arg=arg)),
        ("sequencing", Sequencer(arg)),
    ])


def desp_reads(model, strands):
    """DeSP output -> flat list of reads (every copy of every read)."""
    out = model(strands, print_state=False)
    reads, missing = [], 0
    for item in out:
        copies = [(n, seq) for n, _, seq in item["re"] if n > 0]
        if not copies:
            missing += 1
        for n, seq in copies:
            reads.extend([seq] * n)
    return reads, missing


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return
    desp_path = sys.argv[1]
    data = open(sys.argv[2], "rb").read() if len(sys.argv) > 2 else os.urandom(16 * 1024)
    redundancy = float(sys.argv[3]) if len(sys.argv) > 3 else 0.3
    k = math.ceil(len(data) / CHUNK_SIZE)
    sha = hashlib.sha256(data).hexdigest()
    model = load_desp(desp_path)

    strands = encode(data, redundancy)
    print(f"File {len(data)} bytes, {len(strands)} strands, redundancy {redundancy}, "
          f"{bits_per_nucleotide(len(data), strands):.3f} bits/nt")
    ok = 0
    for trial in range(1, 6):
        t = time.time()
        reads, missing = desp_reads(model, strands)
        result = decode_detailed(reads, k, len(data), sha)
        ok += result["data"] is not None
        print(f"  trial {trial}: {len(reads)} reads, {missing} strands never read, "
              f"{result['rejected_reads']} reads rejected -> "
              f"{'recovered' if result['data'] else 'FAILED'} ({time.time() - t:.1f}s)")
    print(f"{ok}/5 recovered")


if __name__ == "__main__":
    main()