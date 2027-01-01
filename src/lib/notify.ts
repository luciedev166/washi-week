import { isRunningInExpoGo } from "expo";
import { Platform } from "react-native";
import PinnedNote from "../../modules/pinned-note";
import { busyTimes, ClassEntry, clock, iso, load, loadList, Routine, Task, toMinutes } from "./schedule";

const EARLY = 15; // minutes of warning

/** today's (or a later day's) unfinished study blocks, in time order */
function todo(tasks: Task[], date: string) {
  const open = tasks.filter((t) => !t.done).flatMap((t) => t.sessions.filter((x) => !x.done).map((x) => ({ ...x, t })));
  const list = open.filter((x) => x.date === date).sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  const late = open.filter((x) => x.date < date).length;
  const lines = list.map((x) => `☐ ${clock(x.start)}–${clock(x.end)}  ${x.t.code ? `${x.t.code} · ` : ""}${x.t.title}${x.t.due ? ` (due ${x.t.due.slice(5)})` : ""}`);
  if (late) lines.push(`Unfinished from earlier: ${late}`);
  return { title: list.length ? `Washi Week · ${list.length} to do` : "Washi Week · all clear", body: lines.join("\n") || "No study blocks today." };
}

async function run() {
  // notifications need the built app, not Expo Go
  if (Platform.OS === "web" || isRunningInExpoGo()) return;
  const N = require("expo-notifications") as typeof import("expo-notifications");
  N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
  if (Platform.OS === "android") await N.setNotificationChannelAsync("reminders", { name: "Early reminders", importance: N.AndroidImportance.HIGH });
  let { status, canAskAgain } = await N.getPermissionsAsync();
  if (status !== "granted" && canAskAgain) ({ status } = await N.requestPermissionsAsync());
  if (status !== "granted") return;

  const [classes, routines, tasks] = [await load(), await loadList<Routine>("routines"), await loadList<Task>("tasks")];
  const day = (offset: number) => { const d = new Date(); d.setDate(d.getDate() + offset); d.setHours(0, 0, 0, 0); return d; };

  // the pinned list comes back when swiped away (Android)
  const now = todo(tasks, iso(day(0))), next = todo(tasks, iso(day(1)));
  PinnedNote?.show(now.title, now.body, next.title, next.body);

  const busy = busyTimes(classes as ClassEntry[], routines).filter((b) => !b.key.endsWith("-next"));
  const soon = Array.from({ length: 8 }, (_, i) => day(i)).flatMap((d) => [
    ...busy.filter((b) => b.day === (d.getDay() + 6) % 7).map((b) => ({ d, from: b.from, label: b.label })),
    ...tasks.filter((t) => !t.done).flatMap((t) => t.sessions.filter((x) => !x.done && x.date === iso(d)).map((x) => ({ d, from: toMinutes(x.start), label: `Study: ${t.title}` }))),
  ])
    .map((x) => ({ ...x, at: new Date(x.d.getTime() + (x.from - EARLY) * 60000) }))
    .filter((x) => x.at.getTime() > Date.now())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, 60); // phones limit how many can wait

  await N.cancelAllScheduledNotificationsAsync();
  for (const x of soon)
    await N.scheduleNotificationAsync({
      content: { title: x.label, body: `Starts in ${EARLY} minutes` },
      trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: x.at, channelId: "reminders" },
    });
}

let queue = Promise.resolve();
/** one at a time, so quick edits don't double up reminders */
export const refreshNotifications = () => { queue = queue.then(run).catch(console.warn); };
