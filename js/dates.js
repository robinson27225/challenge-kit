// Date and time helpers. Dates are plain "YYYY-MM-DD" strings, times are "HH:MM" (24 hour), and every
// conversion between time zones goes through Intl, so daylight saving changes are handled for the real date.
import { ET } from "./config.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function parseISO(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) throw new Error(`Not a date (use YYYY-MM-DD): ${iso}`);
    const [y, mo, d] = [+m[1], +m[2], +m[3]];
    if (new Date(Date.UTC(y, mo - 1, d)).getUTCDate() !== d) throw new Error(`Not a real date: ${iso}`);
    return { y, m: mo, d };
}

const toMs = (iso) => {
    const { y, m, d } = parseISO(iso);
    return Date.UTC(y, m - 1, d);
};

export const isValidISO = (iso) => {
    try {
        parseISO(iso);
        return true;
    } catch {
        return false;
    }
};
export const addDays = (iso, n) => new Date(toMs(iso) + n * 86400000).toISOString().slice(0, 10);
export const weekdayIndex = (iso) => new Date(toMs(iso)).getUTCDay();
export const weekdayName = (iso) => DAYS[weekdayIndex(iso)];
export const isThursday = (iso) => weekdayIndex(iso) === 4;

export const dayMon = (iso) => `${parseISO(iso).d} ${MONTHS[parseISO(iso).m - 1].slice(0, 3)}`; // 3 Dec
export const dayMonth = (iso) => `${parseISO(iso).d} ${MONTHS[parseISO(iso).m - 1]}`; // 3 December
export const dayMonYear = (iso) => `${dayMon(iso)} ${parseISO(iso).y}`; // 3 Dec 2026
export const dayMonthYear = (iso) => `${dayMonth(iso)} ${parseISO(iso).y}`; // 3 December 2026
export const weekdayDayMon = (iso) => `${weekdayName(iso)}, ${dayMon(iso)}`; // Thursday, 3 Dec
export const weekdayDayMonth = (iso) => `${weekdayName(iso)}, ${dayMonth(iso)}`; // Thursday, 3 December
export const monthName = (iso) => MONTHS[parseISO(iso).m - 1];
export const yyyymmdd = (iso) => iso.replaceAll("-", "");

export function parseTime(time) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(time || "");
    if (!m || +m[1] > 23 || +m[2] > 59) throw new Error(`Not a time (use HH:MM): ${time}`);
    return { h: +m[1], mi: +m[2] };
}

/** "12:00" -> "Noon", "13:00" -> "1pm", "20:30" -> "8:30pm", "00:00" -> "12am". */
export function timeLabel(time) {
    const { h, mi } = parseTime(time);
    if (h === 12 && mi === 0) return "Noon";
    const suffix = h < 12 ? "am" : "pm";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return mi === 0 ? `${h12}${suffix}` : `${h12}:${String(mi).padStart(2, "0")}${suffix}`;
}

function zoneFields(ms, tz) {
    const dtf = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    });
    return Object.fromEntries(dtf.formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
}

function offsetMinutes(ms, tz) {
    const f = zoneFields(ms, tz);
    return (Date.UTC(+f.year, +f.month - 1, +f.day, +f.hour, +f.minute, +f.second) - ms) / 60000;
}

/** The moment (ms since 1970, UTC) when the clocks in `tz` read this date and time. */
export function zonedToUtcMs(iso, time, tz = ET) {
    const { y, m, d } = parseISO(iso);
    const { h, mi } = parseTime(time);
    const guess = Date.UTC(y, m - 1, d, h, mi);
    let t = guess - offsetMinutes(guess, tz) * 60000;
    const second = offsetMinutes(t, tz);
    if (second !== offsetMinutes(guess, tz)) t = guess - second * 60000;
    return t;
}

/** Date and time on the clocks of `tz` at moment `ms`. */
export function inZone(ms, tz) {
    const f = zoneFields(ms, tz);
    return { iso: `${f.year}-${f.month}-${f.day}`, time: `${f.hour}:${f.minute}` };
}

/** "2026-12-03 17:00:00", the format the Calendar Event template uses (UTC). */
export const calendarStamp = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
/** "20261203T170000Z", the format .ics files use (UTC). */
export const icsStamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
/** "5pm UTC" for the Space page and G2G schedule lines. */
export const utcLabel = (ms) => `${timeLabel(inZone(ms, "UTC").time)} UTC`;

/**
 * How a time reads for the guest: "6pm Hamburg". When the guest's date differs from the ET date,
 * the weekday is added: "9am Sydney (Fri)".
 */
export function guestTimeLabel(ms, tz, city, etIso) {
    const local = inZone(ms, tz);
    const base = `${timeLabel(local.time)} ${city}`;
    return local.iso === etIso ? base : `${base} (${weekdayName(local.iso).slice(0, 3)})`;
}
