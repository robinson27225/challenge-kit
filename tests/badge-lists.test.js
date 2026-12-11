// The badge lists on the Badges tab. The Scoreboard sample copies the layout of a real WikiTree+ Scoreboard page (Challenge 12,
// 2026) with made-up members, because the real page names living people and this repository is public.
import test from "node:test";
import fs from "node:fs";
import assert from "node:assert/strict";
import { sheetId, csvUrl, csvRows, participantsSource, bountySource, challengeColumn, firstColumn, cleanIds, scoreboardRows, topFive, readList, compareSignups, checkSignups, profileRows, profileRowsFromText, profileCreators, checkProfiles, BOUNTY_RANGE } from "../js/blocks/badge-lists.js";
import { emptyChallenge, derive } from "../js/derive.js";
import { autoFill } from "../js/state.js";

const row = (place, name, id, total, bounty = "") =>
    `<tr style="border: solid 1px;"><td>${place}</td><th><a href="https://www.wikitree.com/wiki/1">${name} (${id})</a></th><th style="text-align: right;">${total}</th><td style="text-align: right;">${total}</td><td style="text-align: right;">${bounty}</td><td style="text-align: right;">1</td><td style="text-align: right;"><a href="https://www.wikitree.com/index.php?title=Special:Contributions&who=${id}">2</a></td></tr>`;
const SCOREBOARD = `<html><body><table style="border-style: solid;">
<tr><th>Place</th><th>Member</th><th>Total</th><th><a href="https://www.wikitree.com/wiki/1">Example<br>5</a></th><th>Bounty<br>points</th><th>Profiles<br>Edited</th><th>Total<br>Edits</th></tr>
<tr style="border: solid 1px;"><th></th><th>Profiles</th><th style="text-align: right;">281</th><th style="text-align: right;">281</th><th></th></tr>
${row(1, "Ann Example", "O'Example-2829", 53)}
${row(2, "Bo Sample", "Sample-24557", 37, 10)}
${row(3, "Cy Trial", "Hošek-82", 36)}
${row(4, "Di Test", "Test-1706", 28)}
${row(5, "Ed Demo", "Demo-4919", 27)}
${row(5, "Flo Demo", "Demo-4920", 27)}
${row(7, "Gil Mock", "Mock-412", 23)}
${row(8, "Hal Zero", "Zero-33", 0)}
</table></body></html>`;

function challenge(extra = {}) {
    const c = emptyChallenge();
    Object.assign(c, { year: "2027", number: "1", start: "2027-01-21" }, extra);
    Object.assign(c.standing, extra.standing || {});
    autoFill({ c, touched: { year: true, number: true } });
    return c;
}

const TRACKER = "https://docs.google.com/spreadsheets/d/1aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/edit?gid=1035392591#gid=1035392591";
const BOUNTY = "https://docs.google.com/spreadsheets/d/1bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/edit";

test("sheet links: the ID is taken from a Google Sheets link, and other text is refused", () => {
    assert.equal(sheetId(TRACKER), "1aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa");
    assert.equal(sheetId("1bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"), "1bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb");
    assert.equal(sheetId("https://www.wikitree.com/wiki/Help:Badges"), "");
    assert.equal(sheetId(""), "");
});

test("participants: the ticks in the challenge's column (G is 12, R is 1) of the year's Participants tab", () => {
    assert.deepEqual([12, 11, 1].map(challengeColumn), ["G", "H", "R"]);
    const src = participantsSource(challenge({ standing: { trackerUrl: TRACKER } }));
    const url = new URL(src.url);
    assert.equal(url.searchParams.get("sheet"), "2027 Participants");
    assert.equal(url.searchParams.get("tq"), "select A, R where R = 'X' or R = 'x' or A = 'WikiTree ID'");
    assert.equal(url.searchParams.get("tqx"), "out:csv");
    assert.match(participantsSource(challenge()).need, /Challenge Tracker helper link/);
    assert.match(participantsSource(challenge({ number: "13", standing: { trackerUrl: TRACKER } })).need, /1 to 12/);
});

const SCRIPT = "https://script.google.com/macros/s/AKfycbExample/exec";
const TRACKER_SCRIPT = "https://script.google.com/macros/s/AKfycbTracker/exec";

test("participants: the Tracker helper first, the Tracker link only if there is no helper", () => {
    const src = participantsSource(challenge({ number: "12", standing: { trackerScriptUrl: TRACKER_SCRIPT, trackerUrl: TRACKER } }));
    assert.equal(src.url, `${TRACKER_SCRIPT}?year=2027&participants=12`);
    assert.equal(src.json, true);
    assert.equal(participantsSource(challenge({ standing: { trackerScriptUrl: "https://example.com/exec" } })).need, "the Challenge Tracker helper link (Standing details)");
});

test("readList: participants from the Tracker helper, checked against the column's heading", async () => {
    const c = challenge({ number: "12", standing: { trackerScriptUrl: TRACKER_SCRIPT } });
    const d = derive(c);
    const ok = await readList("participants", c, d, () => reply(200, JSON.stringify({ year: "2027", heading: "12", ids: ["Langholf-2", "Robinson-27225", "Langholf-2"] })));
    assert.deepEqual(ok.ids, ["Langholf-2", "Robinson-27225"]);
    const wrong = await readList("participants", c, d, () => reply(200, JSON.stringify({ heading: "11", ids: ["Langholf-2"] })));
    assert.match(wrong.message, /Column G of the 2027 Participants tab is not headed 12 \(it says "11"\)/);
    assert.match((await readList("participants", c, d, () => reply(200, JSON.stringify({ error: "There is no 2027 Participants tab." })))).message, /Tracker helper says: There is no 2027 Participants tab/);
    assert.match((await readList("participants", c, d, () => reply(200, "<html>sign in</html>"))).message, /Tracker helper did not answer as expected/);
});

test("bounty hunters: the Apps Script helper first, the sheet itself only if there is no helper", () => {
    const viaScript = bountySource(challenge({ number: "12", standing: { bountyScriptUrl: SCRIPT, bountySheetUrl: BOUNTY } }));
    assert.equal(viaScript.url, `${SCRIPT}?tab=12&year=2027`);
    assert.match(viaScript.where, /all three sections of tab 2027-12/);
    assert.equal(viaScript.json, true);
    const viaSheet = new URL(bountySource(challenge({ number: "12", standing: { bountySheetUrl: BOUNTY } })).url);
    assert.equal(viaSheet.searchParams.get("sheet"), "2027-12", "from 2027 one sheet holds every year, tabs named year-number");
    assert.equal(new URL(bountySource(challenge({ number: "12", year: "2026", standing: { bountySheetUrl: BOUNTY } })).url).searchParams.get("sheet"), "12", "a 2026 sheet has plain numbered tabs");
    assert.equal(viaSheet.searchParams.get("range"), BOUNTY_RANGE);
    assert.equal(BOUNTY_RANGE, "A1:A1000");
    assert.match(bountySource(challenge()).need, /helper link/);
    assert.match(bountySource(challenge({ standing: { bountyScriptUrl: "https://example.com/exec" } })).need, /helper link/);
});

test("csv: first column, with Google's quotes and doubled quotes", () => {
    assert.deepEqual(firstColumn('"Langholf-2"\n"O\'Brien-12"\n\n"Say ""hi""",x\n'), ["Langholf-2", "O'Brien-12", 'Say "hi"']);
    assert.ok(csvUrl("id123", "12", { range: "A1:A2" }).includes("headers=0"));
    assert.deepEqual(csvRows('"Smith, John","x"\n"a""b",""\n'), [["Smith, John", "x"], ['a"b', ""]]);
});

test("cleanIds: bare IDs, links, and 'Name (ID)' are kept once, in order; headers and totals are dropped", () => {
    const pasted = ["Researcher's ID", "Smith-1", "https://www.wikitree.com/wiki/O'Connell-2829", "Ann Example (Hošek-82)", "smith-1", "Smith-1", "Total", "", "Van_Dyke-3, Jones-4\tJones-4"];
    assert.deepEqual(cleanIds(pasted), ["Smith-1", "O'Connell-2829", "Hošek-82", "smith-1", "Van_Dyke-3", "Jones-4"]);
});

test("scoreboard: every member row is read; the header and Profiles rows are skipped", () => {
    const rows = scoreboardRows(SCOREBOARD);
    assert.equal(rows.length, 8);
    assert.deepEqual(rows[0], { place: 1, name: "Ann Example", id: "O'Example-2829", total: 53 });
    assert.equal(rows[2].id, "Hošek-82");
});

test("winners: places 1 to 5 with points, keeping a tie for fifth", () => {
    assert.deepEqual(topFive(scoreboardRows(SCOREBOARD)).map((r) => r.id), ["O'Example-2829", "Sample-24557", "Hošek-82", "Test-1706", "Demo-4919", "Demo-4920"]);
});

const reply = (status, text) => Promise.resolve({ ok: status >= 200 && status < 300, status, text: () => Promise.resolve(text) });

test("readList: winners come from the Scoreboard address for the start date", async () => {
    const c = challenge();
    let asked = "";
    const got = await readList("winners", c, derive(c), (url) => ((asked = url), reply(200, SCOREBOARD)));
    assert.equal(asked, "https://plus.wikitree.com/Challenges/WikiTreeChallenge/20270121/User.htm");
    assert.equal(got.ok, true);
    assert.equal(got.ids.length, 6);
});

test("readList: a private sheet, a missing Scoreboard, and a blocked request each get a plain message", async () => {
    const c = challenge({ standing: { bountySheetUrl: BOUNTY, trackerUrl: TRACKER } });
    const d = derive(c);
    assert.match((await readList("bounty", c, d, () => reply(401, "<!DOCTYPE html>"))).message, /private.*helper link/);
    assert.match((await readList("participants", c, d, () => reply(200, "<!DOCTYPE html><html>"))).message, /private/);
    assert.match((await readList("winners", c, d, () => reply(404, ""))).message, /no Scoreboard/);
    assert.match((await readList("winners", c, d, () => Promise.reject(new TypeError("Failed to fetch")))).message, /apps\.wikitree\.com/);
});

test("readList: participants are the ticked rows, after checking the column is headed with the challenge number", async () => {
    const c = challenge({ number: "12", standing: { trackerUrl: TRACKER } });
    const d = derive(c);
    const ok = await readList("participants", c, d, () => reply(200, '"WikiTree ID","12"\n"Langholf-2","X"\n"Robinson-27225","X"\n"Langholf-2","X"\n'));
    assert.deepEqual(ok.ids, ["Langholf-2", "Robinson-27225"]);
    const wrong = await readList("participants", c, d, () => reply(200, '"WikiTree ID","11"\n"Langholf-2","X"\n'));
    assert.equal(wrong.ok, false);
    assert.match(wrong.message, /not headed 12 \(it says "11"\)/);
});

test("readList: bounty hunters from the Apps Script helper, and its own errors passed on", async () => {
    const c = challenge({ number: "12", standing: { bountyScriptUrl: SCRIPT } });
    const d = derive(c);
    let asked = "";
    const ok = await readList("bounty", c, d, (url) => ((asked = url), reply(200, JSON.stringify({ ids: ["Smith-1", "", "Smith-1", "Jones-2"], revealCc: "x" }))));
    assert.equal(asked, `${SCRIPT}?tab=12&year=2027`);
    assert.deepEqual(ok.ids, ["Smith-1", "Jones-2"]);
    assert.match((await readList("bounty", c, d, () => reply(200, JSON.stringify({ error: "No tab named 12." })))).message, /helper says: No tab named 12/);
    assert.match((await readList("bounty", c, d, () => reply(200, "<html>sign in</html>"))).message, /web app link/);
});

test("readList: nothing is fetched until the link is filled in", async () => {
    const c = challenge();
    let called = false;
    const got = await readList("bounty", c, derive(c), () => ((called = true), reply(200, "")));
    assert.equal(called, false);
    assert.match(got.message, /Fill in the bounty sheet helper link/);
});

test("sign-ups: sorted into already ticked, on the tab but not ticked, and new (case and spaces ignored)", () => {
    const r = compareSignups(["Ann-1\nbob-2", "https://www.wikitree.com/wiki/New_Person-9", "Ann-1", "not an id"], ["ann-1"], ["Ann-1", "Bob-2", "Cy-3"]);
    assert.deepEqual(r, { ticked: ["Ann-1"], needsTick: ["bob-2"], newPeople: ["New_Person-9"] });
});

test("sign-ups: checked through the Tracker helper with the roster, and explained when they cannot be", async () => {
    const c = challenge({ number: "1", standing: { trackerScriptUrl: TRACKER_SCRIPT } });
    let asked = "";
    const ok = await checkSignups(["Ann-1\nBob-2\nNew-9"], c, (url) => ((asked = url), reply(200, JSON.stringify({ heading: "1", ids: ["Ann-1"], allIds: ["Ann-1", "Bob-2"] }))));
    assert.equal(asked, `${TRACKER_SCRIPT}?year=2027&participants=1&roster=1`);
    assert.deepEqual(ok, { ok: true, col: "R", ticked: ["Ann-1"], needsTick: ["Bob-2"], newPeople: ["New-9"] });
    assert.match((await checkSignups([""], c, () => assert.fail())).message, /Paste the WikiTree IDs/);
    assert.match((await checkSignups(["Ann-1"], challenge({ standing: { trackerUrl: TRACKER } }), () => assert.fail())).message, /needs the Challenge Tracker helper link/);
    assert.match((await checkSignups(["Ann-1"], c, () => reply(200, JSON.stringify({ heading: "1", ids: [] })))).message, /older version/);
    assert.match((await checkSignups(["Ann-1"], c, () => reply(200, JSON.stringify({ heading: "2", ids: [], allIds: [] })))).message, /not headed 1/);
});

// The Profiles tab of a WikiTree+ Scoreboard, in its real shape (some cells closed with the wrong tag). Made-up IDs only.
const PROFILES_HTML = `<table><tr><th>Profile</th><th>Generation</th><th>Connection</th><th>Creator</th><th>Participant</th></tr>
<tr style="border: solid 1px;"><th><a href="https://www.wikitree.com/wiki/1">Example-10</a></a></th><td>13</td><td>Connection to <a href="#">Guest-1</a></th><td><a href="https://www.wikitree.com/wiki/2">Ann-1</a></th><td>yes</td></tr>
<tr style="border: solid 1px;"><th><a href="#">Example-11</a></a></th><td>14</td><td>Connection to <a href="#">Guest-1</a></th><td><a href="#">Ann-1</a></th><td>yes</td></tr>
<tr style="border: solid 1px;"><th><a href="#">Example-12</a></a></th><td>14</td><td>Connection to <a href="#">Guest-1</a></th><td><a href="#">O&#39;Late-7</a></th><td>no</td></tr>
<tr style="border: solid 1px;"><th><a href="#">Example-13</a></a></th><td>15</td><td>Connection to <a href="#">Guest-1</a></th><td><a href="#">Bob-2</a></th><td>yes</td></tr></table>
<p>Time taken: 0.36 s</p>`;

test("Profiles tab: rows and creators, with WikiTree+'s participant flag", () => {
    const rows = profileRows(PROFILES_HTML);
    assert.equal(rows.length, 4);
    assert.deepEqual(rows[2], { profile: "Example-12", creator: "O'Late-7", participant: false });
    assert.deepEqual(profileCreators(rows), [
        { id: "Ann-1", profiles: 2, participant: true },
        { id: "Bob-2", profiles: 1, participant: true },
        { id: "O'Late-7", profiles: 1, participant: false },
    ]);
});

test("Profiles tab: checked against the Tracker, and still useful when the Tracker cannot be read", async () => {
    const c = challenge({ number: "1", start: "2027-01-21", standing: { trackerScriptUrl: TRACKER_SCRIPT } });
    const d = derive(c);
    assert.equal(d.profilesUrl, "https://plus.wikitree.com/Challenges/WikiTreeChallenge/20270121/Profiles.htm");
    const fetchFn = (url) => (url === d.profilesUrl ? reply(200, PROFILES_HTML) : reply(200, JSON.stringify({ heading: "1", ids: ["Ann-1"], allIds: ["Ann-1", "Bob-2"] })));
    const r = await checkProfiles(c, d, fetchFn);
    assert.equal(r.ok, true);
    assert.deepEqual(r.notCounted, ["O'Late-7"]);
    assert.deepEqual([r.ticked, r.needsTick, r.newPeople, r.col], [["Ann-1"], ["Bob-2"], ["O'Late-7"], "R"]);
    const noHelper = challenge({ number: "1", start: "2027-01-21" });
    const r2 = await checkProfiles(noHelper, derive(noHelper), (url) => (url.includes("Profiles.htm") ? reply(200, PROFILES_HTML) : assert.fail()));
    assert.equal(r2.col, null);
    assert.deepEqual(r2.notCounted, ["O'Late-7"]);
    assert.match(r2.trackerNote, /Tracker helper link/);
    assert.match((await checkProfiles(c, d, () => reply(404, ""))).message, /no Profiles tab for this challenge yet/);
    assert.match((await checkProfiles(c, d, () => Promise.reject(new TypeError("Failed to fetch")))).message, /could not be read from this browser \(Failed to fetch\)\. Open the Profiles tab/);
    assert.match((await checkProfiles(c, d, () => reply(200, "<table></table>"))).message, /No new profiles/);
});

test("Profiles tab: reads the real Challenge 12 report", { skip: !fs.existsSync(new URL("../../docs/challenge-kit/examples/profiles-challenge-12.htm", import.meta.url)) && "example file not here" }, () => {
    const html = fs.readFileSync(new URL("../../docs/challenge-kit/examples/profiles-challenge-12.htm", import.meta.url), "utf8");
    const rows = profileRows(html);
    const creators = profileCreators(rows);
    assert.equal(rows.length, 281);
    assert.equal(creators.length, 12);
    assert.equal(creators[0].profiles, 67);
    assert.ok(creators.every((x) => x.participant));
    assert.ok(creators.some((x) => x.id.includes("'")), "an apostrophe in an ID survives");
});

test("Profiles tab: a pasted copy of the page works when the browser cannot read WikiTree+", async () => {
    const pasted = ["WikiTreeChallenge Profiles - Week 1", "Profile\tGeneration\tConnection\tCreator\tParticipant", "Example-10\t13\tConnection to Guest-1\tAnn-1\tyes", "Example-12\t14\tConnection to Guest-1\tO'Late-7\tno", "Time taken: 0.36 s"].join("\n");
    assert.deepEqual(profileRowsFromText(pasted), [
        { profile: "Example-10", creator: "Ann-1", participant: true },
        { profile: "Example-12", creator: "O'Late-7", participant: false },
    ]);
    const c = challenge({ number: "1", start: "2027-01-21" });
    const r = await checkProfiles(c, derive(c), () => assert.fail("no fetch when pasted"), pasted);
    assert.deepEqual([r.ok, r.notCounted, r.creators.length], [true, ["O'Late-7"], 2]);
    assert.match((await checkProfiles(c, derive(c), () => assert.fail(), "nothing useful")).message, /No rows found/);
});

test("bounty hunters: every section counts, wherever it starts and however long Discovery is (the 2026 tab 12 layout, with headings and totals)", async () => {
    // Column A as Google gives it: headings, blank rows, and "Total" rows around the researcher IDs of all three sections.
    const column = [
        "Researcher's ID", "", "Connection Bounties", "Snook-1706", "Scholz-412", "", "Total",
        "", "Brick Wall Bounties:", "Eichler-445", "Smith-1", "", "Total",
        "", "Discovery Bounties: ", "Seyffert-37", "Smith-1", ...Array.from({ length: 24 }, (_, i) => `Finder-${i + 1}`), "", "Total", "", "Grand Total",
    ].map((v) => `"${v}"`).join("\n");
    const c = challenge({ number: "12", year: "2026", standing: { bountySheetUrl: BOUNTY } });
    const got = await readList("bounty", c, derive(c), () => reply(200, column));
    assert.equal(got.ok, true);
    assert.equal(got.ids.length, 5 + 24, "Snook, Scholz, Eichler, Smith-1 (once), and Seyffert, plus all 24 Finder rows");
    assert.deepEqual(got.ids.slice(0, 4), ["Snook-1706", "Scholz-412", "Eichler-445", "Smith-1"]);
    assert.ok(got.ids.includes("Seyffert-37") && got.ids.includes("Finder-24"));
    assert.ok(!got.ids.some((id) => /total|bount/i.test(id)));
    assert.equal(got.where, "all three sections of tab 12 of the bounty sheet");
    // The sheet is asked for the whole column, not a fixed block of rows.
    let asked = "";
    await readList("bounty", c, derive(c), (url) => ((asked = url), reply(200, column)));
    assert.equal(new URL(asked).searchParams.get("range"), "A1:A1000");
    assert.equal(new URL(asked).searchParams.get("sheet"), "12");
});
