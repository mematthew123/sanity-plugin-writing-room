# Scheduling

There is nothing to set up. The room schedules with Sanity's own [Scheduled Drafts](https://www.sanity.io/docs/studio/scheduled-drafts), so it offers **Schedule for later** wherever your Studio has them (a paid plan, and `scheduledDrafts.enabled` not turned off in your config) and says nothing about scheduling where it doesn't. What the room schedules shows up in Studio's scheduled drafts list, and the other way round.

- **The date.** A document with no published date gets the time it goes live, not the time someone clicked Schedule. A date the Writer set is left alone.
- **Locked while scheduled.** The room shows the scheduled version, read-only: the title, the body and Details. Typing says why nothing happens.
- **Unlock to change it.** Unlock takes the document off the schedule and hands the Writer what was about to go live, as an ordinary draft. Scheduling again opens on the time it had. If the room stamped the published date, Unlock clears it, so the next schedule or publish stamps the right one.
- **Schedules left hanging.** A schedule paused in Studio, or one that never finished being made, won't go live. The room says so ("Not scheduled · won't go live") and stays locked until the Writer unlocks it.

Four things worth knowing:

- Scheduling from Studio's own form ("Schedule publish") doesn't settle the slug or stamp the published date the way the room does, and the way the plugin's wrapper does for Publish. Studio adds that action after every plugin has run, so a plugin can't wrap it. Schedule from the room when those matter.
- The room's lock is the room's. Studio keeps its own behaviour, including "Pause to edit". If someone edits the scheduled version there, the room shows their edits; if they edit the draft underneath instead, those edits are replaced by the scheduled version at Unlock (they stay in the document's history).
- A document unlocked in the room is not listed under Studio's Paused tab: the room removes the schedule rather than pausing it.
- Scheduling takes three requests to Sanity. If your connection drops between them, the room tells the Writer the document isn't scheduled rather than guessing.
