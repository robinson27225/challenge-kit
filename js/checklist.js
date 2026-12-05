// The setup checklist: Azure's working checklist from the Mark Burdack challenge, turned into a template.
// Every date is counted from kick-off (T, always a Thursday), or from the reveal. Items that have no
// date in her list have none here either (due is null): the kit does not guess dates.
import { addDays, dayMon, weekdayIndex, weekdayName } from "./dates.js";

export const fridayAfter = (iso) => addDays(iso, ((5 - weekdayIndex(iso) + 7) % 7) || 7);

function words(c, d) {
    const name = c.guest.name || "the guest";
    return {
        name,
        first: d.first || "the guest",
        pos: d.pn.poss,
        id: c.guest.id,
        year: c.year,
        yy: d.yy,
        n: d.number,
        end: dayMon(d.endIso),
        start: dayMon(c.start),
    };
}

/** Builds the sections. Each item: { id, text, due (YYYY-MM-DD or null), dueLabel, tab }. */
export function buildChecklist(c, d) {
    const w = words(c, d);
    const T = (n) => addDays(c.start, n);
    const R = (n) => addDays(c.revealDate, n);
    const s = d.sessions;
    const item = (id, text, due, extra = {}) => ({ id, text, due, ...extra });
    const post = (id, label, due, dueLabel) => item(id, `Post: ${label}`, due, { dueLabel });
    const REGISTRATION = T(-31);

    const sections = [
        {
            id: "A",
            title: `${w.year} yearly setup`,
            note: "Only for the first challenge of the year.",
            applies: Boolean(c.firstOfYear),
            items: [
                item("a-calendar-page", `The calendar page for ${w.year} exists (\`Space:Calendar_WikiTree_Challenge_${w.year}\`)`, null, { dueLabel: "before registration setup" }),
                item("a-tracker-tabs", `${w.year} tabs in the Tracker (Calendar, Participants, CC7 Count, Scoreboard)`, null, { dueLabel: "before registration setup" }),
                item("a-bounty-sheet", `WTC Bounty ${w.year} sheet, with tab 1 cleared`, null, { dueLabel: "before registration setup" }),
                item("a-badge-category", `Captain badge link is \`challenge_captain_${w.yy}\`, and the space page category is \`WikiTree Challenge ${w.year} Work Pages\``, null, { dueLabel: "before registration setup" }),
                item("a-prop", `Apps Script \`PROP\` naming checked for ${w.year}`, null, { dueLabel: "before registration setup" }),
                item("a-review-g2g", `Yearly Review G2G post for ${Number(w.year) - 1}`, null, { dueLabel: "before registration setup" }),
            ],
        },
        {
            id: "B",
            title: "Guest booking",
            note: "Before registration opens.",
            items: [
                item("b-confirmed", `Guest and dates confirmed (${w.start} to ${w.end})`, REGISTRATION),
                item("b-drive", "Drive folder set up", REGISTRATION),
                item("b-social", "Social links on hand", REGISTRATION),
                item("b-id", `${w.first}'s WikiTree ID noted`, REGISTRATION),
                item("b-captain", "Team captain confirmed (if there isn't one yet, send the past team captain outreach)", REGISTRATION, { tab: "emails" }),
                item("b-honor", `${w.first} has signed the Honor Code (Wiki Genealogist)`, REGISTRATION),
                item("b-gedcom", `Get ${w.first}'s tree or GEDCOM`, REGISTRATION),
                item("b-greats", "Add any missing great-grandparents to WikiTree (the Great-grandparents tab shows which are missing)", REGISTRATION, { tab: "ancestors" }),
                item("b-tree", `Build the tree on WikiTree out to the 2nd-great-grandparents before ${w.start}`, T(-1)),
                item("b-headshot", "Headshot permission, and the headshot file", REGISTRATION),
                item("b-reveal", "Reveal time chosen (Wed 8pm ET or Thu 1pm ET)", REGISTRATION),
                item("b-bio", "Guest bio (2 to 3 sentences, ends with where the guest lives)", REGISTRATION),
            ],
        },
        {
            id: "C",
            title: "Registration setup",
            note: "By about 31 days before kick-off.",
            items: [
                item("c-calendar-section", `Challenge section on the Calendar page for ${w.year}`, REGISTRATION, { tab: "calendar" }),
                item("c-help-row", `Calendar row on \`Help:WikiTree_Challenge\` (shading alternates from the row above; headshot named \`${w.id || "[guest ID]"}.png\`)`, REGISTRATION),
                item("c-google-calendar", "Zooms and reveal on the WikiTree Events Google Calendar (import the file from the Calendar file tab)", REGISTRATION, { tab: "ics" }),
                item("c-cc7-pdf", "PDF of the starting CC7 circles view uploaded to Drive", REGISTRATION),
                item("c-cc7-count", "Record the starting CC7 count in the Tracker (recount if the great-grandparent additions change it)", REGISTRATION),
                item("c-graphics-1", `\`WikiTree_Challenge_${w.year}_Challenge_${w.n}-1.png\` and \`-2.png\``, REGISTRATION),
                item("c-graphics-2", "YouTube cover, G2G image, and headshot (check the dates on every graphic)", REGISTRATION),
                item("c-hold", "Hold template and research note on the eight great-grandparents", REGISTRATION, { tab: "hold" }),
                item("c-headshot-up", "Headshot uploaded to the guest's profile and set as the primary photo", REGISTRATION),
                item("c-g2g", "G2G registration post, with the eight added as answers and then hidden (post it first: the other blocks need its number)", REGISTRATION, { tab: "g2g" }),
                item("c-space", "Space page created from the markup", REGISTRATION, { tab: "space" }),
                item("c-space-images", "Guest photo as the primary image, `WikiTree_Media-4.jpg` as the background", REGISTRATION),
                item("c-space-people", `${c.standing.wtcAccount} as profile manager; Greg, Celia, and the captain on the trusted list`, REGISTRATION),
                item("c-cc7-csv", "Get the CC7 CSV file from the CC7 Views app (the CSV button). It gives the starting CC7 count, the locations, and where the connections reach", REGISTRATION, { href: d.cc7Url, hrefText: "(open CC7 Views)" }),
                item("c-bounty-tab", `Bounty sheet tab ${w.n}: the great-grandparent IDs in the Connection column of Connection Bounties (copy them from the Great-grandparents tab; Profile fills itself, and the participant ID stays empty until a win)`, REGISTRATION, { tab: "ancestors", ...(c.standing.bountySheetUrl ? { href: c.standing.bountySheetUrl, hrefText: "(open the sheet)" } : {}) }),
                item("c-space-locations", "Locations prefilled from the CC7 export", REGISTRATION),
                item("c-space-bounty", "Bounty Connections prefilled with the eight; Brick Walls left for Celia", REGISTRATION),
                item("c-space-discord", "Discord channel link filled in, times in ET, keep the `Bounty_Opportunties` spelling", REGISTRATION),
                item("c-streamyard", "StreamYard/YouTube reveal broadcast, and note the green room link", REGISTRATION),
                item("c-guest-email", "Links & Details email to the guest", REGISTRATION, { tab: "emails" }),
                item("c-captain-badge", "Captain badge (plus the Team Captain Instructions page if this is a new captain)", REGISTRATION),
                post("c-post-open", "Registration Open", REGISTRATION),
            ],
        },
        {
            id: "D",
            title: "Outreach",
            note: "7 to 14 days before kick-off.",
            items: [
                item("d-previous", `Previous participants email through the Apps Script (\`PROP\` = \`NEXT_ROW_WTC${w.n}\`, plus whatever ${w.year} naming you choose)`, T(-14), { dueLabel: `${dayMon(T(-14))} to ${dayMon(T(-7))}` }),
                item("d-leaders", "Project leaders email to the Google group (with the Team and Ambassadors groups on Cc)", T(-14), { dueLabel: `${dayMon(T(-14))} to ${dayMon(T(-7))}`, tab: "emails" }),
                item("d-other", "Other community posts as fitting", T(-14), { dueLabel: `${dayMon(T(-14))} to ${dayMon(T(-7))}` }),
            ],
        },
        {
            id: "E",
            title: "One week out",
            items: [
                item("e-discord", "Discord `#current-challenge` channel and the starting message", T(-7), { tab: "discord" }),
                post("e-post-week-out", "Week Out", T(-7)),
                item("e-asks", "Follow up on the guest's open asks", T(-7)),
            ],
        },
        { id: "F", title: "Two days out", items: [post("f-post-two-days", "Two Days", T(-2))] },
        {
            id: "G",
            title: "Wednesday before",
            items: [
                item("g-badges", "Participant badges", T(-1)),
                item("g-g2g", "On the G2G post, hide the participant answers and unhide the eight", T(-1), { tab: "g2g" }),
                item("g-email-list", "Participant email list to the captain (BCC the participants; Eowyn, Aleš, Azure, Greg, and Celia in To)", T(-1)),
                item("g-threads", "Discord threads (Team Assistance Needed, Profiles Needed, and Category Needed), with each thread's link pasted into the starting message", T(-1), { tab: "discord" }),
            ],
        },
        {
            id: "H",
            title: "Challenge week",
            items: [
                item("h-outline", `Run the kick-off outline script (${w.year}, challenge ${w.n}) and confirm what it found`, T(0)),
                item("h-kickoff", `${weekdayName(T(0)).slice(0, 3)} ${dayMon(T(0))}: Kick-off post at 6am, Zoom at ${s.kickoff.etLabel} (the guest attends)`, T(0)),
                item("h-chat", `${weekdayName(T(2)).slice(0, 3)} ${dayMon(T(2))}: Chat post at 6am, Zoom at ${s.chat.etLabel}`, T(2)),
                item("h-brick", "Midweek (with the Halfway post): Celia adds the brick wall bounties", T(3), { dueLabel: `${weekdayName(T(3)).slice(0, 3)} ${dayMon(T(3))}` }),
                post("h-post-halfway", "Halfway (no stats)", T(3), `${weekdayName(T(3)).slice(0, 3)} ${dayMon(T(3))}`),
                post("h-post-winding", "Winding Down", T(5), `${weekdayName(T(5)).slice(0, 3)} ${dayMon(T(5))}`),
                item("h-extract-1", "Run ChatExtract (the Discord bot; the command is on the Discord tab) on the `#current-challenge` channel before the wrap-up", T(7), { dueLabel: `before the Wrap-up (${dayMon(T(7))})`, tab: "discord" }),
                item("h-wrap", `${weekdayName(T(7)).slice(0, 3)} ${dayMon(T(7))}: Wrap-up post at 6am, Zoom at ${s.wrap.etLabel}`, T(7)),
                item("h-recordings", "Upload each Zoom recording (public with the guest tagged if the guest was there, otherwise unlisted)", null, { dueLabel: "after each Zoom" }),
            ],
        },
        {
            id: "I",
            title: "Before the reveal",
            items: [
                item("i-cc7-end", "PDF of the ending CC7 view, and the actual ending CC7 count", c.revealDate),
                item("i-scoreboard", "Scoreboard and bounty points", c.revealDate),
                item("i-locations", "Ending location list", c.revealDate),
                item("i-extract-2", "Run ChatExtract on the `#current-challenge` channel again, before the reveal (same command)", c.revealDate, { tab: "discord" }),
                item("i-mvp-ask", "Pick the MVP with Claude. Give it the Space page markup, the Scoreboard, the Distances tab of the Scoreboard, the chat extract, and the G2G post answers and comments", c.revealDate),
                item("i-winners", `MVP (the ${w.year} list starts fresh), Winners, and Bounty Hunters, with badges awarded`, c.revealDate),
                item("i-outline", "Reveal outline (sensitive finds go privately to Greg)", c.revealDate),
                item("i-highlights-g2g", "Draft the G2G Highlights post", c.revealDate),
                item("i-reveal-day", `Reveal day (${dayMon(c.revealDate)}): Reveal post at 6am, and you support in the YouTube chat`, c.revealDate),
            ],
        },
        {
            id: "J",
            title: "After the reveal",
            items: [
                item("j-drive", "Reveal images in Google Drive, shared with the guest (put the link in the form)", c.revealDate, { dueLabel: "after the reveal" }),
                item("j-follow-up", "Resources email to the guest after the reveal (Cc Greg, Celia, and Eowyn)", c.revealDate, { dueLabel: "after the reveal", tab: "emails" }),
                item("j-highlights", `${weekdayName(fridayAfter(c.revealDate)).slice(0, 3)} ${dayMon(fridayAfter(c.revealDate))}: Highlights social post and G2G Highlights post`, fridayAfter(c.revealDate)),
                item("j-discord", `Rename the Discord channel to \`#ch-${w.n}-${(c.guest.name || "guest-name").toLowerCase().replace(/[^a-z0-9]+/g, "-")}\` and move it to WTC Archive`, c.revealDate, { dueLabel: "after the reveal" }),
                item("j-categories", "Remove the maintenance categories from profiles", c.revealDate, { dueLabel: "after the reveal" }),
                item("j-reveal-link", "Reveal link added to the Help page and the space page", c.revealDate, { dueLabel: "after the reveal" }),
                item("j-tracker", "Update the Tracker and the project overview", c.revealDate, { dueLabel: "after the reveal" }),
            ],
        },
    ];
    return sections.filter((sec) => sec.applies !== false);
}

export function keyDates(c, d) {
    const s = d.sessions;
    const line = (label, iso, extra = "") => ({ label, iso, text: `${weekdayName(iso).slice(0, 3)} ${dayMon(iso)}${extra}` });
    const T = (n) => addDays(c.start, n);
    return [
        line("G2G registration post (Monday)", T(-31)),
        line("Outreach emails", T(-14), ` to ${dayMon(T(-7))}`),
        line("Week Out post", T(-7)),
        line("Two Days post", T(-2)),
        line("Wednesday before", T(-1)),
        line("Kick-off", T(0), `, ${s.kickoff.etLabel}`),
        line("Weekend chat", T(2), `, ${s.chat.etLabel}`),
        line("Halfway post", T(3)),
        line("Winding Down post", T(5)),
        line("Wrap-up", T(7), `, ${s.wrap.etLabel}`),
        line("Reveal", c.revealDate, `, ${s.reveal.etLabel}`),
        line("Highlights", fridayAfter(c.revealDate)),
    ];
}

/** Rows for Google Sheets: paste into a tab the Morning Brief reads. */
export function checklistTsv(c, d, checked) {
    const key = `${c.year}-${d.number}`;
    const rows = [["challenge", "phase", "id", "item", "due", "status"]];
    for (const sec of buildChecklist(c, d)) {
        for (const it of sec.items) {
            rows.push([key, `${sec.id}. ${sec.title}`, it.id, it.text.replace(/\t|\n/g, " "), it.due || "", checked[it.id] ? "done" : "open"]);
        }
    }
    return rows.map((r) => r.join("\t")).join("\n");
}
