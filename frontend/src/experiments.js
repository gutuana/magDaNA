export const SERIES_COLORS = {
  light: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
  dark: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
}

export function trimPercent(fraction) {
  return `${Number((fraction * 100).toFixed(2))}%`
}

export function errorLabel(row) {
  const parts = [`loss ${trimPercent(row.loss)}`]
  if (row.substitution) parts.push(`sub ${trimPercent(row.substitution)}`)
  if (row.insertion) parts.push(`ins ${trimPercent(row.insertion)}`)
  if (row.deletion) parts.push(`del ${trimPercent(row.deletion)}`)
  return parts.join(', ')
}

export function buildChart(rows) {
  const labels = [...new Set(rows.map(errorLabel))]
  const byRedundancy = new Map()
  for (const row of rows) {
    const x = Number((row.redundancy * 100).toFixed(2))
    if (!byRedundancy.has(x)) byRedundancy.set(x, { redundancy: x })
    byRedundancy.get(x)[errorLabel(row)] = Math.round((row.successes / row.trials) * 100)
  }
  const points = [...byRedundancy.values()].sort((a, b) => a.redundancy - b.redundancy)
  return { labels, points }
}

export function sortRows(rows) {
  return [...rows].sort(
    (a, b) => errorLabel(a).localeCompare(errorLabel(b)) || a.redundancy - b.redundancy,
  )
}

export function bestPerSetting(rows) {
  const groups = new Map()
  for (const row of rows) {
    const label = errorLabel(row)
    if (!groups.has(label)) groups.set(label, [])
    groups.get(label).push(row)
  }
  return [...groups.entries()].map(([label, group]) => {
    const perfect = group
      .filter((row) => row.trials > 0 && row.successes === row.trials)
      .sort((a, b) => a.redundancy - b.redundancy)
    return { label, best: perfect[0] ?? null }
  })
}
