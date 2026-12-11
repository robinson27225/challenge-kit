// The file the Social Scheduler's "Import a challenge" screen reads. It holds no post wording: the wording is in Azure's WTC_
// templates in the Scheduler. This file holds only what fills their blanks (the challenge number, dates, guest, G2G post
// numbers, reveal time) and when each of the ten posts goes out. It is saved as a download and is never sent anywhere.
import { addDays, dayMon, parseISO, timeLabel, weekdayName, zonedToUtcMs } from "../dates.js";

export const FILE_FORMAT = "wikitree-challenge-social";
export const POST_TIMEZONE = "America/Los_Angeles";
/** Every challenge post goes out at 5:30am Pacific. Challenge 1 of a year may start at another time, so the Scheduler lets each time be changed before saving. */
export const POST_TIME = "05:30";
/** Stands in for the Short's YouTube id until it is published (the Scheduler refuses to post anything that still has it). */
export const YOUTUBE_STAND_IN = "YOUTUBE-ID-HERE";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "3-10 Dec", or "28 Dec-4 Jan" when the week crosses a month. */
export function weekDates(startIso) {
    const a = parseISO(startIso);
    const b = parseISO(addDays(startIso, 7));
    return a.m === b.m ? `${a.d}-${b.d} ${MONTHS[a.m - 1]}` : `${a.d} ${MONTHS[a.m - 1]}-${b.d} ${MONTHS[b.m - 1]}`;
}

const fridayAfter = (iso) => {
    const wd = new Date(Date.UTC(parseISO(iso).y, parseISO(iso).m - 1, parseISO(iso).d)).getUTCDay();
    return addDays(iso, ((5 - wd + 7) % 7) || 7);
};

/** The ten stages: its key in the Scheduler, its label, the day, and which G2G post its link goes to. */
export function stageDays(c) {
    return [
        { stage: "open", label: "Registration Open (the Short)", day: addDays(c.start, -31), g2g: "registration" },
        { stage: "week_out", label: "Week Out", day: addDays(c.start, -7), g2g: "registration" },
        { stage: "two_days", label: "Two Days", day: addDays(c.start, -2), g2g: "registration" },
        { stage: "kickoff", label: "Kick-Off", day: c.start, g2g: "collaboration" },
        { stage: "chat", label: "Weekend Chat", day: addDays(c.start, 2), g2g: "collaboration" },
        { stage: "halfway", label: "Halfway", day: addDays(c.start, 3), g2g: "collaboration" },
        { stage: "winding_down", label: "Winding Down", day: addDays(c.start, 5), g2g: "collaboration" },
        { stage: "wrapup", label: "Wrap-Up", day: addDays(c.start, 7), g2g: "collaboration" },
        { stage: "reveal", label: "Reveal", day: c.revealDate, g2g: null },
        { stage: "highlights", label: "Highlights", day: c.revealDate ? fridayAfter(c.revealDate) : "", g2g: "highlights" },
    ];
}

export const importFileName = (c, d) => `social-import-${c.year}-${String(d.number).padStart(2, "0")}.json`;
/** The name the Scheduler files its posts under (and the Challenge table groups them by). */
export const challengeName = (c, d) => `WTC ${c.year} ${String(d.number).padStart(2, "0")}`;

export function socialImport(c, d) {
    const notes = [];
    const g = c.guest;
    const need = (value, label) => {
        const v = typeof value === "string" ? value.trim() : value;
        if (!v) notes.push(`${label} is empty, so the posts that need it will show a blank in the Scheduler's preview.`);
        return v || "";
    };
    if (!c.start) notes.push("The start date is empty.");
    const guest = need(g.name, "The guest's name");
    const ids = { registration: String(c.g2gId || "").trim(), collaboration: String(c.collabG2gId || "").trim(), highlights: String(c.highlightsG2gId || "").trim() };
    if (!ids.registration) notes.push("The G2G registration post number is empty. Registration Open, Week Out, and Two Days need it.");
    if (!ids.collaboration) notes.push("The G2G collaboration post number is empty. Kick-Off through Wrap-Up need it, so import those once it exists.");
    if (!ids.highlights) notes.push("The G2G Highlights post number is empty, so Highlights is left out of this file. Save it again after the reveal.");
    if (c.start && weekdayName(c.start) !== "Thursday") {
        notes.push(`The challenge starts on a ${weekdayName(c.start)}, but your Week Out and Two Days templates say "Thursday {{date}} at Noon ET" and the others say Noon ET. Edit those templates (or each post in the Queue) before they go out.`);
    }
    const revealTime = c.times && c.times.reveal;
    const values = {
        week: String(d.number || ""),
        guest,
        date: c.start ? dayMon(c.start) : "",
        dates: c.start ? weekDates(c.start) : "",
        time: revealTime ? timeLabel(revealTime) : "",
        "his/her/their": d.pn ? d.pn.poss : "their",
        yt_id: String(c.revealYoutubeId || "").trim(),
        youtube: YOUTUBE_STAND_IN,
    };
    if (!values.yt_id) notes.push("The Reveal's YouTube video ID is empty (the Reveal post's {{YT_ID}} blank). Fill it in once the StreamYard broadcast exists.");
    const posts = [];
    for (const s of stageDays(c)) {
        if (!s.day) {
            notes.push(`${s.label} has no date yet.`);
            continue;
        }
        if (s.stage === "highlights" && !ids.highlights) continue;
        const post = { stage: s.stage, label: s.label, day: s.day, at: new Date(zonedToUtcMs(s.day, POST_TIME, POST_TIMEZONE)).toISOString(), values: {} };
        if (s.g2g && ids[s.g2g]) post.values.g2g = ids[s.g2g];
        posts.push(post);
    }
    notes.push(`Each post is set for ${timeLabel(POST_TIME)} Pacific on its day. The Scheduler shows the time in Eastern and Pacific and lets you change any of them before saving.`);
    const file = { format: FILE_FORMAT, version: 1, challenge: challengeName(c, d), values, posts };
    return { fileName: importFileName(c, d), file, text: JSON.stringify(file, null, 2), notes };
}
