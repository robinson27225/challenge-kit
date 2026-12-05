// The Zooms and the reveal as a calendar file (.ics) for Azure to import into the WikiTree Events Google Calendar.
// Titles, descriptions, locations, and lengths follow the Challenge 12 events already on that calendar:
// title "WikiTree Challenge Kick-off" and so on, the G2G link as the description, the Zoom or YouTube link as the location,
// 30 minutes for each Zoom and 1 hour for the reveal. Importing creates events, so Azure does that herself.
import { icsStamp } from "../dates.js";
import { checker } from "../derive.js";

export function eventDetails(c, d) {
    const s = d.sessions;
    const description = d.g2gUrl;
    // Google Calendar turns a location that is only a Zoom link into its own "Join Zoom Meeting" button and leaves the Location
    // field empty (it does the same if text comes before the link). So the Zoom link is also written into the description of
    // the three Zoom sessions, after the G2G link, where it stays as a plain link.
    const zoomDescription = `${description}\nWikiTree Zoom: ${d.zoomUrl}`;
    return [
        { key: "kickoff", title: "WikiTree Challenge Kick-off", session: s.kickoff, location: d.zoomUrl, description: zoomDescription },
        { key: "chat", title: "WikiTree Challenge Weekend Chat", session: s.chat, location: d.zoomUrl, description: zoomDescription },
        { key: "wrap", title: "WikiTree Challenge Wrap-Up", session: s.wrap, location: d.zoomUrl, description: zoomDescription },
        { key: "reveal", title: "WikiTree Challenge Reveal", session: s.reveal, location: d.revealWatchPlaylist, description },
    ];
}

/** Escapes text for an .ics value. */
const esc = (t) => String(t).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Folds a line to 75 bytes, continuing on the next line after a space (RFC 5545), without splitting a character. */
export function fold(line) {
    const enc = new TextEncoder();
    const out = [];
    let current = "";
    let bytes = 0;
    for (const ch of line) {
        const b = enc.encode(ch).length;
        const limit = out.length === 0 ? 75 : 74; // a continuation line starts with one space
        if (bytes + b > limit) {
            out.push(current);
            current = "";
            bytes = 0;
        }
        current += ch;
        bytes += b;
    }
    out.push(current);
    return out.map((l, i) => (i === 0 ? l : ` ${l}`)).join("\r\n");
}

export function buildIcs(c, d, now = new Date()) {
    const k = checker();
    k.need(c.g2gId, "G2G post ID");
    if (!d.revealWatchPlaylist) k.note("The reveal location is empty until the reveal YouTube video ID is in the form.");
    const stamp = icsStamp(now.getTime());
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Challenge Kit//WikiTree Challenge//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
    for (const e of eventDetails(c, d)) {
        lines.push(
            "BEGIN:VEVENT",
            `UID:wtc-${c.year}-${d.number}-${e.key}@challenge-kit`,
            `DTSTAMP:${stamp}`,
            `DTSTART:${icsStamp(e.session.ms)}`,
            `DTEND:${icsStamp(e.session.ms + e.session.minutes * 60000)}`,
            `SUMMARY:${esc(e.title)}`,
            `DESCRIPTION:${esc(e.description)}`,
            `LOCATION:${esc(e.location)}`,
            "END:VEVENT"
        );
    }
    lines.push("END:VCALENDAR");
    k.note("Google Calendar moves the Zoom link out of Location into its own Zoom Meeting button and leaves Location empty. The Zoom link is also in each description. Whether ChronicleBot (the Discord reminders) reads the Zoom button or the description could not be tested here: check the first reminder it posts.");
    k.note("Importing adds four events to the calendar you choose. Try it on a scratch calendar first, then import into WikiTree Events. Importing the same file again with the same UIDs updates the events instead of copying them (Google may still show copies, so delete the old ones first if it does).");
    return { text: lines.map(fold).join("\r\n") + "\r\n", notes: k.notes };
}
