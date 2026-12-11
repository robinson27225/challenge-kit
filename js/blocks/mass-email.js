// The mass email to people who have not taken part lately. The kit writes the whole "Message" file of the Mass Mail
// sheet's Apps Script (subject, plain text, and formatted text), so for a new challenge it is only copy and paste.
// The sending part of that script (its Code file), the list, and every address stay in the Mass Mail sheet, outside this
// public repository. Wording from Azure's real Challenge 12 email. Nothing is sent from here.
import { VERSION } from "../config.js";
import { dayMon, parseISO, weekdayDayMonth, addDays } from "../dates.js";
import { checker } from "../derive.js";
import { inline } from "../richtext.js";

/** "3–10 Dec", or "28 Jan–4 Feb" across two months (an en dash, as in the real subject line). */
function shortSpan(startIso, endIso) {
    return parseISO(startIso).m === parseISO(endIso).m ? `${parseISO(startIso).d}–${dayMon(endIso)}` : `${dayMon(startIso)}–${dayMon(endIso)}`;
}

const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Gmail's script drops emoji from formatted mail unless they are written as codes.
const html = (t) => esc(t).replace(/[\u{10000}-\u{10FFFF}]/gu, (ch) => `&#${ch.codePointAt(0)};`);
// A link reads "text (address)", and a bare web address stays as it is.
const plain = (source) => inline(source).map((p) => (p.href && p.href !== p.text ? `${p.text} (${p.href})` : p.text)).join("");
const partsHtml = (source) => inline(source).map((p) => (p.href ? `<a href="${esc(p.href)}" style="color:#25422D;">${html(p.text)}</a>` : html(p.text))).join("");

/** The email as a list of pieces: { p: [line, ...] } or { ul: [[label, text], ...] }. */
function pieces(c, d, k) {
    const s = d.sessions;
    const name = k.need(c.guest.name, "Guest name");
    const intro = k.need(c.guest.intro, "Guest intro");
    const g2g = k.need(d.g2gUrl, "G2G registration post number");
    const reach = c.guest.connections.trim().replace(/\.$/, "");
    if (!reach) k.note("\"Where the connections reach\" is empty, so the paragraph about the CC7 is left out.");
    if (!d.revealWatch) k.note("The reveal line has no YouTube link until the reveal video ID is in the form.");
    return [
        { p: ["Our next WikiTree Challenge is about to begin, and we'd love to have you back at the table."] },
        { p: [`This round, our guest star is [${name}](${d.guestUrl}), ${intro} We'll be growing ${d.pn.poss} connections out to seven degrees in every direction.`] },
        ...(reach ? [{ p: [`${d.pn.Poss} [CC7](${d.cc7Url}) so far reaches into ${reach}. If past challenges are any guide, that list will keep growing all week.`] }] : []),
        {
            ul: [
                ["When:", `${weekdayDayMonth(c.start)} (${s.kickoff.etLabel}) through ${weekdayDayMonth(d.endIso)}`],
                ["Register:", `Just post an answer here → ${g2g}`],
                ["Challenge space page:", d.spaceUrl],
                ["Reveal:", `${weekdayDayMonth(c.revealDate)} at ${s.reveal.etLabel}${d.revealWatch ? ` → ${d.revealWatch}` : ""}`],
            ],
        },
        { p: ["No special skills required. Every helper makes a difference, and you'll get an email with all the how-to details before we begin.", "You've made past challenges a huge success, and it wouldn't be the same without you. Hope to see you there!"] },
        { p: ["Happy collaborating,", "Azure and the WikiTree Challenge team"] },
    ];
}

const list = (lines) => lines.map((l) => `    ${JSON.stringify(l)}`).join(",\n");

/** { subject, body (Markdown-like, for the preview), text, html, script (the Message file), notes }. */
export function massEmail(c, d) {
    const k = checker();
    const parts = pieces(c, d, k);
    const name = c.guest.name.trim() || "[GUEST NAME]";
    const subject = `Week ${d.number} is here: let’s research ${name} together! (${shortSpan(c.start, d.endIso)})`;
    const textLines = parts.flatMap((b, i) => [...(i ? [""] : []), ...(b.p ? b.p.map(plain) : b.ul.map(([label, t]) => `* ${label} ${plain(t)}`))]);
    const htmlLines = [
        "<div style=\"font-family:Calibri,Roboto,Arial,sans-serif; font-size:15px; line-height:1.5; color:#25422D; max-width:640px;\">",
        ...parts.flatMap((b) => (b.p ? [`<p>${b.p.map(partsHtml).join("<br>")}</p>`] : ["<ul>", ...b.ul.map(([label, t]) => `<li><strong>${label}</strong> ${partsHtml(t)}</li>`), "</ul>"])),
        "</div>",
    ];
    const challenge = `${d.year} Challenge ${d.number}, ${name}`;
    const script = `// WikiTree Challenge mass email: the MESSAGE for ${challenge.replace(/\s+/g, " ")}
// Made by the Challenge Kit (${VERSION}). Paste this over EVERYTHING in the Message file
// of the Mass Mail script, save, then run previewMassEmail from the Code file.
// Emails go out in two forms, so the message is in here twice: "text" is plain
// and "html" is formatted. To change the wording, change both.

var MESSAGE = {
  challenge: ${JSON.stringify(challenge)},
  kickoff: ${JSON.stringify(c.start)}, // the script refuses to send after this date
  subject: ${JSON.stringify(subject)},
  text: [
${list(textLines)}
  ].join("\\n"),
  html: [
${list(htmlLines)}
  ].join("\\n")
};
`;
    k.note(`Send it ${dayMon(addDays(c.start, -14))} to ${dayMon(addDays(c.start, -7))}. In the Mass Mail sheet's script, paste it over everything in the Message file, save, then run the preview, the test, and the send.`);
    const body = parts.map((b) => (b.p ? b.p.join("\n") : b.ul.map(([label, t]) => `* ${label} ${t}`).join("\n"))).join("\n\n");
    return { subject, body, text: textLines.join("\n"), html: htmlLines.join("\n"), script, headers: [["Subject", subject]], notes: k.notes };
}
