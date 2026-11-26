"""Channel simulator: strand loss, substitutions, insertions, deletions.

All rates are fractions (0.005 = 0.5%). Substitution, insertion and deletion
rates are per letter; loss is per strand.
"""

import random

_BASES = "ACGT"


def corrupt_strand(strand: str, rng: random.Random,
                   substitution: float, insertion: float, deletion: float) -> str:
    out = []
    for letter in strand:
        if rng.random() < insertion:
            out.append(rng.choice(_BASES))
        if rng.random() < deletion:
            continue
        if rng.random() < substitution:
            letter = rng.choice([b for b in _BASES if b != letter])
        out.append(letter)
    return "".join(out)


def simulate_detailed(strands: list[str], loss: float = 0.05, substitution: float = 0.005,
                      insertion: float = 0.001, deletion: float = 0.001, seed: int = 1):
    """Returns a list of (original, corrupted) pairs; corrupted is None if the strand was lost."""
    rng = random.Random(seed)
    pairs = []
    for strand in strands:
        if rng.random() < loss:
            pairs.append((strand, None))
        else:
            pairs.append((strand, corrupt_strand(strand, rng, substitution, insertion, deletion)))
    return pairs


def simulate(strands: list[str], loss: float = 0.05, substitution: float = 0.005,
             insertion: float = 0.001, deletion: float = 0.001, seed: int = 1) -> list[str]:
    """Returns the surviving reads in shuffled order (a sequencer gives no order)."""
    pairs = simulate_detailed(strands, loss, substitution, insertion, deletion, seed)
    reads = [corrupted for _, corrupted in pairs if corrupted is not None]
    random.Random(seed + 1).shuffle(reads)
    return reads