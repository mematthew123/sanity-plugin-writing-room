---
'sanity-plugin-writing-room': minor
---

**Breaking:** the caption of an image or an Embed is now stored as text blocks (plain lines that take bold, italic and links) where it used to be one string. In the room a caption is written in place, under the picture or in the Embed's card, as part of the piece: the caret arrows into it from the line below, undo treats it like any other line, and it can hold bold, italic and links. Enter in a caption carries on in a new line below the block, pasted text arrives as plain text, and Backspace at the start of a caption leaves the image where it is.

The room rewrites a caption that is still a string as text blocks the first time it opens the document for writing. It also keeps one empty line in every caption to write on, so an image or Embed with no caption gets an empty one when its document is first opened for writing. Your site needs to render `caption` as Portable Text and leave it out when it has no words, and should keep reading a string until every document has been opened or you have run the migration in [Captions](https://writingroom.studio/docs/) in the guide. This applies to the plugin's own `body` and Embed types: an image type of your own with a string `caption` keeps its input.
