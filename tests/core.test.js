import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { challenge12, root } from "./helpers.js";
import { derive, emptyChallenge } from "../js/derive.js";
import {
    addDays, timeLabel, zonedToUtcMs, inZone, calendarStamp, icsStamp, utcLabel, guestTimeLabel, weekdayName, isValidISO, parseISO,
} from "../js/dates.js";
import { buildIcs, fold, eventDetails } from "../js/blocks/ics.js";
import { buildChecklist, keyDates, checklistTsv, fridayAfter } from "../js/checklist.js";
import { VERSION } from "../js/config.js";

// ---------------------------------------------------------------- dates

test("dates: adding days, weekdays, and validation", () => {
    assert.equal(addDays("2026-12-03", 7), "2026-12-10");
    assert.equal(addDays("2026-12-25", 10), "2027-01-04");
    assert.equal(weekdayName("2026-12-03"), "Thursday");
    assert.equal(weekdayName("2027-01-21"), "Thursday");
    assert.equal(isValidISO("2026-02-30"), false);
    assert.equal(isValidISO("2026-12-03"), true);
    assert.throws(() => parseISO("3 Dec 2026"), /Not a date/);
});

test("dates: time labels as Azure writes them", () => {
    assert.equal(timeLabel("12:00"), "Noon");
    assert.equal(timeLabel("13:00"), "1pm");
    assert.equal(timeLabel("20:00"), "8pm");
    assert.equal(timeLabel("20:30"), "8:30pm");
    assert.equal(timeLabel("00:00"), "12am");
    assert.throws(() => timeLabel("25:00"));
});

test("dates: noon ET is 17:00 UTC in winter and 16:00 UTC in summer, and the change falls on the right Sunday", () => {
    assert.equal(calendarStamp(zonedToUtcMs("2026-12-03", "12:00")), "2026-12-03 17:00:00");
    assert.equal(calendarStamp(zonedToUtcMs("2026-07-09", "12:00")), "2026-07-09 16:00:00");
    // US clocks go forward on Sunday 14 March 2027.
    assert.equal(calendarStamp(zonedToUtcMs("2027-03-11", "12:00")), "2027-03-11 17:00:00");
    assert.equal(calendarStamp(zonedToUtcMs("2027-03-18", "12:00")), "2027-03-18 16:00:00");
    // and back on Sunday 7 November 2027.
    assert.equal(calendarStamp(zonedToUtcMs("2027-11-04", "12:00")), "2027-11-04 16:00:00");
    assert.equal(calendarStamp(zonedToUtcMs("2027-11-11", "12:00")), "2027-11-11 17:00:00");
    assert.equal(utcLabel(zonedToUtcMs("2026-12-03", "12:00")), "5pm UTC");
    assert.equal(utcLabel(zonedToUtcMs("2026-07-09", "12:00")), "4pm UTC");
});

test("dates: guest local times, including the weeks when the US and Europe change clocks on different days", () => {
    const at = (iso, tz, city) => guestTimeLabel(zonedToUtcMs(iso, "12:00"), tz, city, iso);
    assert.equal(at("2026-12-03", "Europe/Berlin", "Hamburg"), "6pm Hamburg");
    assert.equal(at("2027-03-18", "Europe/Berlin", "Hamburg"), "5pm Hamburg");
    assert.equal(at("2026-12-03", "Europe/London", "London"), "5pm London");
    assert.equal(at("2026-12-03", "Australia/Sydney", "Sydney"), "4am Sydney (Fri)");
    assert.deepEqual(inZone(zonedToUtcMs("2026-12-03", "12:00"), "UTC"), { iso: "2026-12-03", time: "17:00" });
});

// ---------------------------------------------------------------- .ics

const unfold = (text) => text.replace(/\r\n /g, "");
const parseIcs = (text) => {
    const events = [];
    let current = null;
    for (const line of unfold(text).split("\r\n").filter(Boolean)) {
        if (line === "BEGIN:VEVENT") current = {};
        else if (line === "END:VEVENT") events.push(current), (current = null);
        else if (current) {
            const i = line.indexOf(":");
            current[line.slice(0, i)] = line
                .slice(i + 1)
                .replace(/\\n/g, "\n")
                .replace(/\\([,;\\])/g, "$1");
        }
    }
    return events;
};

test(".ics: the four events match the events already on the WikiTree Events calendar (Challenge 12)", () => {
    const c = challenge12();
    const d = derive(c);
    const events = parseIcs(buildIcs(c, d, new Date("2026-11-29T21:00:00Z")).text);
    // Values read from the live WikiTree Events calendar on 4 December 2026: title, start (UTC), minutes, location, description.
    const live = [
        ["WikiTree Challenge Kick-off", "20261203T170000Z", "20261203T173000Z", "https://wikitree.zoom.us/j/83430757286"],
        ["WikiTree Challenge Weekend Chat", "20261205T170000Z", "20261205T173000Z", "https://wikitree.zoom.us/j/83430757286"],
        ["WikiTree Challenge Wrap-Up", "20261210T170000Z", "20261210T173000Z", "https://wikitree.zoom.us/j/83430757286"],
        ["WikiTree Challenge Reveal", "20261217T180000Z", "20261217T190000Z", "https://www.youtube.com/watch?v=D2I1nFGgnxE&list=PLEqK4ICkQWXT4Ko23lB2MKMx7AqZVU-d0"],
    ];
    assert.equal(events.length, 4);
    events.forEach((e, i) => {
        assert.equal(e.SUMMARY, live[i][0]);
        assert.equal(e.DTSTART, live[i][1]);
        assert.equal(e.DTEND, live[i][2]);
        assert.equal(e.LOCATION, live[i][3]);
        // The live descriptions are the G2G link. The three Zoom sessions also get the Zoom link on a second line, because
        // Google Calendar empties the Location field when it holds only a Zoom link.
        assert.equal(e.DESCRIPTION, i < 3 ? `https://www.wikitree.com/g2g/2103482\nWikiTree Zoom: ${live[i][3]}` : "https://www.wikitree.com/g2g/2103482");
    });
    assert.deepEqual(events.map((e) => e.UID), ["wtc-2026-12-kickoff@challenge-kit", "wtc-2026-12-chat@challenge-kit", "wtc-2026-12-wrap@challenge-kit", "wtc-2026-12-reveal@challenge-kit"]);
});

test(".ics: file structure follows the calendar format", () => {
    const c = challenge12();
    const text = buildIcs(c, derive(c), new Date("2026-11-29T21:00:00Z")).text;
    assert.ok(text.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
    assert.ok(text.endsWith("END:VCALENDAR\r\n"));
    assert.ok(!/[^\r]\n/.test(text), "every line ends with CRLF");
    for (const line of text.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75, `line too long: ${line}`);
    assert.equal((text.match(/BEGIN:VEVENT/g) || []).length, 4);
    assert.equal((text.match(/END:VEVENT/g) || []).length, 4);
    assert.match(text, /DTSTAMP:20261129T210000Z/);
    // The same input gives the same file, so importing twice cannot make different events.
    assert.equal(buildIcs(c, derive(c), new Date("2026-11-29T21:00:00Z")).text, text);
});

test(".ics: folding never splits a character and unfolds back to the original", () => {
    const long = "DESCRIPTION:" + "Biały Kamień — Lipinki, ".repeat(12);
    const folded = fold(long);
    for (const line of folded.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75);
    assert.equal(folded.replace(/\r\n /g, ""), long);
});

test(".ics: commas, semicolons, and new lines in text are escaped", () => {
    const c = { ...challenge12(), g2gId: "1" };
    const d = derive(c);
    d.g2gUrl = "a,b;c\\d\nnext";
    const raw = unfold(buildIcs(c, d).text);
    assert.match(raw, /DESCRIPTION:a\\,b\\;c\\\\d\\nnext/);
});

test(".ics: a summer challenge moves to 16:00 UTC", () => {
    const c = { ...challenge12(), start: "2026-07-09", revealDate: "2026-07-23" };
    const events = parseIcs(buildIcs(c, derive(c)).text);
    assert.equal(events[0].DTSTART, "20260709T160000Z");
    assert.equal(events[3].DTSTART, "20260723T170000Z");
});

test(".ics: the event list has one entry per session and uses the form's Zoom ID", () => {
    const c = challenge12();
    c.standing.zoomId = "999";
    assert.ok(eventDetails(c, derive(c)).slice(0, 3).every((e) => e.location === "https://wikitree.zoom.us/j/999" && e.description.endsWith("\nWikiTree Zoom: https://wikitree.zoom.us/j/999")));
});

// ---------------------------------------------------------------- checklist (dates from Azure's January list)

function mark() {
    const c = emptyChallenge();
    Object.assign(c, { year: "2027", number: "1", start: "2027-01-21", revealDate: "2027-02-04", firstOfYear: true });
    c.guest.id = "Burdack-1";
    c.guest.name = "Mark Burdack";
    return c;
}

test("checklist: key dates match Azure's list for the first challenge of 2027", () => {
    const c = mark();
    const d = derive(c);
    const dates = Object.fromEntries(keyDates(c, d).map((k) => [k.label, k.text]));
    assert.equal(dates["G2G registration post (Monday)"], "Mon 21 Dec");
    assert.equal(dates["Outreach emails"], "Thu 7 Jan to 14 Jan");
    assert.equal(dates["Week Out post"], "Thu 14 Jan");
    assert.equal(dates["Two Days post"], "Tue 19 Jan");
    assert.equal(dates["Wednesday before"], "Wed 20 Jan");
    assert.equal(dates["Kick-off"], "Thu 21 Jan, Noon ET");
    assert.equal(dates["Weekend chat"], "Sat 23 Jan, Noon ET");
    assert.equal(dates["Halfway post"], "Sun 24 Jan");
    assert.equal(dates["Winding Down post"], "Tue 26 Jan");
    assert.equal(dates["Wrap-up"], "Thu 28 Jan, Noon ET");
    assert.equal(dates["Reveal"], "Thu 4 Feb, 1pm ET");
    assert.equal(dates["Highlights, then close both G2G posts"], "Fri 5 Feb");
    assert.equal(dates["G2G collaboration post (kick-off morning)"], "Thu 21 Jan");
    assert.equal(d.scoreUrl, "https://plus.wikitree.com/Challenges/WikiTreeChallenge/20270121/User.htm");
    assert.equal(d.captainBadgeUrl, "https://www.wikitree.com/index.php?title=Special:Badges&b=challenge_captain_27");
});

test("checklist: Highlights fall on the Friday after either reveal option", () => {
    assert.equal(fridayAfter("2027-02-03"), "2027-02-05"); // Wednesday reveal
    assert.equal(fridayAfter("2027-02-04"), "2027-02-05"); // Thursday reveal
});

test("checklist: items carry the dates from Azure's list, and undated items stay undated", () => {
    const c = mark();
    const items = Object.fromEntries(buildChecklist(c, derive(c)).flatMap((s) => s.items).map((i) => [i.id, i]));
    assert.equal(items["c-post-open"].due, "2026-12-21");
    assert.equal(items["e-post-week-out"].due, "2027-01-14");
    assert.equal(items["f-post-two-days"].due, "2027-01-19");
    assert.equal(items["g-badges"].due, "2027-01-20");
    assert.equal(items["h-wrap"].due, "2027-01-28");
    assert.equal(items["i-reveal-day"].due, "2027-02-04");
    assert.equal(items["j-highlights"].due, "2027-02-05");
    // Halfway is the Sunday, Winding Down the Tuesday.
    assert.equal(items["h-post-halfway"].due, "2027-01-24");
    assert.equal(items["h-post-winding"].due, "2027-01-26");
    // The steps after each Zoom fall on that Zoom's day.
    assert.equal(items["h-kickoff-transcript"].due, "2027-01-21");
    assert.equal(items["h-chat-upload"].due, "2027-01-23");
    assert.equal(items["h-wrap-links"].due, "2027-01-28");
    assert.equal(items["j-follow-up"].tab, "emails");
    assert.ok(items["j-drive"], "Drive link step for the reveal images");
});

test("checklist: the new items are there (chat extract twice, and the MVP step with what to give Claude)", () => {
    const c = mark();
    const items = Object.fromEntries(buildChecklist(c, derive(c)).flatMap((s) => s.items).map((i) => [i.id, i]));
    assert.match(items["h-extract-1"].text, /ChatExtract.*before the wrap-up/);
    assert.match(items["i-extract-2"].text, /ChatExtract.*again, before the reveal/);
    assert.match(items["h-mvp-ask"].text, /^Pick the MVP with Claude\. Give it the challenge pack folder \(~\/Claude Tasks\/challenge-packs\/2027-1-.*\): the Scoreboard pages.*G2G collaboration post answers and comments, the Space page with its changes, the chat extract, and the Kick-off and Weekend Chat Zoom transcripts$/);
    assert.match(items["j-highlights-ask"].text, /^Draft the Highlights post with Claude\. Give it the same set again.*Kick-off, Weekend Chat, and Wrap-up Zoom transcripts$/);
    assert.equal(items["h-pack-1"].due, "2027-01-28", "fill the pack before the Wrap-up");
    assert.match(items["h-pack-1"].text, /Fill the challenge pack for the MVP.*Challenge capture.*Kick-off and Weekend Chat transcripts/);
    assert.match(items["j-pack-2"].text, /Fill the challenge pack again for the Highlights post/);
    assert.equal(items["g-pack-folder"].due, "2027-01-20");
    assert.equal(items["j-highlights-ask"].due, "2027-02-05", "the Friday after the reveal");
    assert.equal(items["i-mvp-ask"], undefined, "the MVP step moved from I to H");
    assert.equal(items["i-highlights-ask"], undefined, "the Highlights draft is after the reveal");
    assert.equal(items["h-extract-1"].due, "2027-01-28");
});

test("checklist: names and numbers come from the form", () => {
    const c = mark();
    const items = Object.fromEntries(buildChecklist(c, derive(c)).flatMap((s) => s.items).map((i) => [i.id, i]));
    assert.match(items["d-previous"].text, /Mass Mail sheet/);
    assert.match(items["j-discord"].text, /#ch-1-mark-burdack/);
    assert.match(items["c-help-row"].text, /Burdack-1\.png/);
    assert.match(items["c-graphics"].text, /"make the challenge graphics for Mark Burdack"/);
    assert.match(items["b-id"].text, /^Mark's WikiTree ID/);
    assert.match(items["a-badge-category"].text, /challenge_captain_27.*WikiTree Challenge 2027 Work Pages/);
});

test("checklist: the yearly section shows only when it is the first challenge of the year", () => {
    const c = mark();
    assert.equal(buildChecklist(c, derive(c))[0].key, "A");
    c.firstOfYear = false;
    // Without the yearly section the list still starts at A: the letters are handed out in order, with no gap.
    const sections = buildChecklist(c, derive(c));
    assert.equal(sections[0].key, "B");
    assert.deepEqual(sections.map((s) => s.id), ["A", "B", "C", "D", "E", "F", "G", "H", "I"]);
    assert.equal(sections[0].title, "Guest booking");
});

test("checklist: item ids are unique and stable", () => {
    const c = mark();
    const ids = buildChecklist(c, derive(c)).flatMap((s) => s.items.map((i) => i.id));
    assert.equal(new Set(ids).size, ids.length);
    const again = buildChecklist({ ...c, start: "2027-02-18", revealDate: "2027-03-04" }, derive({ ...c, start: "2027-02-18", revealDate: "2027-03-04" })).flatMap((s) => s.items.map((i) => i.id));
    assert.deepEqual(again, ids);
});

test("checklist: sheet rows have a header, one row per item, and the status from the checked boxes", () => {
    const c = mark();
    const d = derive(c);
    const rows = checklistTsv(c, d, { "g-badges": 1 }).split("\n").map((r) => r.split("\t"));
    assert.deepEqual(rows[0], ["challenge", "phase", "id", "item", "due", "status"]);
    assert.ok(rows.every((r) => r.length === 6));
    const badges = rows.find((r) => r[2] === "g-badges");
    assert.deepEqual([badges[0], badges[1], badges[4], badges[5]], ["2027-1", "G. Wednesday before", "2027-01-20", "done"]);
    assert.equal(rows.find((r) => r[2] === "h-post-halfway")[4], "2027-01-24");
    assert.equal(rows.find((r) => r[2] === "h-post-halfway")[5], "open");
});

// ---------------------------------------------------------------- checklist changes of 7 December 2026

const allItems = (c) => buildChecklist(c, derive(c)).flatMap((s) => s.items.map((i) => ({ ...i, section: s.key })));

test("checklist: wording fixes (great-grandparents, no Celia brick-wall step, Bounty spelling, social media posts, graphics names)", () => {
    const c = mark();
    const items = allItems(c);
    const text = items.map((i) => i.text).join("\n");
    assert.ok(!/2nd/i.test(text), "no 2nd great-grandparents");
    assert.ok(!/Celia adds|left for Celia|brick wall bounties$/im.test(text));
    assert.ok(!text.includes("Opportunties"));
    assert.ok(!items.some((i) => i.id === "h-brick"));
    assert.ok(!/(^|: )Post: /m.test(text), "every post says social media post");
    const byId = Object.fromEntries(items.map((i) => [i.id, i]));
    assert.match(byId["c-post-open"].text, /^Social media post: Registration Open Short\. In the Scheduler/);
    assert.equal(byId["c-post-open"].tab, "social");
    assert.equal(byId["e-post-week-out"].text, "Social media post: Week Out");
    assert.match(byId["b-tree"].text, /out to the great-grandparents before/);
    assert.match(byId["c-graphics"].text, /^Make the challenge graphics with Claude: say "make the challenge graphics for Mark Burdack"/);
    assert.equal(byId["c-graphics"].tab, "pack");
    assert.equal(byId["c-graphics-1"], undefined);
    assert.equal(byId["c-space-bounty"].text, "Bounty Connections prefilled with the eight");
});

test("checklist: section C is split into sub-sections, each kept together", () => {
    const c = mark();
    const cItems = buildChecklist(c, derive(c)).find((s) => s.key === "C").items;
    assert.ok(cItems.every((i) => i.group), "every C item has a sub-section");
    const order = cItems.map((i) => i.group).filter((g, i, a) => g !== a[i - 1]);
    assert.equal(new Set(order).size, order.length, "no sub-section is split in two");
    assert.deepEqual(order, ["G2G post", "CC7", "Space page", "Calendars and the Help page", "Great-grandparents", "Graphics and headshot", "Reveal broadcast", "Guest and captain", "Social media"]);
    assert.equal(cItems.at(-1).id, "c-post-open");
});

test("checklist: each Zoom has its four follow-up steps, and the MVP step is in H", () => {
    const c = mark();
    const items = allItems(c);
    for (const [key, label] of [["kickoff", "Kick-off"], ["chat", "Weekend Chat"], ["wrap", "Wrap-up"]]) {
        const steps = items.filter((i) => i.id.startsWith(`h-${key}-`));
        assert.deepEqual(steps.map((i) => i.id), [`h-${key}-transcript`, `h-${key}-edit`, `h-${key}-upload`, `h-${key}-links`]);
        assert.ok(steps.every((i) => i.section === "H" && i.group === label));
        assert.match(steps[0].text, new RegExp(`^${label} transcript into the Zoom archive for challenge week 1$`));
        assert.match(steps[3].text, new RegExp(`^Put the ${label} replay's video ID in the form and paste the updated Event Schedule and Links section on the Space page`));
        assert.equal(steps[3].tab, "space");
    }
    // The MVP is picked and badged before the Wrap-up, where it is announced; the Highlights draft comes after the reveal.
    const order = items.map((i) => i.id);
    assert.ok(order.indexOf("h-extract-1") < order.indexOf("h-mvp-ask"));
    assert.ok(order.indexOf("h-mvp-ask") < order.indexOf("h-mvp-badge"));
    assert.ok(order.indexOf("h-mvp-badge") < order.indexOf("h-wrap"));
    assert.equal(items.find((i) => i.id === "h-mvp-badge").section, "H");
    assert.ok(order.indexOf("j-highlights-ask") === order.indexOf("j-highlights") - 1);
});

test("checklist: badge timing (sign-ups first thing on Wrap-up day, winners and bounty hunters after the Wrap-up) and the ended notice", () => {
    const c = mark();
    const items = allItems(c);
    const order = items.map((i) => i.id);
    const byId = Object.fromEntries(items.map((i) => [i.id, i]));
    // The last late sign-ups check is before the Wrap-up, ahead of the MVP, and the old one after the Highlights post is gone.
    assert.equal(byId["j-late-signups"], undefined);
    assert.ok(order.indexOf("h-daily-signups") < order.indexOf("h-last-signups"));
    assert.ok(order.indexOf("h-last-signups") < order.indexOf("h-extract-1"));
    assert.ok(order.indexOf("h-last-signups") < order.indexOf("h-wrap"));
    assert.equal(byId["h-last-signups"].due, c.start.replace("-21", "-28"));
    assert.match(byId["h-last-signups"].text, /first thing on Thu 28 Jan, before the Wrap-up.*then press Import users.*stops counting new participants/);
    assert.equal(byId["h-last-signups"].href, "https://plus.wikitree.com/team.htm");
    // Winners and bounty hunters come after the Wrap-up and after the last bounty points.
    assert.equal(byId["i-winners-badge"].section, "I");
    assert.ok(order.indexOf("h-wrap") < order.indexOf("i-scoreboard"));
    assert.ok(order.indexOf("i-scoreboard") < order.indexOf("i-winners-badge"));
    assert.ok(order.indexOf("i-scoreboard") < order.indexOf("i-bounty-badge"));
    assert.match(byId["i-scoreboard"].text, /bounty points still count after the challenge ends/);
    // After the Wrap-up: the Help page and the G2G posts say the challenge has ended.
    assert.ok(order.indexOf("h-wrap") < order.indexOf("i-ended"));
    assert.match(byId["i-ended"].text, /Help:WikiTree_Challenge.*G2G collaboration post.*has ended/);
    assert.equal(byId["i-ended"].href, "https://www.wikitree.com/wiki/Help:WikiTree_Challenge");
    assert.match(byId["j-highlights-graphics"].text, /final numbers/);
});

test("checklist: badges name the badge ID and where the list comes from, and link to the Edit Badges page", () => {
    const c = mark();
    const byId = Object.fromEntries(allItems(c).map((i) => [i.id, i]));
    assert.match(byId["c-captain-badge"].text, /^Badge team captain \(`challenge_captain_27`\)/);
    assert.match(byId["g-badges"].text, /^Badge participants \(`challenge_27`\): the IDs in column A of the 2027 Participants tab of the Challenge Tracker, rows with an X in the column headed 1 \(columns G to R are headed 12 down to 1; "Get the list" on the Badges tab does this\)$/);
    assert.match(byId["g-email-list"].text, /column F of the 2027 Participants tab of the Challenge Tracker, rows with an X in the column headed 1 \(BCC/);
    assert.doesNotMatch(byId["g-badges"].text + byId["g-email-list"].text, /challenge column matches/);
    assert.match(byId["h-mvp-badge"].text, /`challenge_mvp_27`/);
    assert.match(byId["i-winners-badge"].text, /`challenge_winner_27`\): the top five scorers on the Scoreboard/);
    assert.match(byId["i-bounty-badge"].text, /`challenge_bounty_27`\): every researcher ID in the Connection, Brick Wall, and Discovery sections of bounty sheet tab 2027-1/);
    for (const id of ["c-captain-badge", "g-badges", "h-mvp-badge", "i-winners-badge", "i-bounty-badge"]) {
        assert.equal(byId[id].href, "https://www.wikitree.com/wiki/Special:EditBadges");
        assert.equal(byId[id].tab, "badges");
    }
    assert.equal(byId["i-winners"], undefined);
});

test("checklist: reveal outline page, and the Help page reveal link changes after the reveal", () => {
    const c = mark();
    const byId = Object.fromEntries(allItems(c).map((i) => [i.id, i]));
    assert.equal(byId["i-outline"].href, "https://www.wikitree.com/wiki/Space:WikiTree_Challenge_Reveal");
    assert.match(byId["i-outline"].text, /wiki markup for `Space:WikiTree_Challenge_Reveal`/);
    assert.equal(byId["j-reveal-link"], undefined, "adding the reveal link is part of setup");
    assert.match(byId["c-help-row"].text, /the reveal YouTube link shows the date and time, "4 Feb 1pm ET Reveal"/);
    assert.equal(byId["j-help-reveal"].text, 'On `Help:WikiTree_Challenge`, change the reveal YouTube link text from the date and time ("4 Feb 1pm ET Reveal") to "Challenge #1"');
});

// ---------------------------------------------------------------- housekeeping

test("the version in config.js matches package.json and the changelog", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    assert.equal(VERSION, pkg.version);
    const log = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
    assert.ok(log.includes(`## ${VERSION}`), "CHANGELOG.md has an entry for this version");
});

test("no em dash in anything the kit writes (the one in the Space page's Free Space line is Azure's own page text)", () => {
    const files = ["js/blocks/emails.js", "js/blocks/g2g.js", "js/blocks/hold.js", "js/blocks/calendar.js", "js/blocks/ics.js", "js/blocks/zoom-videos.js", "js/checklist.js", "js/derive.js"];
    for (const f of files) {
        const text = fs.readFileSync(path.join(root, f), "utf8");
        assert.ok(!text.includes("—"), `${f} has an em dash`);
    }
    const space = fs.readFileSync(path.join(root, "js/blocks/space.js"), "utf8");
    assert.equal((space.match(/—/g) || []).length, 1);
});
