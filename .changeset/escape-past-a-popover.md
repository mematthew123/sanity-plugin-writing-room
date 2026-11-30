---
'sanity-plugin-writing-room': patch
---

Esc works in the room while the Studio is showing a popover of its own, such as an announcement. The room used to leave Esc alone whenever any popover was open, so one the Writer wasn't in held the key for as long as it was shown. Now a popover takes Esc only when the Writer is in it: focus is inside it, the focused control has it open, or the key closed it. A dialog still always takes it.
