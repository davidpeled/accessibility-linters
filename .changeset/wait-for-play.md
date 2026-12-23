---
"storybook-a11y-gate": minor
---

Wait for a story's `play` function to finish before checking it. Tab was pressed while `play` could still move focus, so the keyboard result was random. Stories are now checked in the state `play` leaves, Tab always starts at the story's first element, and a `play` function that throws or does not finish within `timeout` is reported as a `story-error`.
