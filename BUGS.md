# Washi Week: my to-fix list

Notes as of 2 January 2027.

## Fix these first

The worst ones quietly lose or hide my data, and reminders skip events and deadlines completely.

1. Sync drops study blocks and quiz scores that I add on a second phone.
2. If I rename a subject code, its grades, notes, flashcards and tasks get hidden.
3. **Only Mon** removes that routine from every Monday, not just one.
4. Timed events get no reminder, but sleep, lunch and commute all ping me.
5. Finishing or removing things takes one tap, and there's no undo.

## Bugs

The label at the end of each one is how it was found: **app** (clicking through a browser build), **test** (a script), or **code** (only from reading it, so I still need to check it on my phone).

### Loses or hides data

- [ ] **Sync keeps only one phone's study blocks**

  If I add a study block to the same deadline on phone A and on phone B, then sync A, then B, then A, only B's block is left. Quiz scores in the same subject do this too, because a whole task or grade sheet merges as one item. I should merge sessions and scores by their own ids. (test)
- [ ] **Sync duplicates classes I entered on both phones**

  If I enter the same class on two phones before their first sync, I get it twice. (test)
- [ ] **Switching Google accounts carries the data over**

  Sync with account A, sign out, sign in as B, sync, and B's Drive now has A's tasks. I should ask whether to keep or clear them. (test)
- [ ] **Renaming a subject code orphans everything under it**

  Changing CS201 to CS 201 under **Classes** turns the grade from 4.5 into N/A. The old data is still saved under CS201, but no card opens it. Removing a subject's classes probably hides it too. Subjects need a fixed id. (app)
- [ ] **Only Mon means every Monday**

  Tapping a routine, then **Remove**, then **Only Mon** takes it off all Mondays. On overnight Sleep, tapping early Tuesday also offers Only Mon. I should rename it to **Every Monday**, or add a real one-day skip. (app)

### Wrong behaviour

- [ ] **Finished study rows reopen a finished deadline**

  If I finish a deadline, open **Finished** and tap one of its Study rows, the deadline is unfinished again. (app)
- [ ] **Android Back probably closes the app mid-form**

  Only my **Are you sure?** screen handles Back. The add forms, day view and month view don't. (code)
- [ ] **Events for a class stop at 31 December**

  On 31 December, **For a class?** says there are no more classes this year, even mid-semester. (app)
- [ ] **Classes ignore holidays**

  PE3 still shows and reminds me on New Year's Day, even though the event date picker skips holidays. (app, test)
- [ ] **A past due time saves without warning**

  At 5:10 PM I can add a deadline for today at 11:59 AM. It saves and is instantly late. (app)
- [ ] **11 PM to midnight reads as 11:00–12:00 AM**

  Shows up when I add an event at 11:30 PM on a night with Sleep from 11 PM. (app)
- [ ] **Grade weights can total 160%**

  Two parts at 80% each save with no warning. (app)
- [ ] **Gemini's backup model is skipped when the main one is gone**

  A "model not found" reply stops right there. Only busy or server errors try the next one. The backup, gemini-3.1-flash-lite, also [shuts down as early as 7 May 2027](https://ai.google.dev/gemini-api/docs/deprecations?hl=en). (test)
- [ ] **An empty Gemini reply shows a programmer error**

  It says "Cannot read properties of undefined". It should just say the file couldn't be read. (test)

## Annoying things to make easier

### Notifications

Most reminders are noise. In a sample week, 18 of 25 were Sleep, Lunch or Commute.

- [ ] **No reminder for timed events**

  A 6 PM study group got nothing, even though my README promises a reminder before things start. (test)
- [ ] **No reminder for deadlines**

  The day-before one is already on my future plans. (test)
- [ ] **No settings**

  I want switches for classes, study, events, deadlines and routines (routines off by default), plus how early to remind me. (code)
- [ ] **Reminders run out**

  Only 8 days and 60 reminders are queued, and they only refill when I open the app or something changes. With 12 blocks a day they stop after 5 days. (test)
- [ ] **The text only says "Starts in 15 minutes"**

  It needs the start time and room. (test)
- [ ] **The pinned list won't go away**

  A brand-new user gets "all clear", it comes back when swiped, and there's no off switch in the app. Its ☐ boxes look tappable but aren't. (test, code)
- [ ] **Permission is asked out of nowhere**

  It pops up on first launch along with the Gemini pop-up, and may ask again right after a no. (code)

### Everyday use

- [ ] **I can't edit tasks from Tasks**

  One tap marks it done. The checkbox should finish it, and the row should open it. (app)
- [ ] **Deletes have no undo**

  Removing a class or a saved routine happens right away. **Discard draft** drops my edits without asking. (app)
- [ ] **Missed study blocks look like upcoming ones** (app)
- [ ] **Dates read like 2026-12-30**

  "Wed, Dec 30" is quicker to read. (app)
- [ ] **No study block or event can end at midnight**

  The end has to be later than the start on the same day, though routines can cross midnight. (code)
- [ ] **Times can only be set on the clock dial**

  I want to type them too, especially when fixing a whole timetable. (code)
- [ ] **Classes repeat forever**

  I need semester start and end dates, and a way to skip one cancelled class. (code)
- [ ] **Scores can't be edited, only deleted and retyped** (app)
- [ ] **Notes are stiff**

  No rename or move, no camera button, and the term sections close every time I leave. (code)

## Still to check

None of this has run on a real phone yet, so anything about Android behaviour needs checking.

- **Covered so far:** reading the code, a type check (it passes), a browser build at phone size with stand-ins for phone storage and pop-ups, and scripts for reminders, two-phone sync (fake Drive) and Gemini (faked replies).
- **Not tested:** real notifications, the pinned list on Android, Google sign-in, a real Gemini call, photos, documents, flashcards and iPhone.
- **For later, outside Android:** in the browser, subject chips and the deadline picker get squashed. The likely cause is `flex: 0`, which the web treats differently.
