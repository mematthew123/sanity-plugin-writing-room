import {type CSSProperties, useEffect, useRef, useState} from 'react'
import {type ArrayOfObjectsInputProps, set, unset} from 'sanity'
import {codeToLines, linesToCode} from '../../code-lines'

const style: CSSProperties = {
  display: 'block',
  boxSizing: 'border-box',
  width: '100%',
  padding: '0.75em',
  border: '1px solid var(--card-border-color)',
  borderRadius: 3,
  background: 'var(--card-bg-color)',
  color: 'var(--card-fg-color)',
  fontFamily: 'var(--font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace)',
  fontSize: '0.8125rem',
  lineHeight: 1.6,
  tabSize: 2,
  whiteSpace: 'pre',
  resize: 'vertical',
}

/** In the document form a Code Block is a plain text area, though it is stored a line at a time. */
export function CodeLinesInput({value, onChange, readOnly, elementProps}: ArrayOfObjectsInputProps) {
  const stored = linesToCode(value)
  const [code, setCode] = useState(stored)
  const editing = useRef(false)

  useEffect(() => {
    if (!editing.current) setCode(stored)
  }, [stored])

  return (
    <textarea
      id={elementProps.id}
      ref={elementProps.ref as React.Ref<HTMLTextAreaElement>}
      aria-describedby={elementProps['aria-describedby']}
      style={style}
      rows={8}
      spellCheck={false}
      readOnly={readOnly}
      value={code}
      onFocus={(event) => {
        editing.current = true
        elementProps.onFocus(event)
      }}
      onBlur={(event) => {
        editing.current = false
        setCode(stored)
        elementProps.onBlur(event)
      }}
      onChange={(event) => {
        const next = event.currentTarget.value
        setCode(next)
        onChange(next === '' ? unset() : set(codeToLines(next, value)))
      }}
    />
  )
}
