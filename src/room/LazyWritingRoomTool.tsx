import {lazy, Suspense} from 'react'
import {type Tool} from 'sanity'
import {type WritingRoomConfig} from '../config'

/**
 * The room is fetched when someone first opens it. A Studio that has the plugin loads only what
 * it shows outside the room (the Tool's entry in the navbar, the document action, the form
 * components) until then, and not the editor or the App SDK.
 */
const WritingRoomTool = lazy(() => import('./WritingRoomTool').then((module) => ({default: module.WritingRoomTool})))

/** Its own boundary, so the wait is never the Studio's to handle. Nothing is drawn meanwhile. */
export function LazyWritingRoomTool(props: {tool: Tool<WritingRoomConfig>}) {
  return (
    <Suspense fallback={null}>
      <WritingRoomTool {...props} />
    </Suspense>
  )
}
