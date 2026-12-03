---
'sanity-plugin-writing-room': minor
---

**Breaking:** a Code Block now stores its code as `lines` (one plain text block for each line) where it used to hold one `code` string. In the room the code is written in place, as part of the piece: the caret moves into and out of it with the arrow keys, a selection can run from a paragraph into code, and undo treats it like any other line. Enter starts a new line as far in as the one before it, Tab indents by two spaces and Shift+Tab takes them off again, and pasted text keeps its lines and indentation. To leave, press Enter a third time after two blank lines at the end, or Cmd/Ctrl+Enter from anywhere; Backspace in an empty Code Block removes it. Bold, links, headings and lists can't be applied to code.

The room rewrites a Code Block that still has `code` as `lines` the first time it opens the document for writing. Your site needs to render `lines` (join each line's text with a newline), and should keep reading `code` until every document has been opened or you have run the migration in [Code Blocks](https://writingroom.studio/docs/) in the guide. In the document form the code is still a plain text area.
