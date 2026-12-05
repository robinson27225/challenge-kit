// The email to the project leaders (and the WikiTree Team and Ambassadors Google groups) that asks them to share the
// coming challenge with their project members. From Azure's real Challenge 12 email (sent 30 November 2026).
// The group addresses are not stored here (this file is uploaded to a public server): the To and Cc lines use the names
// Gmail already knows. The body is a small Markdown-like source, shown formatted and copied as formatted text (richtext.js).
import { parseISO, dayMon } from "../dates.js";
import { checker } from "../derive.js";
import { dateSpan } from "./emails.js";

/** The Space page "Locations" list (# 🇩🇪 '''Germany''', ## Hamburg, ...) -> ["Germany: Hamburg, Niedersachsen", "United States: Michigan"]. */
export function locationLines(markup) {
    const lines = [];
    for (const raw of String(markup || "").split("\n")) {
        const m = raw.trim().match(/^(#{1,2})\s*(.*)$/);
        if (!m) continue;
        const text = m[2].replace(/'''/g, "").replace(/\[\[|\]\]/g, "").replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}️‍]/gu, "").trim();
        if (!text) continue;
        if (m[1] === "#") lines.push({ country: text, places: [] });
        else if (lines.length) lines[lines.length - 1].places.push(text);
    }
    return lines.map((l) => (l.places.length ? `${l.country}: ${l.places.join(", ")}` : l.country));
}

/** "3-10 Dec", or "28 Dec-4 Jan" across two months (a plain hyphen, as in the real subject line). */
function shortSpan(startIso, endIso) {
    const a = parseISO(startIso);
    const b = parseISO(endIso);
    return a.m === b.m ? `${a.d}-${dayMon(endIso)}` : `${dayMon(startIso)}-${dayMon(endIso)}`;
}

export function leadersEmail(c, d) {
    const k = checker();
    const name = k.need(c.guest.name, "Guest name");
    const intro = k.need(c.guest.intro, "Guest intro");
    const g2g = k.need(d.g2gUrl, "G2G post ID");
    const places = locationLines(c.locations);
    if (!places.length) k.note("The country list is empty. Type the Locations list (the box in the Space page group of the form) and the bullets fill in.");
    const lines = [
        "Our next WikiTree Challenge is almost here, and we'd love your help getting the word out to your project members.",
        "",
        `This round (week ${d.number}, running ${dateSpan(c.start, d.endIso).replace("–", "-")}) features [${name}](${d.guestUrl}), ${intro} As with every challenge, we start out in a small handful of countries, but if past rounds are any guide, the familial connections will carry us into many more locations across the globe before the week is out. There's a good chance your project's specialty will come into play, whatever it is.`,
        "",
        `Here's where ${d.first || name}'s cc7 stands so far:`,
        ...places.map((p) => `* ${p}`),
        "",
        "Two reasons your members' participation matters so much:",
        "",
        "First, the Challenge is one of our best ways to spread the word about WikiTree. We don't advertise, so it's the enthusiasm and reach of members like yours that keeps the Challenge growing and brings new genealogists to the tree.",
        "",
        "Second, when members dig in with solid research and genuine collaboration, the Challenge becomes a living showcase of what we do best: a great example of #CollaborativeGenealogy and exactly why WikiTree is #WhereGenealogistsCollaborate.",
        "",
        "Please share with your project:",
        "",
        `👉 ${g2g}`,
        "",
        "No special skills are needed to join, so everyone in your project is welcome. Thank you for all you do to keep this community thriving. We hope to see your members there!",
        "",
        "Warmly,",
        "Azure and the WikiTree Challenge team",
    ];
    k.note("To and Cc use the names Gmail already knows (the project leaders, the WikiTree Team, and the Ambassadors groups). The group addresses are not stored in the kit's files because they are uploaded to a public server.");
    k.note("The country list comes from the Locations list in the form, as of today. Update it closer to sending if the guest's CC7 has grown, or edit the bullets in Gmail.");
    return {
        text: lines.join("\n"),
        headers: [
            ["To", "WikiTree's Project Leaders"],
            ["Cc", "The WikiTree Team, the WikiTree Ambassadors group"],
            ["Subject", `Help spread the word: next WikiTree Challenge (${shortSpan(c.start, d.endIso)}) needs your projects!`],
        ],
        notes: k.notes,
    };
}
