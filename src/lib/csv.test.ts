import { describe, expect, it } from 'vite-plus/test'

import { toCsv } from '#/lib/csv'

describe('toCsv', () => {
  it('quotes commas and escapes embedded quotes', () => {
    expect(toCsv(['a', 'b'], [{ a: 'x,y', b: 'say "hi"' }])).toBe('a,b\n"x,y","say ""hi"""')
  })

  it('neutralises formula cells and renders nulls as empty', () => {
    expect(toCsv(['a', 'b'], [{ a: '=SUM(A1)', b: null }])).toBe("a,b\n'=SUM(A1),")
  })
})
