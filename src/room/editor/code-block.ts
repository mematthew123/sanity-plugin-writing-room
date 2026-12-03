import {type EditorSnapshot, type Path, useEditor, useEditorSelector} from '@portabletext/editor'
import {defineBehavior, forward, raise} from '@portabletext/editor/behaviors'
import {getFocusTextBlock, isSelectionCollapsed} from '@portabletext/editor/selectors'
import {getNode, getSibling} from '@portabletext/editor/traversal'
import {getTextBlockText} from '@portabletext/editor/utils'
import {useEffect, useState} from 'react'
import {codeToLines, randomKey} from '../../code-lines'
import {ROOM_BLOCKS} from './allows'

/** The field of a Code Block the room writes in: one text block per line of code. */
export const CODE_LINES_FIELD = 'lines'

export function isCodeBlockType(type: unknown): boolean {
  return (ROOM_BLOCKS.codeBlock as readonly unknown[]).includes(type)
}

type Keyed = {_key: string}

/** The line of code the caret is on, and the Code Block around it. */
export function focusCodeLine(snapshot: EditorSnapshot) {
  const focus = getFocusTextBlock(snapshot)
  if (!focus || focus.path.length < 3 || focus.path.at(-2) !== CODE_LINES_FIELD) return undefined
  const blockPath = focus.path.slice(0, -2)
  const block = getNode(snapshot, blockPath)?.node as
    (Keyed & {_type?: string; lines?: unknown}) | undefined
  if (!block || !isCodeBlockType(block._type) || !Array.isArray(block.lines)) return undefined
  const lines = block.lines as Array<Keyed & {children?: unknown}>
  const index = lines.findIndex((line) => line._key === focus.node._key)
  if (index === -1) return undefined
  const text = (line: (typeof lines)[number]) =>
    getTextBlockText(line as Parameters<typeof getTextBlockText>[0])
  const isEmpty = (line: (typeof lines)[number] | undefined) => !!line && text(line) === ''
  /** Nothing but the indentation a new line starts with. */
  const isBlank = (line: (typeof lines)[number] | undefined) => !!line && text(line).trim() === ''
  return {
    blockPath,
    linesPath: [...blockPath, CODE_LINES_FIELD] as Path,
    lines,
    index,
    isFirst: index === 0,
    isLast: index === lines.length - 1,
    isEmpty,
    isBlank,
  }
}

export function inCodeBlock(snapshot: EditorSnapshot): boolean {
  return !!focusCodeLine(snapshot)
}

function caretIn(blockPath: Path, spanKey: string) {
  const point = {path: [...blockPath, 'children', {_key: spanKey}] as Path, offset: 0}
  return {anchor: point, focus: point}
}

/** A new Code Block with one empty line, and the caret on that line. */
export function newCodeBlockEvents(type: string, keyGenerator: () => string = randomKey) {
  const key = keyGenerator()
  const [line] = codeToLines('', undefined, keyGenerator)
  return [
    {
      type: 'insert.block',
      block: {_type: type, _key: key, language: 'text', [CODE_LINES_FIELD]: [line]},
      placement: 'auto',
      select: 'none',
    },
    {
      type: 'select',
      at: caretIn([{_key: key}, CODE_LINES_FIELD, {_key: line!._key}], line!.children[0]._key),
    },
  ] as const
}

/** An empty paragraph beside a block, with the caret in it. */
export function paragraphBeside(
  snapshot: EditorSnapshot,
  blockPath: Path,
  position: 'before' | 'after',
) {
  const {schema, keyGenerator} = snapshot.context
  const key = keyGenerator()
  const spanKey = keyGenerator()
  return [
    raise({
      type: 'insert',
      at: blockPath,
      position,
      value: {
        _type: schema.block.name,
        _key: key,
        style: schema.styles[0]?.name ?? 'normal',
        markDefs: [],
        children: [{_type: schema.span.name, _key: spanKey, text: '', marks: []}],
      },
    }),
    raise({type: 'select', at: caretIn([...blockPath.slice(0, -1), {_key: key}], spanKey)}),
  ]
}

type KeyEvent = {
  key: string
  altKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
}
const bare = (event: KeyEvent) =>
  !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey

/**
 * A blank line belongs in code, so one Enter on an empty line stays. A third Enter after two blank
 * lines at the end is the Writer leaving: the blank lines go, and writing carries on below. A line
 * holding only the indentation it started with is blank too.
 */
const leaveOnThirdEnter = defineBehavior({
  on: 'insert.break',
  guard: ({snapshot}) => {
    if (!isSelectionCollapsed(snapshot)) return false
    const code = focusCodeLine(snapshot)
    if (!code || !code.isLast || code.lines.length < 3) return false
    const last = code.lines.at(-1)!
    const before = code.lines.at(-2)!
    if (!code.isBlank(last) || !code.isBlank(before)) return false
    return {
      blockPath: code.blockPath,
      drop: [last, before].map((line) => [...code.linesPath, {_key: line._key}]),
    }
  },
  actions: [
    ({snapshot}, {blockPath, drop}) => [
      ...drop.map((at) => raise({type: 'delete.block', at})),
      ...paragraphBeside(snapshot, blockPath, 'after'),
    ],
  ],
})

const leaveOnModEnter = defineBehavior({
  on: 'keyboard.keydown',
  guard: ({snapshot, event}) => {
    const {key, metaKey, ctrlKey, altKey, shiftKey} = event.originEvent
    if (key !== 'Enter' || !(metaKey || ctrlKey) || altKey || shiftKey) return false
    const code = focusCodeLine(snapshot)
    return code ? {blockPath: code.blockPath} : false
  },
  actions: [({snapshot}, {blockPath}) => paragraphBeside(snapshot, blockPath, 'after')],
})

/** A Code Block at the very start or end of the piece has no line beside it to arrow into, so one is made. */
const arrowOutOfTheEdge = defineBehavior({
  on: 'keyboard.keydown',
  guard: ({snapshot, event}) => {
    const {key} = event.originEvent
    if ((key !== 'ArrowDown' && key !== 'ArrowUp') || !bare(event.originEvent)) return false
    if (!isSelectionCollapsed(snapshot)) return false
    const code = focusCodeLine(snapshot)
    if (!code) return false
    const down = key === 'ArrowDown'
    if (down ? !code.isLast : !code.isFirst) return false
    if (getSibling(snapshot, code.blockPath, {direction: down ? 'next' : 'previous'})) return false
    return {blockPath: code.blockPath, position: down ? ('after' as const) : ('before' as const)}
  },
  actions: [({snapshot}, {blockPath, position}) => paragraphBeside(snapshot, blockPath, position)],
})

const TAB = '  '

const tabIndents = defineBehavior({
  on: 'keyboard.keydown',
  guard: ({snapshot, event}) =>
    event.originEvent.key === 'Tab' &&
    bare(event.originEvent) &&
    isSelectionCollapsed(snapshot) &&
    inCodeBlock(snapshot),
  actions: [() => [raise({type: 'insert.text', text: TAB})]],
})

/** The spaces and tabs a line of code starts with, and where that line's text is. */
function focusLineIndent(snapshot: EditorSnapshot) {
  const focus = getFocusTextBlock(snapshot)
  if (!focus || !inCodeBlock(snapshot)) return undefined
  const first = focus.node.children[0]
  if (!first) return undefined
  const indent = /^[ \t]*/.exec(getTextBlockText(focus.node))![0]
  return {
    indent,
    spanPath: [...focus.path, 'children', {_key: first._key}] as Path,
    spanKey: first._key,
  }
}

/** A new line of code starts as far in as the line it came from. */
const enterKeepsIndent = defineBehavior({
  on: 'insert.break',
  guard: ({snapshot}) => {
    if (!isSelectionCollapsed(snapshot)) return false
    const line = focusLineIndent(snapshot)
    const caret = snapshot.context.selection?.focus
    if (!line || !caret) return false
    // Only what is before the caret: whatever is after it goes down to the new line by itself.
    const onFirstSpan = (caret.path.at(-1) as Keyed | undefined)?._key === line.spanKey
    const indent = onFirstSpan ? line.indent.slice(0, caret.offset) : line.indent
    return indent ? {indent} : false
  },
  actions: [({event}, {indent}) => [forward(event), raise({type: 'insert.text', text: indent})]],
})

/** Shift+Tab takes one step of indentation off the line, and never moves focus out of the code. */
const shiftTabOutdents = defineBehavior({
  on: 'keyboard.keydown',
  guard: ({snapshot, event}) => {
    const {key, shiftKey, altKey, ctrlKey, metaKey} = event.originEvent
    if (key !== 'Tab' || !shiftKey || altKey || ctrlKey || metaKey) return false
    if (!isSelectionCollapsed(snapshot)) return false
    const line = focusLineIndent(snapshot)
    if (!line) return false
    const step = line.indent.startsWith('\t') ? 1 : /^ */.exec(line.indent)![0].length
    return {spanPath: line.spanPath, length: Math.min(step, TAB.length)}
  },
  actions: [
    (_, {spanPath, length}) =>
      length === 0
        ? []
        : [
            raise({
              type: 'delete',
              at: {anchor: {path: spanPath, offset: 0}, focus: {path: spanPath, offset: length}},
            }),
          ],
  ],
})

/** Backspace in a Code Block with nothing in it takes the block away, so a stray ``` is one key to undo. */
const backspaceRemovesEmpty = defineBehavior({
  on: 'delete.backward',
  guard: ({snapshot}) => {
    if (!isSelectionCollapsed(snapshot)) return false
    const code = focusCodeLine(snapshot)
    if (!code || code.lines.length !== 1 || !code.isEmpty(code.lines[0])) return false
    return {blockPath: code.blockPath}
  },
  actions: [
    ({snapshot}, {blockPath}) => [
      ...paragraphBeside(snapshot, blockPath, 'after'),
      raise({type: 'delete.block', at: blockPath}),
    ],
  ],
})

/** Pasted into code, text stays exactly as it was: a line for a line, its indentation kept, no formatting. */
const pasteAsCode = defineBehavior({
  on: 'clipboard.paste',
  guard: ({snapshot, event}) => {
    if (!inCodeBlock(snapshot)) return false
    const text = event.originEvent.dataTransfer.getData('text/plain')
    return text ? {text} : false
  },
  actions: [
    ({snapshot}, {text}) => [
      raise({
        type: 'insert.blocks',
        blocks: codeToLines(text, undefined, snapshot.context.keyGenerator),
        placement: 'auto',
        select: 'end',
      }),
    ],
  ],
})

export const codeBlockBehaviors = [
  leaveOnThirdEnter,
  enterKeepsIndent,
  leaveOnModEnter,
  arrowOutOfTheEdge,
  tabIndents,
  shiftTabOutdents,
  backspaceRemovesEmpty,
  pasteAsCode,
]

const REWRITE_RETRY_DELAY = 200
const MAX_REWRITE_ATTEMPTS = 25

/**
 * Code Blocks used to hold their code in one `code` string. One that still does is rewritten as
 * lines when the room opens it, so the Writer never meets an empty block where their code was.
 */
export function useLegacyCodeBlocks(readOnly: boolean) {
  const editor = useEditor()
  const legacy = useEditorSelector(editor, (snapshot) =>
    snapshot.context.value
      .filter((block) => isCodeBlockType(block._type) && 'code' in block)
      .map((block) => block._key)
      .join(' '),
  )
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (readOnly || !legacy || attempt >= MAX_REWRITE_ATTEMPTS) return undefined
    const {value, keyGenerator} = editor.getSnapshot().context
    for (const block of value) {
      if (!isCodeBlockType(block._type) || !('code' in block)) continue
      const at = [{_key: block._key}]
      if (typeof block.code === 'string' && block.code !== '') {
        editor.send({
          type: 'block.set',
          at,
          props: {[CODE_LINES_FIELD]: codeToLines(block.code, undefined, keyGenerator)},
        })
      }
      editor.send({type: 'block.unset', at, props: ['code']})
    }
    // An editor that is still setting up drops what it is sent, and nothing then changes to ask again.
    const again = setTimeout(() => setAttempt((count) => count + 1), REWRITE_RETRY_DELAY)
    return () => clearTimeout(again)
  }, [editor, legacy, readOnly, attempt])
}
