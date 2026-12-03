import {randomKey} from './code-lines'

/** A caption is stored as text blocks, so the room writes it in place under what it describes. */
export interface CaptionLine {
  _type: 'block'
  _key: string
  style: 'normal'
  markDefs: []
  children: [{_type: 'span'; _key: string; text: string; marks: []}]
}

function lineText(line: unknown): string {
  const children = (line as {children?: unknown} | null)?.children
  if (!Array.isArray(children)) return ''
  return children
    .map((child: {text?: unknown}) => (typeof child?.text === 'string' ? child.text : ''))
    .join('')
}

/** A caption as plain text, whether it is stored as text blocks or, as before 0.9.0, one string. */
export function captionToText(caption: unknown): string {
  if (typeof caption === 'string') return caption
  return Array.isArray(caption) ? caption.map(lineText).filter(Boolean).join(' ') : ''
}

/** Plain text as a caption of one line. */
export function textToCaption(text: string, keyGenerator: () => string = randomKey): CaptionLine[] {
  return [
    {
      _type: 'block',
      _key: keyGenerator(),
      style: 'normal',
      markDefs: [],
      children: [
        {
          _type: 'span',
          _key: keyGenerator(),
          text: text.replace(/\s*[\r\n]+\s*/g, ' ').trim(),
          marks: [],
        },
      ],
    },
  ]
}
