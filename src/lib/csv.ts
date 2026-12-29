// Quote cells and neutralise spreadsheet formulas.
const cell = (value: string | number | null) => {
  let text = value == null ? '' : String(value)
  if (/^[=+\-@]/.test(text)) text = `'${text}`
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function toCsv(headers: string[], rows: Record<string, string | number | null>[]): string {
  return [
    headers.join(','),
    ...rows.map((row) => headers.map((key) => cell(row[key] ?? null)).join(',')),
  ].join('\n')
}
