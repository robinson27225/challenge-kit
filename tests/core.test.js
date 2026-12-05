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
    assert.equal(dates["Highlights"], "Fri 5 Feb");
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
    // Halfway is the Sunday, Winding Down the Tuesday, and the midweek brick-wall step goes with the Halfway post.
    assert.equal(items["h-post-halfway"].due, "2027-01-24");
    assert.equal(items["h-brick"].due, "2027-01-24");
    assert.equal(items["h-post-winding"].due, "2027-01-26");
    // Her list gives no date for this one, so the kit does not invent one.
    assert.equal(items["h-recordings"].due, null);
    assert.equal(items["j-follow-up"].tab, "emails");
    assert.ok(items["j-drive"], "Drive link step for the reveal images");
});

test("checklist: the new items are there (chat extract twice, and the MVP step with what to give Claude)", () => {
    const c = mark();
    const items = Object.fromEntries(buildChecklist(c, derive(c)).flatMap((s) => s.items).map((i) => [i.id, i]));
    assert.match(items["h-extract-1"].text, /ChatExtract.*before the wrap-up/);
    assert.match(items["i-extract-2"].text, /ChatExtract.*again, before the reveal/);
    assert.match(items["i-mvp-ask"].text, /Space page markup.*Scoreboard.*Distances tab.*chat extract.*G2G post answers and comments/);
    assert.equal(items["h-extract-1"].due, "2027-01-28");
});

test("checklist: names and numbers come from the form", () => {
    const c = mark();
    const items = Object.fromEntries(buildChecklist(c, derive(c)).flatMap((s) => s.items).map((i) => [i.id, i]));
    assert.match(items["d-previous"].text, /NEXT_ROW_WTC1/);
    assert.match(items["j-discord"].text, /#ch-1-mark-burdack/);
    assert.match(items["c-help-row"].text, /Burdack-1\.png/);
    assert.match(items["c-graphics-1"].text, /WikiTree_Challenge_2027_Challenge_1-1\.png/);
    assert.match(items["b-id"].text, /^Mark's WikiTree ID/);
    assert.match(items["a-badge-category"].text, /challenge_captain_27.*WikiTree Challenge 2027 Work Pages/);
});

test("checklist: the yearly section shows only when it is the first challenge of the year", () => {
    const c = mark();
    assert.equal(buildChecklist(c, derive(c))[0].id, "A");
    c.firstOfYear = false;
    assert.equal(buildChecklist(c, derive(c))[0].id, "B");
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
    assert.equal(rows.find((r) => r[2] === "h-brick")[4], "2027-01-24");
    assert.equal(rows.find((r) => r[2] === "h-brick")[5], "open");
});

// ---------------------------------------------------------------- housekeeping

test("the version in config.js matches package.json and the changelog", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    assert.equal(VERSION, pkg.version);
    const log = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
    assert.ok(log.includes(`## ${VERSION}`), "CHANGELOG.md has an entry for this version");
});

test("no em dash in anything the kit writes (the one in the Space page's Free Space line is Azure's own page text)", () => {
    const files = ["js/blocks/emails.js", "js/blocks/g2g.js", "js/blocks/hold.js", "js/blocks/calendar.js", "js/blocks/ics.js", "js/checklist.js", "js/derive.js"];
    for (const f of files) {
        const text = fs.readFileSync(path.join(root, f), "utf8");
        assert.ok(!text.includes("—"), `${f} has an em dash`);
    }
    const space = fs.readFileSync(path.join(root, "js/blocks/space.js"), "utf8");
    assert.equal((space.match(/—/g) || []).length, 1);
});
