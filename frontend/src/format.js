export const MAX_FILE_SIZE = 50 * 1024

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

export function formatNumber(value) {
  return value.toLocaleString('en-US')
}
