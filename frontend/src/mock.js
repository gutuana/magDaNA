const strand = (n) =>
  Array.from({ length: 140 }, (_, i) => "ACGT"[(i * 7 + n * 13 + ((i * n) % 5)) % 4]).join("");

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function mockHealth() {
  await wait(100);
  return { status: "ok" };
}

export async function mockEncode(file, redundancy) {
  await wait(600);
  const chunkCount = Math.max(1, Math.ceil(file.size / 32));
  const strandCount = Math.ceil(chunkCount * (1 + redundancy));
  const totalNucleotides = strandCount * 140;
  return {
    job_id: "mock-job",
    filename: file.name,
    file_size: file.size,
    chunk_count: chunkCount,
    strand_count: strandCount,
    strand_length: 140,
    total_nucleotides: totalNucleotides,
    bits_per_nucleotide: Number(((file.size * 8) / totalNucleotides).toFixed(3)),
    sha256: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
    preview: Array.from({ length: 20 }, (_, i) => strand(i + 1)),
  };
}

export async function mockSimulate(params) {
  await wait(500);
  const lost = Math.round(550 * params.loss);
  return {
    reads_count: 550 - lost,
    lost_strands: lost,
    examples: Array.from({ length: 5 }, (_, i) => {
      const original = strand(i + 1);
      const pos = 20 + i * 17;
      const swap = original[pos] === "A" ? "T" : "A";
      return { original, corrupted: original.slice(0, pos) + swap + original.slice(pos + 1) };
    }),
  };
}

export async function mockDecode(params) {
  await wait(800);
  const success = params.loss <= 0.08;
  return {
    success,
    recovered_chunks: success ? 500 : 431,
    chunk_count: 500,
    rejected_reads: 12,
    sha256_original: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
    sha256_recovered: success
      ? "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"
      : "0000000000000000000000000000000000000000000000000000000000000000",
    download_url: success ? "/api/download/mock-job" : null,
  };
}

export const mockResults = [0.03, 0.05, 0.08, 0.1, 0.15].flatMap((redundancy) =>
  [0.02, 0.05].map((loss) => ({
    redundancy,
    loss,
    substitution: 0.005,
    trials: 20,
    successes: Math.min(20, Math.round(20 * Math.min(1, redundancy / (loss * 2)))),
    bits_per_nucleotide: Number((1.83 / (1 + redundancy)).toFixed(3)),
  }))
);
