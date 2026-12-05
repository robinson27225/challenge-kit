// Hold template and research note for each great-grandparent. Wording is Azure's, from the real Challenge 12 profiles.
import { dayMon, dayMonYear, parseISO, timeLabel } from "../dates.js";
import { checker } from "../derive.js";

/** "3-10 Dec" inside one month, "31 Dec-7 Jan" across two months. */
export function weekRange(startIso, endIso) {
    const a = parseISO(startIso);
    const b = parseISO(endIso);
    return a.m === b.m ? `${a.d}-${dayMon(endIso)}` : `${dayMon(startIso)}-${dayMon(endIso)}`;
}

export function holdTemplate(c, d) {
    return `{{Hold Request
|id= ${c.standing.wtcAccount}
|name=WikiTree Challenge
|date=${dayMonYear(c.start)}
}}`;
}

/** The bullet under "== Research Notes ==" (the signature ~~~~ stays as typed: WikiTree adds it when Azure saves). */
export function researchNoteBullet(c, d) {
    const k = checker();
    const g2g = k.need(c.g2gId, "G2G post ID");
    const guestName = k.need(c.guest.name, "Guest name");
    const text =
        `*This profile is part of the [[Help:WikiTree Challenge|WikiTree Challenge]] (${weekRange(c.start, d.endIso)}) for guest star, ` +
        `[[${c.guest.id}|${guestName}]], which is why it has the Hold Request sticker currently. ` +
        `Challenge participants, please wait until after the kick-off at ${timeLabel(c.times.kickoff)} ET on ${dayMonYear(c.start)} to begin working. ` +
        `If you haven't registered yet, join us! {{G2GLink|${g2g}}} ~~~~`;
    return { text, notes: k.notes };
}

/** Template, a blank gap, then the Research Notes heading and bullet, as on the real profiles. */
export function holdAndNote(c, d) {
    const note = researchNoteBullet(c, d);
    return {
        text: `${holdTemplate(c, d)}\n\n\n== Research Notes ==\n${note.text}`,
        notes: [...note.notes, "If the profile already has a Research Notes section, paste only the bullet (the second button) under it."],
    };
}
