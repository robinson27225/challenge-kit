// The challenge pack: folder and file names, WikiTree+ pages turned into text, and the combined Scoreboard file.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { slug, packFolder, packFileName, packContents, pageToText, readScoreboardPages, stampOf, scoreboardPages } from "../js/blocks/pack.js";
import { emptyChallenge, derive } from "../js/derive.js";
import { autoFill } from "../js/state.js";

function challenge(extra = {}) {
    const c = emptyChallenge();
    Object.assign(c, { year: "2027", number: "1", start: "2027-01-21", revealDate: "2027-02-04" }, extra);
    autoFill({ c, touched: { year: true, number: true } });
    return c;
}
const reply = (status, text) => Promise.resolve({ ok: status >= 200 && status < 300, status, text: () => Promise.resolve(text) });
const DATE = new Date(2027, 0, 28, 9, 5);

test("pack: the folder and file names", () => {
    const c = challenge();
    c.guest.name = "Mark Burdack";
    const d = derive(c);
    assert.equal(slug("Zoë Ångström-Müller"), "zoe-angstrom-muller");
    assert.equal(packFolder(c, d), "~/Claude Tasks/challenge-packs/2027-1-mark-burdack");
    const bare = challenge();
    assert.equal(packFolder(bare, derive(bare)), "~/Claude Tasks/challenge-packs/2027-1", "no guest yet: no trailing dash");
    assert.equal(stampOf(DATE), "20270128-0905");
    assert.equal(packFileName(c, d, "scoreboard", DATE), "WTC 2027-1 scoreboard 20270128-0905.txt");
    assert.deepEqual(packContents(c, d).map((f) => f.key), ["scoreboard", "g2g", "space", "chat", "transcripts", "kit"]);
});

test("pack: a WikiTree+ page becomes tab-separated text without scripts, styles, or entities", () => {
    const html = `<html><head><style>.x{}</style><script>var a = "<td>no</td>";</script></head><body><h1>Week 1</h1>
<table><tr><th>Profile</th><th>Creator</th></tr><tr><th><a href="#">Example-1</a></a></th><td>O&#39;Late-7 &amp; Co</td></tr></table><!-- hidden --><p>Time taken: 0.3 s</p></body></html>`;
    assert.equal(pageToText(html), "Week 1\nProfile\tCreator\nExample-1\tO'Late-7 & Co\nTime taken: 0.3 s");
});

test("pack: the four pages are joined into one file, and a page that is missing is said so", async () => {
    const c = challenge();
    c.guest.name = "Mark Burdack";
    const d = derive(c);
    assert.deepEqual(scoreboardPages(d).map((p) => p.url.split("/").pop()), ["User.htm", "Distances.htm", "Profiles.htm", "Connections.htm"]);
    const r = await readScoreboardPages(c, d, (url) => (url.endsWith("Connections.htm") ? reply(404, "") : reply(200, `<table><tr><td>${url.split("/").pop()}</td><td>5</td></tr></table>`)), DATE);
    assert.equal(r.ok, true);
    assert.equal(r.name, "WTC 2027-1 scoreboard 20270128-0905.txt");
    assert.equal(r.got, 3);
    assert.match(r.text, /^CHALLENGE 2027 #1: Mark Burdack\n/);
    assert.match(r.text, /==== SCOREBOARD[^\n]*====\nhttps:\/\/plus\.wikitree\.com\/Challenges\/WikiTreeChallenge\/20270121\/User\.htm\n\nUser\.htm\t5/);
    assert.match(r.text, /==== CONNECTIONS ====\n[^\n]*\n\n\(WikiTree\+ has no such page for this challenge yet/);
    assert.deepEqual(r.problems.length, 1);
    const none = await readScoreboardPages(c, d, () => Promise.reject(new TypeError("Failed to fetch")), DATE);
    assert.equal(none.ok, false);
    assert.match(none.message, /None of the Scoreboard pages could be read.*Cmd\+A/);
});

const EX = new URL("../../docs/challenge-kit/examples/", import.meta.url);
test("pack: the real Challenge 12 Scoreboard pages read as text", { skip: !fs.existsSync(new URL("scoreboard-challenge-12-User.htm", EX)) && "example files not here" }, () => {
    const user = pageToText(fs.readFileSync(new URL("scoreboard-challenge-12-User.htm", EX), "utf8"));
    assert.match(user, /Statistics for WikiTreeChallenge - Week 12 \(Andrea Bentschneider\)/);
    assert.match(user, /\n\d+\t[^\t\n]+ \([A-Za-z'’-]+-\d+\)\t\d+/, "a scoreboard row: place, name (ID), points");
    assert.ok(!/<|&amp;|&#/.test(user));
    const distances = pageToText(fs.readFileSync(new URL("scoreboard-challenge-12-Distances.htm", EX), "utf8"));
    assert.ok(distances.length > 5000 && distances.length < 200000, `distances text is a sensible size (${distances.length})`);
    assert.ok(!/function\s*\(|var\s+\w+\s*=/.test(distances), "no script text left");
});
