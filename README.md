# Assignment Planner

> **Development status:** In active development. Core features are available, while the interface and behavior may continue to change.

*Last updated: December 2026*

Assignment Planner is a personal web app for organizing coursework and deciding what to work on next. It runs in any modern browser on a computer or phone. It supports assignment due dates, priorities, difficulty and mood tags, subtasks, group-project steps, filtering, a month calendar, and energy-aware recommendations.

## Features

- Add assignments with a course, due date, priority, difficulty, and mood
- Break assignments into manageable personal steps
- Assign steps to people in group projects
- Mark assignments and steps complete or incomplete. Checking off the last step marks the assignment done, and unchecking a step (or adding a new one) marks it not done again
- Delete assignments or remove individual steps
- Filter the assignment view by course or by who a step is assigned to
- View counts for overdue, due this week (within 7 days), still to do, and finished assignments, along with an overall progress bar from 0 to 100%
- Open a month calendar showing what is due each day
- Print a month calendar in the browser's developer console
- Get recommendations in the yellow "What should I do now?" note, based on:
  - Deadline urgency (overdue items rank highest)
  - Priority
  - Task difficulty versus current energy (low, medium, or high)
  - Dreading, neutral, or excited mood tags
- See short confirmation and warning messages as pop-ups (they disappear on their own, or click one to close it)
- Automatically save data between visits
- Use it on a phone: on narrow screens the list becomes cards and the recommendation note moves to the top

## Requirements

A modern browser (Chrome, Edge, Firefox, or Safari). There is nothing to install and no build step.

## Run the Planner

Keep these three files together in one folder:

- `index.html`
- `style.css`
- `planner.js`

Open `index.html` in your browser. Use **+ Assignment** to add an assignment. Select an assignment or step to add a step, change its completion status, or delete it.

The page loads two fonts (Bricolage Grotesque and Figtree) from Google Fonts. Offline, it falls back to your system fonts and works the same.

## Put It Online (GitHub Pages)

1. Create a public GitHub repository and upload the three files above (plus this README) to its root.
2. Open **Settings → Pages**. Under "Build and deployment", choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
3. After a minute, the planner is live at `https://<your-username>.github.io/<repository-name>/`. Open that link on your phone.

Each browser keeps its own list (see Data Storage), so your phone and computer will not share assignments.

## Calendar

**In the page:** click **Calendar** in the toolbar. The month view highlights today, shows up to three assignments per day (with "+ N more" if there are extra), and greys out finished ones. Overdue assignments are shown in red. Use **‹** and **›** to change months, **Today** to jump back, and **Close** to dismiss it.

**In the console:** open your browser's developer console (usually F12) and print a month and the assignments due in it.

```js
printCalendar()            // this month
printCalendar(2027, 1)     // a specific month (year, month number)
```

## Group Projects

Turn on **Group project** in the add form and give each step an owner. In the Steps box, start a line with a name and a colon, like `Sam: Find sources`. Steps with no name belong to you (`me`). The recommendation note never suggests a teammate's steps.

## Controls

- Double-click an assignment or step, or select it and press **Space**, to mark it done or undo completion. The **Done / Undo** button does the same. On a phone, tap a row to select it, then tap **Done / Undo**.
- Press **Alt+N** to add an assignment.
- Press **Delete** to delete the selected assignment or step. The planner asks for confirmation first.
- Use the **Up** and **Down** arrow keys to move the selection.
- Click the arrow next to an assignment to fold or unfold its steps.
- In a form, **Esc** cancels and **Enter** confirms.

## Date Format

A due date must be **today or later**, and **no more than one year away**, counted from today's full date (so on Dec 29, 2026, Jan 1, 2027 is fine). Dates that have already passed are rejected, and the form explains why.

The following formats are accepted:

- `2026-12-20`
- `2026/12/20`
- `2026.12.20`
- `2026 12 20`
- `20261220`

Spaces can go anywhere, and the month and day can be one digit (`2026 1 5`). You can also use **Pick date** to choose from a calendar.

## Colors

- **Red** means overdue.
- **Amber** means due within 2 days.
- **Grey with a line through it** means finished.
- The **▲ ◆ ▼** symbols mark high, medium, and low priority.

## Data Storage

Assignments are saved in your browser's `localStorage` on the device you are using. They are saved after every change. Clearing your browser's site data for this page erases them, and private or incognito windows do not keep them.

Some missing fields in older saved data are filled with defaults when the page loads.

If the saved data can't be read, the planner starts empty and shows a warning. The next change overwrites the saved data.

## Usage Scope

Assignment Planner is designed for individual use. It does not synchronize assignments or changes between people or devices and is not a shared group workspace. Group-project steps can be assigned to names and viewed using the person filter.

## Troubleshooting

| Problem | Fix |
|---|---|
| The page is blank or unstyled | Make sure `index.html`, `style.css`, and `planner.js` are in the same folder with exactly those names. |
| My assignments disappeared | They are tied to one browser on one device. Check you are using the same browser and the same address (a file opened from disk and the GitHub Pages link keep separate lists). |
| Alt+N does nothing | Click on the page first so it has keyboard focus, or use the **+ Assignment** button. |
| The fonts look different | The page could not reach Google Fonts, so it is using system fonts. Everything else works. |

## Development Notes

Planned and in-progress areas may include:

- Expanded validation and error handling
- Additional sorting and filtering options
- Automated tests
- Syncing assignments between devices
- Support for recurring assignments

## Disclaimers

- This project is under development. Saved-data formats, prompts, and interface behavior may change between revisions.
- The README may not be updated with the code, so check the timestamp.
- This project is not for commercial use.
- This may not work as expected because of bugs that have came up as I first coded this in python but had to turn it into JavaScript
