/** A Code Block stores its code as `lines`: one text block per line, so the room edits it in place. */
export interface CodeLine {
  _type: 'block'
  _key: string
  style: 'normal'
  markDefs: []
  children: [{_type: 'span'; _key: string; text: string; marks: []}]
}

export function randomKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function codeLine(text: string, key: string, spanKey: string): CodeLine {
  return {
    _type: 'block',
    _key: key,
    style: 'normal',
    markDefs: [],
    children: [{_type: 'span', _key: spanKey, text, marks: []}],
  }
}

function lineText(line: unknown): string {
  const children = (line as {children?: unknown} | null)?.children
  if (!Array.isArray(children)) return ''
  return children.map((child: {text?: unknown}) => (typeof child?.text === 'string' ? child.text : '')).join('')
}

/** The code a Code Block holds, as one string. */
export function linesToCode(lines: unknown): string {
  return Array.isArray(lines) ? lines.map(lineText).join('\n') : ''
}

/**
 * Code as lines. A line that hasn't changed keeps the keys it had in `previous`, so rewriting one
 * line leaves the rest alone. Always at least one line, as an empty Code Block still has one to type in.
 */
export function codeToLines(
  code: string,
  previous: unknown = undefined,
  keyGenerator: () => string = randomKey,
): CodeLine[] {
  const before = Array.isArray(previous) ? previous : []
  return code.split(/\r\n|\r|\n/).map((text, index) => {
    const was = before[index] as Partial<CodeLine> | undefined
    const span = Array.isArray(was?.children) && was.children.length === 1 ? was.children[0] : undefined
    return codeLine(
      text,
      typeof was?._key === 'string' ? was._key : keyGenerator(),
      typeof span?._key === 'string' ? span._key : keyGenerator(),
    )
  })
}
