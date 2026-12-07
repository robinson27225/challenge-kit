// The badge lists on the Badges tab. The Scoreboard sample copies the layout of a real WikiTree+ Scoreboard page (Challenge 12,
// 2026) with made-up members, because the real page names living people and this repository is public.
import test from "node:test";
import assert from "node:assert/strict";
import { sheetId, csvUrl, csvRows, participantsSource, bountySource, challengeColumn, firstColumn, cleanIds, scoreboardRows, topFive, readList, BRICK_WALL_RANGE } from "../js/blocks/badge-lists.js";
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
    assert.match(participantsSource(challenge()).need, /Challenge Tracker link/);
    assert.match(participantsSource(challenge({ number: "13", standing: { trackerUrl: TRACKER } })).need, /1 to 12/);
});

const SCRIPT = "https://script.google.com/macros/s/AKfycbExample/exec";

test("bounty hunters: the Apps Script helper first, the sheet itself only if there is no helper", () => {
    const viaScript = bountySource(challenge({ number: "12", standing: { bountyScriptUrl: SCRIPT, bountySheetUrl: BOUNTY } }));
    assert.equal(viaScript.url, `${SCRIPT}?tab=12`);
    assert.equal(viaScript.json, true);
    const viaSheet = new URL(bountySource(challenge({ number: "12", standing: { bountySheetUrl: BOUNTY } })).url);
    assert.equal(viaSheet.searchParams.get("sheet"), "12");
    assert.equal(viaSheet.searchParams.get("range"), BRICK_WALL_RANGE);
    assert.equal(BRICK_WALL_RANGE, "A20:A28");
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
    assert.equal(asked, `${SCRIPT}?tab=12`);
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
