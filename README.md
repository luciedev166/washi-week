# Washi Week ♡

A cozy little scrapbook for school, where your classes, subjects and tasks all stick together in one week.

> **No Android app to download yet, but it's coming soon!** For now you can [run it from the code](#try-it).

## Why I made this

If you're like me, sometimes you end up using all 24 hours of the day. There's always something to do, and without a table to look at, it's easy to lose track of everything (including sleep).

So Washi Week lets me lay out my entire day, from sleep and meals to classes, commutes and study sessions. I can see where my time actually goes, plan around my existing routines, and figure out where I can fit everything else.

I also wanted my notes, images and flashcards in the same place. Plus, I really didn't want to add every class and grading system by hand, so Gemini does that part for me.

I made this for myself, but if you find it useful too, welcome!

## Take a walk through

### 1. Fill your week

| Empty | Tap + | Your file |
|---|---|---|
| <img src="screenshots/empty.png" width="220" alt="Empty"> | <img src="screenshots/add-menu.png" width="220" alt="Tap +"> | <img src="screenshots/timetable.png" width="220" alt="Your file"> |
| It starts blank. | Pick **Upload timetable**. | A photo or PDF. This one is made up. |

| Reading | Check | Voilà |
|---|---|---|
| <img src="screenshots/reading.png" width="220" alt="Reading"> | <img src="screenshots/check.png" width="220" alt="Check"> | <img src="screenshots/classes.png" width="220" alt="Voilà"> |
| Gemini reads it for you. | You look it over first. PE had no day, so it's highlighted until you pick one. | Your classes are in. |

### 2. Two modes, less noise

I didn't want too many colors shouting at once, so the week has two views.

| Routine | Plan |
|---|---|
| <img src="screenshots/routine.png" width="220" alt="Routine"> | <img src="screenshots/plan.png" width="220" alt="Plan"> |
| Your fixed stuff: classes, plus everyday blocks like sleep, commute and meals that you add yourself. | Your routine fades to grey, so only **study blocks** (yellow) and **deadlines** (red) stand out. |

### 3. Add what you need to do

| Deadline | Study block | Tasks |
|---|---|---|
| <img src="screenshots/new-deadline.png" width="220" alt="Deadline"> | <img src="screenshots/new-study.png" width="220" alt="Study block"> | <img src="screenshots/tasks.png" width="220" alt="Tasks"> |
| Tap a subject and a day, then type what's due and when. | Link it to a deadline. The bar shows what's taken, and free slots are one tap. | Sorted by subject into Deadlines, Study and Finished. |

Your routine stays safe: a study block can't be saved on top of it. If your schedule changes later, clashes get flagged so you can fix them.

### 4. Keep track of grades

| Empty | Your file | Check |
|---|---|---|
| <img src="screenshots/grades-empty.png" width="220" alt="Empty"> | <img src="screenshots/syllabus.png" width="220" alt="Your file"> | <img src="screenshots/grades-check.png" width="220" alt="Check"> |
| Upload your teacher's grading system, or type it in. | Another made-up one. | Fix anything, check the passing mark, save. |

| Add activities | Breakdown | Estimate |
|---|---|---|
| <img src="screenshots/activity.png" width="220" alt="Add activities"> | <img src="screenshots/breakdown.png" width="220" alt="Breakdown"> | <img src="screenshots/estimate.png" width="220" alt="Estimate"> |
| Open a part and log each score. | Each part's weight and how you're doing in it. | Your grade so far, from 1.0 to 5.0 (3.0 passes). |

No project score yet? It's **skipped, not counted as zero**, and the app tells you how much of the course your grade is based on.

| Subjects | Notes | Flashcards |
|---|---|---|
| <img src="screenshots/subjects.png" width="220" alt="Subjects"> | <img src="screenshots/notes.png" width="220" alt="Notes"> | <img src="screenshots/flashcards.png" width="220" alt="Flashcards"> |
| Every subject gets a card with its grade on it. | Photos in folders, plus PDFs, docs and slides, sorted by term. | Add your own HTML flashcards, sorted by term too. |

### 5. Make it yours

| Gemini key | Themes |
|---|---|
| <img src="screenshots/gemini.png" width="220" alt="Gemini key"> | <img src="screenshots/night.png" width="220" alt="Themes"> |
| The app shows you how to get your own free key. You can skip it and type instead. | Light, Dark, Washi light and Washi dark (shown here). |

## Little things I thought about

- Study blocks and deadlines say **Plan:** or **Deadline:**, so color isn't the only clue
- Tap any block to edit or remove it. Everyday blocks can go for just that day, or every day
- Sleep that runs past midnight carries over to the next morning
- A new timetable upload asks before replacing your classes
- A failing score never rounds up to a passing 3.0
- Gemini is told never to guess, and unclear things get a note for you to check
- Pasting a wrong key won't replace your working one
- Notes and flashcards are copied into the app, so deleting the originals is fine
- You get a reminder 15 minutes before things start
- On Android, today's study list stays pinned and comes back if you swipe it away

Reminders and the pinned list need the built app, not Expo Go.

<sub>Screenshots are from a web preview with made-up files and a scripted stand-in for Gemini's reply, so your phone may look a little different.</sub>

## Try it

**From the code:** you'll need [Node.js](https://nodejs.org) and Expo Go on your phone.

```bash
git clone https://github.com/luciedev166/washi-week.git
cd washi-week
npm install
npx expo start
```

Then scan the QR code with Expo Go. Reminders, the pinned list and Google Drive sync need a development build (`npx expo run:android`).

Your entries are saved on your own device.

### Gemini key (optional)

The app walks you through it the first time you open it, and you can add or change it later in **Account**. Get a free key from [Google AI Studio](https://aistudio.google.com/apikey) and paste it in. You can also skip it and type everything yourself.

> **Good to know:** there are daily limits and you need to be 18+. On the free plan Google may use what you upload to improve its products, so crop out private details. Your key stays on your phone.

### Google Drive sync (optional)

The Account tab copies your data and files to a hidden app folder in your own Drive. It needs a development build, not Expo Go.

One-time setup in [Google Cloud Console](https://console.cloud.google.com):

1. Make a project and enable the **Google Drive API**.
2. Under **Google Auth Platform**, set up the consent screen (External), add yourself as a test user, and add the scope `.../auth/drive.appdata`.
3. Build the app once: `npx expo run:android`
4. Get the debug SHA-1: `cd android && ./gradlew signingReport`
5. Under **Clients**, create an **Android** client with package `com.luciedev.washiweek` and that SHA-1.

iPhone (needs a Mac): create an **iOS** client with bundle ID `com.luciedev.washiweek`, put `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=...` in `.env`, then `npx expo run:ios`.

How syncing works: tap **Sync now** on each device. Changes and deletions go both ways. If the same item was edited on two devices, the one syncing last keeps its version.

## Future plans

- [ ] An installable Android app (APK), soon!
- [ ] A chat bot
- [ ] Making flashcards inside the app
- [ ] Attendance tracking for grades
- [ ] Bug fixes

## Credits and resources

- [Expo](https://docs.expo.dev) and [React Native](https://reactnative.dev), which the app is built with
- [Expo Router](https://docs.expo.dev/router/introduction/) for the screens and tabs
- [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) for saving everything
- [Gemini API](https://ai.google.dev/gemini-api/docs) for reading timetables and grading sheets
- [Google Drive API](https://developers.google.com/drive) and [Google Sign-In](https://github.com/react-native-google-signin/google-signin) for sync
- [react-native-svg](https://github.com/software-mansion/react-native-svg) for the tape, stickers and cat
- [react-native-webview](https://github.com/react-native-webview/react-native-webview) for showing flashcards
- [Zen Maru Gothic](https://fonts.google.com/specimen/Zen+Maru+Gothic), the soft rounded font
- Colors and little drawings borrowed from my other app, [Little Hours](https://github.com/luciedev166/little-hours)

---

Made with washi tape and lots of ♡