export function alignStrands(original, read) {
  const n = original.length
  const m = read.length
  const cost = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = 0; i <= n; i++) cost[i][0] = i
  for (let j = 0; j <= m; j++) cost[0][j] = j
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const diagonal = cost[i - 1][j - 1] + (original[i - 1] === read[j - 1] ? 0 : 1)
      cost[i][j] = Math.min(diagonal, cost[i - 1][j] + 1, cost[i][j - 1] + 1)
    }
  }

  const steps = []
  let i = n
  let j = m
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0) {
      const same = original[i - 1] === read[j - 1]
      if (cost[i][j] === cost[i - 1][j - 1] + (same ? 0 : 1)) {
        steps.push({ type: same ? 'match' : 'substitution', original: original[i - 1], read: read[j - 1] })
        i--
        j--
        continue
      }
    }
    if (i > 0 && cost[i][j] === cost[i - 1][j] + 1) {
      steps.push({ type: 'deletion', original: original[i - 1], read: null })
      i--
    } else {
      steps.push({ type: 'insertion', original: null, read: read[j - 1] })
      j--
    }
  }
  return steps.reverse()
}

export function countErrors(steps) {
  const counts = { substitution: 0, insertion: 0, deletion: 0 }
  for (const step of steps) {
    if (step.type !== 'match') counts[step.type]++
  }
  return counts
}
