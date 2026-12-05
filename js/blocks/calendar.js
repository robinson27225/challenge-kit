// The "Week N" section for the Calendar page, using the Calendar Event template.
// Times in this template are UTC (everywhere else in the kit they are ET). Matches the real Week 12 section.
import { calendarStamp } from "../dates.js";
import { checker } from "../derive.js";

export function calendarSection(c, d) {
    const k = checker();
    const g2g = k.need(c.g2gId, "G2G post ID");
    const revealId = k.need(c.revealYoutubeId, "Reveal YouTube video ID");
    const guestName = k.need(c.guest.name, "Guest name");
    const page = d.spaceSlug;
    const n = d.number;
    const zoom = c.standing.zoomId;
    const event = (lines) => `{{Calendar Event|display={{{1|}}}\n${lines.join("\n")}\n}}`;
    const s = d.sessions;
    const text = [
        `==== Week ${n} ====`,
        event([
            "|name=WikiTree Challenge",
            "|page=Help:WikiTree_Challenge",
            "|tracking=WikiTree_Challenge",
            "|length=1 week",
            `|start=${calendarStamp(s.kickoff.ms)}`,
            `|g2g=${g2g}`,
            `|fsp=[[${page.replaceAll("_", " ")}|${n} ${guestName}]]`,
        ]),
        event([
            "|name=WT Challenge", `|page=${page}`, "|length=1 hour", `|start=${calendarStamp(s.kickoff.ms)}`, `|g2g=${g2g}`,
            `|fsp={{Zoom|${zoom}|Week ${n} Kick off}}`,
        ]),
        event([
            "|name=WT Challenge", `|page=${page}`, "|length=1 hour", `|start=${calendarStamp(s.chat.ms)}`, `|g2g=${g2g}`,
            `|fsp={{Zoom|${zoom}|Week ${n} Weekend Chat}}`,
        ]),
        event([
            "|name=WT Challenge", `|page=${page}`, "|length=1 hour", `|start=${calendarStamp(s.wrap.ms)}`, `|g2g=${g2g}`,
            `|fsp={{Zoom|${zoom}|Week ${n} Wrap up}}`,
        ]),
        event([
            "|name=WT Challenge Reveal", `|page=${page}`, "|length=1 hour", `|start=${calendarStamp(s.reveal.ms)}`, `|g2g=${g2g}`,
            `|fsp={{YouTube|${revealId}|Week ${n}|playlist=${d.playlistTag}}}`,
        ]),
    ].join("\n");
    k.note("Times in this block are UTC, as in the real Week 12 section.");
    k.note("The calendar page name is not settled: your checklist says Space:Calendar_WikiTree_Challenge_YYYY, your plan said Calendar:WikiTree Challenge YYYY. Paste it into the page you actually use.");
    return { text, notes: k.notes };
}
