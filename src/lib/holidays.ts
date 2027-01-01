import Holidays from "date-holidays";
import Storage from "expo-sqlite/kv-store";

/** Holidays built into the app. Nothing here is saved or synced as an event.
 * The Philippines uses the list below, other countries use date-holidays.
 * Eid'l Fitr and Eid'l Adha are left out of the Philippine list: their dates are announced each year. */
const OFF = "Holiday";
const DAY = "Special day";

// "month-day": the same date every year
const FIXED: Record<string, [string, string]> = {
  "1-1": ["New Year", OFF],
  "2-14": ["Valentine's", DAY],
  "2-25": ["EDSA Day", DAY],
  "4-9": ["Kagitingan", OFF],
  "5-1": ["Labor Day", OFF],
  "6-12": ["Independence", OFF],
  "8-21": ["Ninoy Day", OFF],
  "10-5": ["Teachers' Day", DAY],
  "10-31": ["Halloween", DAY],
  "11-1": ["All Saints", OFF],
  "11-2": ["All Souls", OFF],
  "11-30": ["Bonifacio", OFF],
  "12-8": ["Immaculate", OFF],
  "12-24": ["Xmas Eve", OFF],
  "12-25": ["Christmas", OFF],
  "12-30": ["Rizal Day", OFF],
  "12-31": ["NY's Eve", OFF],
};

// follows the lunar calendar, so it's listed by year. Add more after 2030
const CHINESE_NEW_YEAR: Record<number, string> = { 2027: "2-6", 2028: "1-26", 2029: "2-13", 2030: "2-3" };

/** Easter Sunday of a year (the standard church calculation) */
const easter = (y: number) => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1, 12);
};

const philippines = (date: string): [string, string][] => {
  const d = new Date(`${date}T12:00`);
  const y = d.getFullYear(), m = d.getMonth() + 1, n = d.getDate(), weekday = d.getDay();
  const out: [string, string][] = [];
  if (FIXED[`${m}-${n}`]) out.push(FIXED[`${m}-${n}`]);
  if (CHINESE_NEW_YEAR[y] === `${m}-${n}`) out.push(["Chinese NY", OFF]);

  const fromEaster = Math.round((d.getTime() - easter(y).getTime()) / 86400000);
  if (fromEaster === -3) out.push(["Maundy Thu", OFF]);
  if (fromEaster === -2) out.push(["Good Friday", OFF]);
  if (fromEaster === -1) out.push(["Black Sat", OFF]);
  if (fromEaster === 0) out.push(["Easter", DAY]);

  // "the third Sunday" and the like
  const nth = Math.ceil(n / 7);
  if (m === 1 && weekday === 0 && nth === 3) out.push(["Sinulog", DAY]);
  if (m === 5 && weekday === 0 && nth === 2) out.push(["Mother's Day", DAY]);
  if (m === 6 && weekday === 0 && nth === 3) out.push(["Father's Day", DAY]);
  // last Monday of August
  if (m === 8 && weekday === 1 && n > 24) out.push(["Heroes Day", OFF]);
  return out;
};

/** the phone's time zone and region, as a first guess until one is picked */
const guess = () => {
  const { timeZone, locale } = Intl.DateTimeFormat().resolvedOptions();
  if (timeZone === "Asia/Manila") return "PH";
  return /[-_]([A-Z]{2})\b/.exec(locale)?.[1] ?? "PH";
};
/** a two-letter country code, or "none". Stays on this phone */
export const getCountry = () => Storage.getItemSync("holiday-country") ?? guess();
export const setCountry = (code: string) => Storage.setItemSync("holiday-country", code);

/** [code, name], A to Z */
export const countries = (): [string, string][] =>
  Object.entries(new Holidays().getCountries("en")).sort((a, b) => a[1].localeCompare(b[1]));

// shown as well as public holidays, where a country has them
const ALSO = /^(Valentine|Mother.s Day|Father.s Day|Halloween)/;
// working out a year is slow, so each one is done once
const years = new Map<string, Map<string, [string, string][]>>();

const abroad = (country: string, year: number) => {
  const key = `${country}-${year}`;
  let found = years.get(key);
  if (!found) {
    found = new Map();
    for (const h of new Holidays(country, { languages: ["en"] }).getHolidays(year) || []) {
      if (h.type !== "public" && !ALSO.test(h.name)) continue;
      const first = new Date(`${h.date.slice(0, 10)}T12:00`);
      // one that starts at sunset belongs to the next day
      if (Number(h.date.slice(11, 13)) >= 17) first.setDate(first.getDate() + 1);
      // some last several days
      const length = Math.max(1, Math.round((h.end.getTime() - h.start.getTime()) / 86400000));
      for (let i = 0; i < length; i++) {
        const d = new Date(first);
        d.setDate(d.getDate() + i);
        const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const list = found.get(date) ?? [];
        if (!list.some(([name]) => name === h.name)) found.set(date, [...list, [h.name, h.type === "public" ? OFF : DAY]]);
      }
    }
    years.set(key, found);
  }
  return found;
};

/** the built-in dates on "2027-03-26", as [name, kind] */
export const holidaysOn = (date: string): [string, string][] => {
  const country = getCountry();
  if (country === "PH") return philippines(date);
  if (country === "none") return [];
  return abroad(country, Number(date.slice(0, 4))).get(date) ?? [];
};
