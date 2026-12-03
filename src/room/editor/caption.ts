import {
  type EditorSchema,
  type EditorSnapshot,
  type Path,
  useEditor,
  useEditorSelector,
} from '@portabletext/editor'
import {defineBehavior, raise} from '@portabletext/editor/behaviors'
import {getFocusTextBlock, isSelectionCollapsed} from '@portabletext/editor/selectors'
import {getNode, getSibling} from '@portabletext/editor/traversal'
import {type DocumentHandle, useDocument} from '@sanity/sdk-react'
import {createContext, useContext, useEffect, useMemo, useState} from 'react'
import {captionToText, textToCaption} from '../../caption'
import {paragraphBeside} from './code-block'

/** The field of an image or an Embed the room writes a caption in. */
export const CAPTION_FIELD = 'caption'

type Field = {name: string; type: string; of?: ReadonlyArray<{type: string}>}

/**
 * Whether this body stores the block's caption as text blocks, which the room writes in place.
 * A Studio's own image may keep its caption as a string, or have none.
 */
export function captionInPlace(schema: EditorSchema, block: string): boolean {
  const fields = (schema.blockObjects.find((candidate) => candidate.name === block)?.fields ??
    []) as Field[]
  const field = fields.find((candidate) => candidate.name === CAPTION_FIELD)
  return field?.type === 'array' && !!field.of?.some((member) => member.type === 'block')
}

/** The block types of this body whose caption is written in place. */
export function captionTypes(schema: EditorSchema): string[] {
  return schema.blockObjects
    .map((block) => block.name)
    .filter((name) => captionInPlace(schema, name))
}

/** Whether the caret is in text inside another block: a caption, or a line of code. */
export function inContainer(snapshot: EditorSnapshot): boolean {
  const focus = getFocusTextBlock(snapshot)
  return !!focus && focus.path.length > 1
}

type Keyed = {_key: string}

/** The caption the caret is in, and the block it belongs to. */
export function focusCaption(snapshot: EditorSnapshot) {
  const focus = getFocusTextBlock(snapshot)
  if (!focus || focus.path.length < 3 || focus.path.at(-2) !== CAPTION_FIELD) return undefined
  const blockPath = focus.path.slice(0, -2)
  const block = getNode(snapshot, blockPath)?.node as
    (Keyed & {_type?: string; caption?: unknown}) | undefined
  if (!block || !Array.isArray(block.caption)) return undefined
  const lines = block.caption as Keyed[]
  const index = lines.findIndex((line) => line._key === focus.node._key)
  if (index === -1) return undefined
  return {blockPath, linePath: focus.path, isFirst: index === 0, isLast: index === lines.length - 1}
}

/** A caption is one line, so Enter is the Writer carrying on below what it describes. */
const enterLeaves = defineBehavior({
  on: 'insert.break',
  guard: ({snapshot}) => {
    const caption = focusCaption(snapshot)
    return caption ? {blockPath: caption.blockPath} : false
  },
  actions: [({snapshot}, {blockPath}) => paragraphBeside(snapshot, blockPath, 'after')],
})

/**
 * Backspace at the start of a caption would otherwise undo the block around it, taking the picture
 * with it. The caption is only where the caret is: the block is removed by selecting it.
 */
const backspaceKeepsTheBlock = defineBehavior({
  on: 'delete.backward',
  guard: ({snapshot}) => {
    if (!isSelectionCollapsed(snapshot)) return false
    const caption = focusCaption(snapshot)
    const caret = snapshot.context.selection?.focus
    if (!caption || !caption.isFirst || !caret || caret.offset !== 0) return false
    const focus = getFocusTextBlock(snapshot)!
    const first = focus.node.children[0]
    return (caret.path.at(-1) as Keyed | undefined)?._key === first?._key
  },
  actions: [() => []],
})

/** With nothing after it in the piece, there is no line to arrow down into, so one is made. */
const arrowDownOutOfTheEnd = defineBehavior({
  on: 'keyboard.keydown',
  guard: ({snapshot, event}) => {
    const {key, altKey, ctrlKey, metaKey, shiftKey} = event.originEvent
    if (key !== 'ArrowDown' || altKey || ctrlKey || metaKey || shiftKey) return false
    if (!isSelectionCollapsed(snapshot)) return false
    const caption = focusCaption(snapshot)
    if (!caption || !caption.isLast) return false
    if (getSibling(snapshot, caption.blockPath, {direction: 'next'})) return false
    return {blockPath: caption.blockPath}
  },
  actions: [({snapshot}, {blockPath}) => paragraphBeside(snapshot, blockPath, 'after')],
})

/** Pasted into a caption, text arrives as plain text on the line, never as blocks of its own. */
const pasteAsText = defineBehavior({
  on: 'clipboard.paste',
  guard: ({snapshot, event}) => {
    if (!focusCaption(snapshot)) return false
    const text = event.originEvent.dataTransfer
      .getData('text/plain')
      .replace(/\s*[\r\n]+\s*/g, ' ')
      .trim()
    return text ? {text} : false
  },
  actions: [(_, {text}) => [raise({type: 'insert.text', text})]],
})

export const captionBehaviors = [
  enterLeaves,
  backspaceKeepsTheBlock,
  arrowDownOutOfTheEnd,
  pasteAsText,
]

type Block = Keyed & {_type: string; caption?: unknown}

/**
 * Captions that are still one string, by the key of their block. The editor shows an empty line
 * where a caption isn't text blocks, so the string is read from the document, not from the editor.
 */
export function legacyCaptions(body: unknown, types: readonly string[]): Map<string, string> {
  const found = new Map<string, string>()
  if (!Array.isArray(body)) return found
  for (const block of body as Block[]) {
    if (types.includes(block?._type) && typeof block.caption === 'string')
      found.set(block._key, block.caption)
  }
  return found
}

const LegacyCaptionsContext = createContext<Map<string, string>>(new Map())
export const LegacyCaptionsProvider = LegacyCaptionsContext.Provider

/** The caption a block still holds as a string, where the room may not rewrite it. */
export function useLegacyCaption(blockKey: string): string | undefined {
  return useContext(LegacyCaptionsContext).get(blockKey) || undefined
}

const REWRITE_RETRY_DELAY = 200
const MAX_REWRITE_ATTEMPTS = 25

/**
 * A caption used to be one string. One that still is is rewritten as text blocks when the room
 * opens the document for writing, so the Writer never meets an empty caption where theirs was.
 * Returns the ones still to be rewritten, which is all of them in a document that can't be changed.
 */
export function useLegacyCaptions(
  handle: DocumentHandle,
  path: string,
  schema: EditorSchema,
  readOnly: boolean,
) {
  const editor = useEditor()
  const {data: body} = useDocument<unknown>({...handle, path})
  const types = useMemo(() => captionTypes(schema), [schema])
  const legacy = useMemo(() => legacyCaptions(body, types), [body, types])
  // The document goes on saying a caption is a string for a while after the editor has rewritten
  // it. Each is rewritten once, so what the Writer does to it next is never written over.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- another editor starts over
  const rewritten = useMemo(() => new Set<string>(), [editor])
  // The blocks arrive in the editor after it is set up, and only then can they be rewritten.
  const arrived = useEditorSelector(editor, (snapshot) =>
    snapshot.context.value
      .map((block) => block._key)
      .filter((key) => legacy.has(key))
      .join(' '),
  )
  const [attempt, setAttempt] = useState(0)
  const [ready, setReady] = useState(0)
  useEffect(() => {
    // An editor that has just become ready takes what it dropped while it was setting up.
    const subscription = editor.on('ready', () => {
      setAttempt(0)
      setReady((count) => count + 1)
    })
    return () => subscription.unsubscribe()
  }, [editor])
  useEffect(() => {
    if (readOnly) return undefined
    const {keyGenerator} = editor.getSnapshot().context
    const blockOf = (key: string) =>
      editor.getSnapshot().context.value.find((block) => block._key === key) as Block | undefined
    let waiting = false
    for (const [key, text] of legacy) {
      if (rewritten.has(key)) continue
      const at: Path = [{_key: key}]
      const caption = text.trim() ? textToCaption(text, keyGenerator) : undefined
      const before = blockOf(key)
      // A caption the Writer has already written here is theirs to keep.
      const theirs = Array.isArray(before?.caption) && captionToText(before.caption) !== ''
      if (before && !theirs) {
        editor.send(
          caption
            ? {type: 'block.set', at, props: {[CAPTION_FIELD]: caption}}
            : {type: 'block.unset', at, props: [CAPTION_FIELD]},
        )
      }
      // The editor takes what it is sent at once, or, still setting up, drops it.
      const after = blockOf(key)
      const taken =
        theirs ||
        (!!after && (!caption || captionToText(after.caption) === captionToText(caption)))
      if (taken) rewritten.add(key)
      else waiting = true
    }
    if (!waiting || attempt >= MAX_REWRITE_ATTEMPTS) return undefined
    const again = setTimeout(() => setAttempt((count) => count + 1), REWRITE_RETRY_DELAY)
    return () => clearTimeout(again)
  }, [editor, legacy, arrived, rewritten, readOnly, attempt, ready])
  return legacy
}
