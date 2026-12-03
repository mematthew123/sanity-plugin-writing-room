import {describe, expect, it} from 'vitest'
import {codeToLines, linesToCode} from './code-lines'

describe('code as lines', () => {
  it('goes there and back unchanged, blank lines and indentation included', () => {
    const code = 'function a() {\n\n  return 1\n}\n'
    expect(linesToCode(codeToLines(code))).toBe(code)
  })

  it('reads Windows line endings as lines', () => {
    expect(codeToLines('a\r\nb').map((line) => line.children[0].text)).toEqual(['a', 'b'])
  })

  it('is one empty line when there is no code, and no code when there are no lines', () => {
    expect(codeToLines('')).toHaveLength(1)
    expect(linesToCode(undefined)).toBe('')
  })

  it('keeps the keys of the lines that were there, so one edit rewrites one line', () => {
    const before = codeToLines('a\nb\nc')
    const after = codeToLines('a\nB\nc\nd', before)
    expect(after.slice(0, 3).map((line) => line._key)).toEqual(before.map((line) => line._key))
    expect(after[1]!.children[0]._key).toBe(before[1]!.children[0]._key)
    expect(new Set(after.map((line) => line._key)).size).toBe(4)
  })
})
