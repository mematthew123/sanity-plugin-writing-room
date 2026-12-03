import {type ContainerRenderProps, type TextBlockRenderProps} from '@portabletext/editor'
import {CODE_LANGUAGES} from '../../../schema/objects/code-block'
import {useBlockField} from '../use-block-field'
import {BlockFrame, Controls} from './frame'
import styles from './CodeBlock.module.css'

/** The code is the block's own lines, written in place like any other line of the piece. */
export function CodeBlock({attributes, children, node, selected, readOnly}: ContainerRenderProps) {
  const language = useBlockField(node._key, 'language', node.language)
  // Only until the room has rewritten it as lines, which it can't do for a piece it may not change.
  const legacy = typeof node.code === 'string' && node.code !== '' ? node.code : undefined

  return (
    <BlockFrame
      {...attributes}
      className={styles.card}
      data-calm-block={node._key}
      data-legacy={legacy === undefined ? undefined : ''}
      selected={selected}
    >
      <Controls className={styles.controls}>
        <select
          className={styles.language}
          aria-label="Language"
          disabled={readOnly}
          value={language.value || 'text'}
          onChange={(event) => {
            language.onChange(event.currentTarget.value)
            language.onBlur()
          }}
        >
          {CODE_LANGUAGES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.title}
            </option>
          ))}
        </select>
      </Controls>
      {legacy !== undefined && (
        <div className={styles.code} contentEditable={false}>
          {legacy}
        </div>
      )}
      <div className={styles.code} data-code-lines spellCheck={false}>
        {children}
      </div>
    </BlockFrame>
  )
}

export function CodeLine({attributes, children}: TextBlockRenderProps) {
  return (
    <div {...attributes} className={styles.line}>
      {children}
    </div>
  )
}
