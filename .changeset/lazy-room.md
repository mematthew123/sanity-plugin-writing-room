---
'sanity-plugin-writing-room': patch
---

The room is fetched when someone first opens it. A Studio with the plugin no longer loads the room and its editor at startup: about 170 KB less JavaScript before the Studio appears, in a Studio built with `sanity build`.
