// Email drafts from Azure's real examples: the guest "links and details" email (sent about 31 days before kick-off)
// and the request to past team captains. Drafts only. Nothing is sent from here.
import { dayMon, dayMonth, parseISO, weekdayDayMon, weekdayDayMonth, monthName, guestTimeLabel } from "../dates.js";
import { checker } from "../derive.js";

const WIKITREE_HANDLES = [
    ["facebook", "Facebook", "@WikiTreeOfficial"],
    ["x", "X/Twitter", "@WTChallenge"],
    ["instagram", "Instagram", "@WikiTreers"],
    ["threads", "Threads", "@WikiTreers"],
    ["bluesky", "Bluesky", "@WikiTree"],
    ["linkedin", "LinkedIn", "@WikiTree"],
    ["youtube", "YouTube", "@WikiTreers"],
];

export function guestEmail(c, d) {
    const k = checker();
    const g = c.guest;
    const s = d.sessions;
    const first = k.need(d.first, "Guest name");
    const captain = k.need(c.captain.name, "Captain name");
    const g2g = k.need(d.g2gUrl, "G2G post ID");
    const greenRoom = k.need(c.greenRoomUrl, "Green room link");
    const reveal = k.need(d.revealWatch, "Reveal YouTube video ID");
    const local = (session) => {
        if (!g.tz || !g.city) return session.etLabel;
        return `${session.etLabel} / ${guestTimeLabel(session.ms, g.tz, g.city, session.iso)}`;
    };
    if (!g.tz || !g.city) k.note("No guest city and time zone in the form, so the schedule shows ET only. Add both to get local times like \"6pm Hamburg\".");
    // Real wording: "... as our guest star, and thank you for the profiles you've already added ... GEDCOM." With no thanks, the sentence ends with "!".
    const thanks = g.thanks.trim() ? `, and thank you for ${g.thanks.trim()}.` : "!";
    const already = g.alreadyNoted.trim() ? `${g.alreadyNoted.trim()} ` : "";
    const handleRows = WIKITREE_HANDLES.map(([key, label, wt]) => `${label}\t${wt}\t${g.handles[key].trim() || "(none yet)"}`).join("\n");
    if (WIKITREE_HANDLES.some(([key]) => !g.handles[key].trim())) k.note("Some social handles for the guest are empty and show as \"(none yet)\". Fill them in or edit the line.");
    const body = `Hello ${first},

Here are all the links and details for your upcoming WikiTree Challenge week! We're so excited to have you as our guest star${thanks}

Besides myself and Eowyn, Greg Clarke and Celia Marsh are also on the Challenge leadership team. Your team captain for the week is ${captain}.

Your challenge post in our community forum (G2G) is here: ${g2g}

Feel free to add any notes or information about your family tree to the "Notes from Guest Star" section of your challenge space page: ${d.spaceUrl}

KEY DATES
${dayMon(s.kickoff.iso)}: Challenge kicks off (${s.kickoff.etLabel})
${dayMon(s.chat.iso)}: Challenge weekend chat (${s.chat.etLabel})
${dayMon(s.wrap.iso)}: Challenge wraps up (${s.wrap.etLabel})
${dayMon(s.reveal.iso)}: Challenge Reveal ${s.reveal.etLabel}
YOUR SCHEDULE
Event\tDate\tTime\tWhere
Kick-off\t${weekdayDayMon(s.kickoff.iso)}\t${local(s.kickoff)}\tZoom
Weekend Chat*\t${weekdayDayMon(s.chat.iso)}\t${local(s.chat)}\tZoom
Wrap-up*\t${weekdayDayMon(s.wrap.iso)}\t${local(s.wrap)}\tZoom
Your reveal\t${weekdayDayMon(s.reveal.iso)}\t${local(s.reveal)}\tGreen room
*The weekend chat and wrap-up may contain research spoilers, so you may prefer to skip those and be surprised at the reveal! We'd love to have you at the kick-off.

REVEAL EVENT
${weekdayDayMon(s.reveal.iso)}, ${s.reveal.etLabel}: YouTube stream (to share): ${reveal}
Your "green room" access: ${greenRoom}
Please join the green room five to ten minutes ahead. Greg hosts, it runs about an hour.
I have a few asks before we get started:

Your GEDCOM: The collateral lines are the part we're especially glad to have, because we work outward through seven degrees of connection rather than straight up your pedigree, which means siblings, their spouses and children, cousins, and in-laws all count toward the week. The people sharing your surname whom you haven't been able to attach are welcome too, since working out where one of them belongs is exactly the sort of find a week like this produces. If particular branches are unconfirmed, point them out and we'll treat those as leads rather than facts.
Social media handles: Here are the handles we have for you. Please let me know if any are wrong or if there are others you'd like us to use.
Channel\tWikiTree\tYou
${handleRows}
Notes for your space page: Is there anything you'd like to share about your family, research interests, or brick walls? ${already}Anything else you can point the volunteers toward helps, and these notes are where the best surprises tend to start.
Happy to jump on a Zoom if that would be useful. Send me a couple of times that suit you and I'll work around them.

Please don't hesitate to reach out with any questions. We're looking forward to your week!

Warmly,
Azure Robinson
WikiTree Challenge Coordinator`;
    k.note("The GEDCOM paragraph is copied from last month's email. Delete it if this guest did not send or promise a GEDCOM.");
    if (!g.email.trim()) k.note("No guest email in the form, so the To line is a placeholder. Fill it from the Challenge Tracker (button under the guest's WikiTree ID).");
    return withHeaders([["To", g.email.trim() || "[GUEST EMAIL]"], ["Subject", "Your WikiTree Challenge: links and details"]], body, k.notes);
}

/** Header lines (shown above the body, not copied) plus the body. `text` keeps both in one piece, as the examples read.
 *  There is no From line: Gmail sends from the account that is open. */
export function withHeaders(headers, body, notes) {
    return { text: `${headers.map(([name, value]) => `${name}: ${value}`).join("\n")}\n\n${body}`, headers, body, notes };
}

/** "10–17 September", or "31 December–7 January" across two months (an en dash, not an em dash). */
export function dateSpan(startIso, endIso) {
    const a = parseISO(startIso);
    const b = parseISO(endIso);
    return a.m === b.m ? `${a.d}–${b.d} ${monthName(endIso)}` : `${dayMonth(startIso)}–${dayMonth(endIso)}`;
}

export function captainRequestEmail(c, d) {
    const k = checker();
    const s = d.sessions;
    const name = k.need(c.guest.name, "Guest name");
    const intro = k.need(c.guest.intro, "Guest intro");
    const cc7 = k.need(c.cc7Summary, "CC7 summary paragraph");
    const g2g = k.need(d.g2gUrl, "G2G post ID");
    const body = `Challenge ${d.number} is coming up ${dateSpan(c.start, d.endIso)}, and I am looking for a team captain.

Our guest star is ${name}, ${intro}

${cc7}

The week at a glance:
• ${weekdayDayMonth(s.kickoff.iso)}, ${s.kickoff.etLabel}: Kick-off
• ${weekdayDayMonth(s.chat.iso)}, ${s.chat.etLabel}: Weekend Chat
• ${weekdayDayMonth(s.wrap.iso)}, ${s.wrap.etLabel}: Wrap-up

If you have led before, you know the shape of it: communicate throughout the challenge with the team, keep an eye on the space page, answer questions as they come up, and help people find somewhere useful to dig in. Eowyn, Greg, Celia, and I are all right there with you.

If you have the time and the interest, just reply and let me know. If this month is not the right one, no need to explain: another challenge will come around soon.

Thank you all for everything you have done for these challenges.

Warmly,
Azure

Challenge ${d.number} space page: ${d.spaceUrl}
G2G post: ${g2g}`;
    k.note("Bcc is shown as [PAST CAPTAINS]: put the list of past captains in Bcc so they cannot see each other (assumed from your email rules; your example did not show the address fields).");
    k.note("The em dashes in your example were replaced with a comma, a colon, and a comma, to follow your no-em-dash rule. The date range keeps an en dash.");
    return withHeaders([["Bcc", "[PAST CAPTAINS]"], ["Subject", `Team captain wanted for WikiTree Challenge ${d.number}: ${dateSpan(c.start, d.endIso)}`]], body, k.notes);
}
