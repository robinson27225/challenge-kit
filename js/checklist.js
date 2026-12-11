// The setup checklist: Azure's working checklist from the Mark Burdack challenge, turned into a template.
// Every date is counted from kick-off (T, always a Thursday), or from the reveal. Items that have no
// date in her list have none here either (due is null): the kit does not guess dates.
import { addDays, dayMon, weekdayIndex, weekdayName } from "./dates.js";
import { EDIT_BADGES_URL } from "./blocks/badges.js";
import { packFolder } from "./blocks/pack.js";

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
        tab: d.bountyTab,
        start: dayMon(c.start),
    };
}

/** Builds the sections. Each item: { id, text, due (YYYY-MM-DD or null), dueLabel, tab, href, group }.
 *  `group` is a sub-heading inside a section (for example "Space page" in C); items of one group sit together. */
export function buildChecklist(c, d) {
    const w = words(c, d);
    const T = (n) => addDays(c.start, n);
    const R = (n) => addDays(c.revealDate, n);
    const s = d.sessions;
    const item = (id, text, due, extra = {}) => ({ id, text, due, ...extra });
    const post = (id, label, due, dueLabel, extra = {}) => item(id, `Social media post: ${label}`, due, { dueLabel, ...extra });
    const inGroup = (group, items) => items.map((it) => ({ ...it, group }));
    const badge = { tab: "badges", href: EDIT_BADGES_URL, hrefText: "(Edit Badges page)" };
    const day = (iso) => `${weekdayName(iso).slice(0, 3)} ${dayMon(iso)}`;
    // The steps after each Zoom: transcript, recording, upload, and the replay link on the Space page (the only place it goes).
    const afterZoom = (key, label, iso) =>
        inGroup(label, [
            item(`h-${key}-transcript`, `${label} transcript into the Zoom archive for challenge week ${w.n}`, iso, { dueLabel: `after the ${label}` }),
            item(`h-${key}-edit`, `Download and edit the ${label} recording`, iso, { dueLabel: `after the ${label}` }),
            item(`h-${key}-upload`, `Upload the ${label} video to YouTube (public with the guest tagged if the guest was there, otherwise unlisted). Its title, description, and tags are on the Zoom videos tab`, iso, { dueLabel: `after the ${label}`, tab: "zooms" }),
            item(`h-${key}-links`, `Put the ${label} replay's video ID in the form and paste the updated Event Schedule and Links section on the Space page (the G2G post and Discord point there)`, iso, { dueLabel: `after the ${label}`, tab: "space" }),
        ]);
    // WikiTree+ Team page (team login): "Import users" adds late sign-ups to the Scoreboard, "Update results" pulls in the bounty sheet.
    const team = { href: "https://plus.wikitree.com/team.htm", hrefText: "(WikiTree+ Team page)" };
    const folder = packFolder(c, d);
    const pack = { tab: "pack" };
    const handout = (zooms) => `the challenge pack folder (${folder}): the Scoreboard pages (with Distances), the G2G collaboration post answers and comments, the Space page with its changes, the chat extract, and the ${zooms} Zoom transcripts`;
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
                item("a-bounty-sheet", `The tabs for ${w.year} in the WTC Bounty sheet (${w.year}-1 to ${w.year}-12, each made from the Template tab, which has the totals in columns G and H so Discovery can grow)`, null, { dueLabel: "before registration setup" }),
                item("a-badge-category", `Captain badge link is \`challenge_captain_${w.yy}\`, and the space page category is \`WikiTree Challenge ${w.year} Work Pages\``, null, { dueLabel: "before registration setup" }),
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
                item("b-tree", `Build the tree on WikiTree out to the great-grandparents before ${w.start}`, T(-1)),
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
                ...inGroup("G2G post", [
                    item("c-g2g", "G2G registration post (post it first: the other blocks need its number). It only collects sign-ups: the eight go on the collaboration post on kick-off morning", REGISTRATION, { tab: "g2g" }),
                ]),
                ...inGroup("CC7", [
                    item("c-cc7-csv", "Get the CC7 CSV file from the CC7 Views app (the CSV button). It gives the starting CC7 count, the locations, and where the connections reach", REGISTRATION, { href: d.cc7Url, hrefText: "(open CC7 Views)" }),
                    item("c-cc7-pdf", "PDF of the starting CC7 circles view uploaded to Drive", REGISTRATION),
                    item("c-cc7-count", "Record the starting CC7 count in the Tracker (recount if the great-grandparent additions change it)", REGISTRATION),
                ]),
                ...inGroup("Space page", [
                    item("c-space", "Space page created from the markup", REGISTRATION, { tab: "space" }),
                    item("c-space-images", "Guest photo as the primary image, `WikiTree_Media-4.jpg` as the background", REGISTRATION),
                    item("c-space-people", `${c.standing.wtcAccount} as profile manager; Greg, Celia, and the captain on the trusted list`, REGISTRATION),
                    item("c-space-locations", "Locations prefilled from the CC7 export", REGISTRATION),
                    item("c-space-bounty", "Bounty Connections prefilled with the eight", REGISTRATION),
                    item("c-space-discord", "Discord channel link filled in, times in ET", REGISTRATION),
                ]),
                ...inGroup("Calendars and the Help page", [
                    item("c-calendar-section", `Challenge section on the Calendar page for ${w.year}`, REGISTRATION, { tab: "calendar" }),
                    item("c-help-row", `Calendar row on \`Help:WikiTree_Challenge\` (shading alternates from the row above; headshot named \`${w.id || "[guest ID]"}.png\`; the reveal YouTube link shows the date and time, "${dayMon(c.revealDate)} ${s.reveal.etLabel} Reveal")`, REGISTRATION),
                    item("c-google-calendar", "Zooms and reveal on the WikiTree Events Google Calendar (import the file from the Calendar file tab)", REGISTRATION, { tab: "ics" }),
                ]),
                ...inGroup("Great-grandparents", [
                    item("c-hold", "Hold template and research note on the eight great-grandparents", REGISTRATION, { tab: "hold" }),
                    item("c-bounty-tab", `Bounty sheet tab ${w.tab}: the great-grandparent IDs in the Connection column of Connection Bounties (copy them from the Great-grandparents tab; Profile fills itself, and the researcher ID stays empty until a win)`, REGISTRATION, { tab: "ancestors", ...(c.standing.bountySheetUrl ? { href: c.standing.bountySheetUrl, hrefText: "(open the sheet)" } : {}) }),
                ]),
                ...inGroup("Graphics and headshot", [
                    item("c-graphics", `Make the challenge graphics with Claude: say "make the challenge graphics for ${w.name}" (the pack folder needs this challenge's saved kit file and one photo with "headshot" in its name). It makes every image, the registration Short, and a notes file with alt text and posting days. Check the dates and times on each one, and the guest's own time zone`, REGISTRATION, pack),
                    item("c-headshot-up", "Headshot uploaded to the guest's profile and set as the primary photo", REGISTRATION),
                ]),
                ...inGroup("Reveal broadcast", [item("c-streamyard", "StreamYard/YouTube reveal broadcast, and note the green room link", REGISTRATION)]),
                ...inGroup("Guest and captain", [
                    item("c-guest-email", "Links & Details email to the guest", REGISTRATION, { tab: "emails" }),
                    item("c-captain-badge", `Badge team captain (\`challenge_captain_${w.yy}\`), plus the Team Captain Instructions page if this is a new captain`, REGISTRATION, badge),
                ]),
                ...inGroup("Social media", [post("c-post-open", "Registration Open Short. In the Scheduler (Queue, then Import a challenge), import the file from the Social posts tab: it schedules every post that already has its G2G number. Publish the Short on YouTube, then replace the stand-in YouTube ID in the queued posts (Queue, then Replace text in queued posts)", REGISTRATION, undefined, { tab: "social" })]),
            ],
        },
        {
            id: "D",
            title: "Outreach",
            note: "7 to 14 days before kick-off.",
            items: [
                item("d-previous", "Previous participants email: copy it from the Emails tab into the Message file of the Mass Mail sheet's script, then run the preview, the test, and the send", T(-14), { dueLabel: `${dayMon(T(-14))} to ${dayMon(T(-7))}`, tab: "emails" }),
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
                item("g-signups", `Sign-ups into the Tracker: on the G2G registration post, click the "Challenge sign-ups" bookmark, check the list on the Badges tab, then add the new rows and the X's in the column headed ${w.n} of the ${w.year} Participants tab`, T(-1), { tab: "badges" }),
                item("g-badges",`Badge participants (\`challenge_${w.yy}\`): the IDs in column A of the ${w.year} Participants tab of the Challenge Tracker, rows with an X in the column headed ${w.n} (columns G to R are headed 12 down to 1; "Get the list" on the Badges tab does this)`, T(-1), badge),
                item("g-email-list", `Participant email list to the captain: column F of the ${w.year} Participants tab of the Challenge Tracker, rows with an X in the column headed ${w.n} (BCC the participants; Eowyn, Aleš, Azure, Greg, and Celia in To)`, T(-1)),
                item("g-pack-folder", `Make the challenge pack folder \`${folder}\` and save this challenge's kit file in it (Save to file at the top of the form)`, T(-1), pack),
                item("g-zoom-videos", "Read through the YouTube text for the three Zoom replays on the Zoom videos tab, so each upload is only copy and paste", T(-1), { tab: "zooms" }),
                item("g-threads", "Discord threads (Team Assistance Needed, Profiles Needed, and Category Needed), with each thread's link pasted into the starting message", T(-1), { tab: "discord" }),
            ],
        },
        {
            id: "H",
            title: "Challenge week",
            items: [
                ...inGroup("Kick-off", [
                    item("h-collab", `${day(T(0))} morning, before the Zoom: G2G collaboration post with the eight great-grandparents added as answers. Put its number in the form, then update the Collaborate and bounty lines on the Space page and the G2G link line of the Discord starting message`, T(0), { tab: "g2g" }),
                    item("h-outline", `Run the kick-off outline script (${w.year}, challenge ${w.n}) and confirm what it found`, T(0)),
                    item("h-kickoff", `${day(T(0))}: Kick-off social media post at 5:30am PT, Zoom at ${s.kickoff.etLabel} (the guest attends)`, T(0)),
                ]),
                ...inGroup("Every day, Kick-off to Wrap-up", [
                    item("h-daily-signups", `Late sign-ups: check the G2G registration post (the "Challenge sign-ups" bookmark, then the Badges tab) and the Profiles tab of the Scoreboard (anyone making profiles who has not signed up). For each newcomer: a row and an X on the ${w.year} Participants tab, the participant badge (\`challenge_${w.yy}\`; they only count once badged), then press Import users on the WikiTree+ Team page`, T(0), { dueLabel: `daily, ${dayMon(T(0))} to ${dayMon(T(7))}`, ...team }),
                    item("h-daily-bounties", `Bounties: after you give bounty points on bounty sheet tab ${w.tab}, press Update results on the WikiTree+ Team page so the Scoreboard picks them up`, T(0), { dueLabel: `daily, ${dayMon(T(0))} to ${dayMon(T(7))}`, ...team }),
                ]),
                ...afterZoom("kickoff", "Kick-off", T(0)),
                ...inGroup("Weekend Chat", [item("h-chat", `${day(T(2))}: Weekend Chat social media post at 5:30am PT, Zoom at ${s.chat.etLabel}`, T(2))]),
                ...afterZoom("chat", "Weekend Chat", T(2)),
                ...inGroup("Midweek", [
                    post("h-post-halfway", "Halfway (no stats)", T(3), day(T(3))),
                    post("h-post-winding", "Winding Down", T(5), day(T(5))),
                ]),
                ...inGroup("First thing on Wrap-up day", [
                    item("h-last-signups", `Last late sign-ups check, first thing on ${day(T(7))}, before the Wrap-up: the "Challenge sign-ups" bookmark on the G2G registration post and the Profiles tab of the Scoreboard. For each newcomer: a row and an X on the ${w.year} Participants tab, the participant badge (\`challenge_${w.yy}\`), then press Import users on the WikiTree+ Team page. Do it now: once the challenge ends the Scoreboard stops counting new participants' contributions`, T(7), { dueLabel: `first thing, ${dayMon(T(7))}`, ...team }),
                ]),
                ...inGroup("MVP (before the Wrap-up, where it is announced)", [
                    item("h-extract-1", "Run ChatExtract (the Discord bot; the command is on the Discord tab) on the `#current-challenge` channel before the wrap-up", T(7), { dueLabel: `before the Wrap-up (${dayMon(T(7))})`, tab: "discord" }),
                    item("h-pack-1", "Fill the challenge pack for the MVP: the Scoreboard pages (button on the Challenge pack tab), the \"Challenge capture\" bookmark on the G2G collaboration post and again on the Space page, the chat extract, and the Kick-off and Weekend Chat transcripts", T(7), { dueLabel: `before the Wrap-up (${dayMon(T(7))})`, ...pack }),
                    item("h-mvp-ask", `Pick the MVP with Claude. Give it ${handout("Kick-off and Weekend Chat")}`, T(7), { dueLabel: `before the Wrap-up (${dayMon(T(7))})` }),
                    item("h-mvp-badge", `Badge MVP (\`challenge_mvp_${w.yy}\`): the MVP you picked with Claude (the ${w.year} MVP list starts fresh)`, T(7), { dueLabel: `before the Wrap-up (${dayMon(T(7))})`, ...badge }),
                ]),
                ...inGroup("Wrap-up", [item("h-wrap", `${day(T(7))}: Wrap-up social media post at 5:30am PT, Zoom at ${s.wrap.etLabel} (announce the MVP)`, T(7))]),
                ...afterZoom("wrap", "Wrap-up", T(7)),
            ],
        },
        {
            id: "I",
            title: "Before the reveal",
            items: [
                item("i-scoreboard", `Scoreboard and bounty points: bounty points still count after the challenge ends. Give the last bounty points on bounty sheet tab ${w.tab}, then press Update results on the WikiTree+ Team page so the Scoreboard is final`, c.revealDate, team),
                ...inGroup("Badges (after the Wrap-up and the last bounty points)", [
                    item("i-winners-badge", `Badge winners (\`challenge_winner_${w.yy}\`): the top five scorers on the Scoreboard`, c.revealDate, badge),
                    item("i-bounty-badge", `Badge bounty hunters (\`challenge_bounty_${w.yy}\`): every researcher ID in the Connection, Brick Wall, and Discovery sections of bounty sheet tab ${w.tab}`, c.revealDate, badge),
                ]),
                ...inGroup("The challenge has ended", [
                    item("i-ended", `Say the challenge has ended, now that the Wrap-up is done: on \`Help:WikiTree_Challenge\` and on the G2G collaboration post (and the registration post), for example "This challenge has ended. Thank you to everyone who took part! The reveal is ${dayMon(c.revealDate)} at ${s.reveal.etLabel} on YouTube."`, c.revealDate, { dueLabel: "after the Wrap-up", href: "https://www.wikitree.com/wiki/Help:WikiTree_Challenge", hrefText: "(open the Help page)" }),
                ]),
                item("i-cc7-end", "PDF of the ending CC7 view, and the actual ending CC7 count", c.revealDate),
                item("i-locations", "Ending location list", c.revealDate),
                item("i-extract-2", "Run ChatExtract on the `#current-challenge` channel again, before the reveal (same command)", c.revealDate, { tab: "discord" }),
                ...inGroup("Reveal", [
                    item("i-outline", "Reveal outline: the wiki markup for `Space:WikiTree_Challenge_Reveal` (sensitive finds go privately to Greg)", c.revealDate, { href: "https://www.wikitree.com/wiki/Space:WikiTree_Challenge_Reveal", hrefText: "(open the page)" }),
                    item("i-reveal-day", `Reveal day (${dayMon(c.revealDate)}): Reveal social media post at 5:30am PT, and you support in the YouTube chat`, c.revealDate),
                ]),
            ],
        },
        {
            id: "J",
            title: "After the reveal",
            items: [
                item("j-drive", "Reveal images in Google Drive, shared with the guest (put the link in the form)", c.revealDate, { dueLabel: "after the reveal" }),
                item("j-follow-up", "Resources email to the guest after the reveal (Cc Greg, Celia, and Eowyn)", c.revealDate, { dueLabel: "after the reveal", tab: "emails" }),
                item("j-pack-2", "Fill the challenge pack again for the Highlights post: the Scoreboard pages, the \"Challenge capture\" bookmark on the G2G collaboration post and on the Space page, the final chat extract, and the Wrap-up transcript", c.revealDate, { dueLabel: "after the reveal", ...pack }),
                item("j-highlights-graphics", `Highlights images: give Claude the final numbers (new connections, new profiles, and members) and ask for the Highlights graphics for ${w.name}. The challenge pack folder keeps the numbers for any remake`, fridayAfter(c.revealDate), { dueLabel: `by ${day(fridayAfter(c.revealDate))}`, ...pack }),
                item("j-highlights-ask", `Draft the Highlights post with Claude. Give it the same set again, brought up to date: ${handout("Kick-off, Weekend Chat, and Wrap-up")}`, fridayAfter(c.revealDate), { dueLabel: `by ${day(fridayAfter(c.revealDate))}` }),
                item("j-highlights", `${day(fridayAfter(c.revealDate))}: Highlights social media post and G2G Highlights post`, fridayAfter(c.revealDate)),
                item("j-close-posts", "Close both G2G posts: the registration post and the collaboration post", fridayAfter(c.revealDate), { dueLabel: "after the Highlights post", tab: "g2g" }),
                item("j-discord", `Rename the Discord channel to \`#ch-${w.n}-${(c.guest.name || "guest-name").toLowerCase().replace(/[^a-z0-9]+/g, "-")}\` and move it to WTC Archive`, c.revealDate, { dueLabel: "after the reveal" }),
                item("j-categories", "Remove the maintenance categories from profiles", c.revealDate, { dueLabel: "after the reveal" }),
                item("j-help-reveal", `On \`Help:WikiTree_Challenge\`, change the reveal YouTube link text from the date and time ("${dayMon(c.revealDate)} ${s.reveal.etLabel} Reveal") to "Challenge #${w.n}"`, c.revealDate, { dueLabel: "after the reveal", href: "https://www.wikitree.com/wiki/Help:WikiTree_Challenge", hrefText: "(open the Help page)" }),
                item("j-tracker", "Update the Challenge Tracker with the final stats from the Scoreboard", c.revealDate, { dueLabel: "after the reveal" }),
            ],
        },
    ];
    // The letters are handed out in order to the sections that apply, so the list always starts at A. `key` is the fixed name
    // of a section (the letters the code was written with), for anything that has to find one.
    return sections
        .filter((sec) => sec.applies !== false)
        .map((sec, i) => ({ ...sec, key: sec.id, id: String.fromCharCode(65 + i) }));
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
        line("G2G collaboration post (kick-off morning)", T(0)),
        line("Kick-off", T(0), `, ${s.kickoff.etLabel}`),
        line("Weekend chat", T(2), `, ${s.chat.etLabel}`),
        line("Halfway post", T(3)),
        line("Winding Down post", T(5)),
        line("Wrap-up", T(7), `, ${s.wrap.etLabel}`),
        line("Reveal", c.revealDate, `, ${s.reveal.etLabel}`),
        line("Highlights, then close both G2G posts", fridayAfter(c.revealDate)),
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
