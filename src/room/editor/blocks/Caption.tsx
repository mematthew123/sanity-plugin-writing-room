import {type TextBlockRenderProps} from '@portabletext/editor'
import {type ReactNode} from 'react'
import {captionToText} from '../../../caption'
import {useLegacyCaption} from '../caption'
import styles from './Caption.module.css'

/** Where a caption is written: in place, under what it describes. */
export function Caption({blockKey, children}: {blockKey: string; children: ReactNode}) {
  // Only in a piece the room may not change; anywhere else it has been rewritten as text.
  const legacy = useLegacyCaption(blockKey)
  return (
    <>
      {legacy !== undefined && (
        <div className={styles.caption} contentEditable={false}>
          <div className={styles.line}>{legacy}</div>
        </div>
      )}
      <div
        className={styles.caption}
        data-caption
        data-legacy={legacy === undefined ? undefined : ''}
      >
        {children}
      </div>
    </>
  )
}

export function CaptionLine({
  attributes,
  children,
  node,
  focused,
  readOnly,
}: TextBlockRenderProps) {
  const empty = captionToText([node]) === ''
  return (
    <div
      {...attributes}
      className={styles.line}
      data-empty={empty || undefined}
      data-focused={focused || undefined}
      data-read-only={readOnly || undefined}
      data-placeholder="Add a caption (optional)"
    >
      {children}
    </div>
  )
}
