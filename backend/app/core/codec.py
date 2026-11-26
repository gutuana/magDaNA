"""DNA fountain encoder and decoder.

Strand layout (36 bytes = 144 letters):
    seed (2 bytes = 8 letters) | payload (32 bytes) | Reed-Solomon (2 bytes)

Each payload is the XOR of `d` file chunks. The seed is enough to rebuild
which chunks were used, so the decoder never needs a lookup table.
"""

import hashlib
import math
import random

from reedsolo import ReedSolomonError, RSCodec

CHUNK_SIZE = 32
SEED_BYTES = 2
RS_BYTES = 2
STRAND_BYTES = SEED_BYTES + CHUNK_SIZE + RS_BYTES
STRAND_LENGTH = STRAND_BYTES * 4
MAX_SEED = 2 ** (8 * SEED_BYTES)

SOLITON_C = 0.03
SOLITON_DELTA = 0.05

# The seed is scrambled before it is written, so consecutive seeds 0, 1, 2...
# don't all start with AAAAAAAA. Multiplying by an odd number mod 2^16 and
# XOR-ing a constant can be undone exactly.
_SEED_MULT = 40503
_SEED_MULT_INV = pow(_SEED_MULT, -1, MAX_SEED)
_SEED_XOR = 0xA5C3

_rs = RSCodec(RS_BYTES)
_BASES = "ACGT"
_BASE_VALUE = {b: i for i, b in enumerate(_BASES)}


# ---------- bits <-> letters (00->A, 01->C, 10->G, 11->T) ----------

def bytes_to_dna(data: bytes) -> str:
    return "".join(
        _BASES[(byte >> shift) & 3] for byte in data for shift in (6, 4, 2, 0)
    )


def dna_to_bytes(strand: str) -> bytes:
    out = bytearray()
    for i in range(0, len(strand), 4):
        value = 0
        for letter in strand[i:i + 4]:
            value = (value << 2) | _BASE_VALUE[letter]
        out.append(value)
    return bytes(out)


def scramble_seed(seed: int) -> int:
    return ((seed * _SEED_MULT) % MAX_SEED) ^ _SEED_XOR


def unscramble_seed(value: int) -> int:
    return ((value ^ _SEED_XOR) * _SEED_MULT_INV) % MAX_SEED


# ---------- Robust Soliton degree distribution ----------

def robust_soliton_cdf(k: int, c: float = SOLITON_C, delta: float = SOLITON_DELTA):
    """Cumulative probabilities for degrees 1..k."""
    r = c * math.log(k / delta) * math.sqrt(k)
    spike = max(1, min(k, int(round(k / r)))) if r > 0 else k
    weights = []
    for d in range(1, k + 1):
        rho = 1 / k if d == 1 else 1 / (d * (d - 1))
        if d < spike:
            tau = r / (d * k)
        elif d == spike:
            tau = r * math.log(r / delta) / k if r > delta else 0.0
        else:
            tau = 0.0
        weights.append(rho + tau)
    total = sum(weights)
    cdf, running = [], 0.0
    for w in weights:
        running += w / total
        cdf.append(running)
    cdf[-1] = 1.0
    return cdf


def chunks_for_seed(seed: int, k: int, cdf) -> list[int]:
    """Which chunks a strand with this seed combines. Encoder and decoder share it."""
    rng = random.Random(seed)
    x = rng.random()
    degree = next(i + 1 for i, p in enumerate(cdf) if x <= p)
    return rng.sample(range(k), degree)


# ---------- screening ----------

def passes_screening(strand: str, gc_min=0.40, gc_max=0.60, max_run=3) -> bool:
    gc = (strand.count("G") + strand.count("C")) / len(strand)
    if not gc_min <= gc <= gc_max:
        return False
    run = 1
    for a, b in zip(strand, strand[1:]):
        run = run + 1 if a == b else 1
        if run > max_run:
            return False
    return True


# ---------- encoder ----------

def split_chunks(data: bytes) -> list[int]:
    """File -> list of 32-byte chunks as integers (last one zero-padded)."""
    padded = data + b"\x00" * (-len(data) % CHUNK_SIZE)
    return [
        int.from_bytes(padded[i:i + CHUNK_SIZE], "big")
        for i in range(0, len(padded), CHUNK_SIZE)
    ]


def encode(data: bytes, redundancy: float = 0.10, screen: bool = True) -> list[str]:
    """Return DNA strands for `data`, with `redundancy` extra strands (0.10 = +10%).

    With `screen`, strands that fail passes_screening() are skipped and the
    next seed is tried. The decoder doesn't care which seeds were skipped.
    """
    if not data:
        raise ValueError("data is empty")
    chunks = split_chunks(data)
    k = len(chunks)
    cdf = robust_soliton_cdf(k)
    wanted = math.ceil(k * (1 + redundancy))
    strands = []
    seed = 0
    while len(strands) < wanted:
        if seed >= MAX_SEED:
            raise ValueError("ran out of seeds; file too large or screening too strict")
        payload = 0
        for index in chunks_for_seed(seed, k, cdf):
            payload ^= chunks[index]
        message = scramble_seed(seed).to_bytes(SEED_BYTES, "big") + payload.to_bytes(CHUNK_SIZE, "big")
        strand = bytes_to_dna(bytes(_rs.encode(message)))
        seed += 1
        if screen and not passes_screening(strand):
            continue
        strands.append(strand)
    return strands


# ---------- decoder ----------

def read_strand(read: str):
    """Read -> (seed, payload, was_corrected), or None if the read is rejected."""
    if len(read) != STRAND_LENGTH or any(b not in _BASE_VALUE for b in read):
        return None
    try:
        message, _, errata = _rs.decode(dna_to_bytes(read))
    except ReedSolomonError:
        return None
    seed = unscramble_seed(int.from_bytes(message[:SEED_BYTES], "big"))
    payload = int.from_bytes(message[SEED_BYTES:], "big")
    return seed, payload, len(errata) > 0


def _eliminate(rows):
    """Gaussian elimination over XOR.

    rows: list of (chunk_mask, payload). Returns (pivots, checks).
    pivots maps the highest chunk bit of a row to (mask, payload).
    Every row that adds no new information becomes a check: (origin, passed),
    where origin is a bitmask of the input rows that were combined, and
    passed is False if those rows contradict each other.
    """
    pivots = {}
    checks = []
    for i, (mask, payload) in enumerate(rows):
        origin = 1 << i
        while mask:
            top = mask.bit_length() - 1
            if top not in pivots:
                pivots[top] = (mask, payload, origin)
                break
            p_mask, p_payload, p_origin = pivots[top]
            mask ^= p_mask
            payload ^= p_payload
            origin ^= p_origin
        else:
            checks.append((origin, payload == 0))
    return pivots, checks


def _bits(x):
    """Positions of the set bits in x."""
    while x:
        low = x & -x
        yield low.bit_length() - 1
        x ^= low


def _solve(pivots, k):
    """Back-substitution. Returns the list of chunk values (None where unknown)."""
    values = [None] * k
    for top in sorted(pivots):
        mask, payload, _ = pivots[top]
        rest = mask ^ (1 << top)
        ok = True
        while rest:
            low = rest.bit_length() - 1
            if values[low] is None:
                ok = False
                break
            payload ^= values[low]
            rest ^= 1 << low
        if ok:
            values[top] = payload
    return values


def decode_detailed(reads: list[str], chunk_count: int, file_size: int,
                    sha256: str | None = None, max_rounds: int = 50) -> dict:
    """Decode reads back into the file.

    If `sha256` (hex) is given, a result whose hash doesn't match counts as a
    failure, so a wrong file is never reported as recovered.
    Returns {"data": bytes or None, "recovered_chunks": int, "rejected_reads": int}.
    """
    k = chunk_count
    cdf = robust_soliton_cdf(k)
    clean, corrected = {}, {}
    rejected = 0
    for read in reads:
        parsed = read_strand(read)
        if parsed is None:
            rejected += 1
            continue
        seed, payload, was_corrected = parsed
        (corrected if was_corrected else clean).setdefault(seed, payload)

    # Reads that needed no RS correction are trusted, so they go in first.
    # A 2-byte RS code sometimes "fixes" a read into the wrong strand, so the
    # corrected reads are suspects until a passing check confirms them.
    rows, suspect = [], []
    for group, is_suspect in ((clean, False), (corrected, True)):
        for seed, payload in group.items():
            mask = 0
            for index in chunks_for_seed(seed, k, cdf):
                mask |= 1 << index
            rows.append((mask, payload))
            suspect.append(is_suspect)

    confirmed, dropped = set(), set()
    data, recovered = None, 0
    for _ in range(max_rounds):
        active = [i for i in range(len(rows)) if i not in dropped]
        suspect_mask = 0
        for pos, i in enumerate(active):
            if suspect[i]:
                suspect_mask |= 1 << pos
        pivots, checks = _eliminate([rows[i] for i in active])

        # A passing check means every row in it is almost surely correct.
        for origin, passed in checks:
            if passed:
                confirmed.update(active[p] for p in _bits(origin & suspect_mask))
        # A failing check contains at least one bad row among its unconfirmed suspects.
        failing = []
        for origin, passed in checks:
            if not passed:
                cands = [active[p] for p in _bits(origin & suspect_mask)
                         if active[p] not in confirmed]
                if cands:
                    failing.append(cands)

        if failing:
            singles = {c[0] for c in failing if len(c) == 1}
            if singles:
                dropped |= singles
            else:
                count = {}
                for cands in failing:
                    for c in cands:
                        count[c] = count.get(c, 0) + 1
                dropped.add(max(count, key=count.get))
            continue

        values = _solve(pivots, k)
        recovered = sum(v is not None for v in values)
        if recovered < k:
            break
        if any(not passed for _, passed in checks):
            break  # contradictions we could not pin on a suspect
        candidate = b"".join(v.to_bytes(CHUNK_SIZE, "big") for v in values)[:file_size]
        if sha256 is None or hashlib.sha256(candidate).hexdigest() == sha256:
            data = candidate
            break
        # Hash mismatch: a bad suspect slipped in unchecked. Drop the
        # unconfirmed suspects that are being used, then try again.
        used = {active[p] for _, _, origin in pivots.values()
                for p in _bits(origin & suspect_mask)}
        unconfirmed = used - confirmed
        if not unconfirmed:
            break
        dropped |= unconfirmed

    return {"data": data, "recovered_chunks": recovered, "rejected_reads": rejected}


def decode(reads: list[str], chunk_count: int, file_size: int,
           sha256: str | None = None) -> bytes | None:
    """Return the decoded file, or None if decoding failed."""
    return decode_detailed(reads, chunk_count, file_size, sha256)["data"]


def bits_per_nucleotide(file_size: int, strands: list[str]) -> float:
    return file_size * 8 / sum(len(s) for s in strands)