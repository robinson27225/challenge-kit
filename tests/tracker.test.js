// "Fill from the Challenge Tracker". The sample rows copy the layout of the real Calendar, WTC Captains, and Participants
// tabs with made-up people and addresses: the real ones are private and this repository is public.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { trackerFills, rowsByHeader } from "../js/tracker.js";
import { emptyChallenge, derive } from "../js/derive.js";
import { autoFill } from "../js/state.js";
import { STANDING } from "../js/config.js";
import { guestEmail } from "../js/blocks/emails.js";
import { postRevealEmail } from "../js/blocks/reveal-email.js";

const TRACKER = "https://docs.google.com/spreadsheets/d/1aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/edit";
const SCRIPT = "https://script.google.com/macros/s/AKfycbExample/exec";

const CALENDAR_2027 = [
    '"Month","Registration Link","Scores","Bounty Sheet","Profile ID","Guest","About","Captain","Kick-Off","Weekend","Wrap-up","Reveal Date","Reveal Time","CC7 Start","CC7 End","Email","Facebook","Instagram","YouTube","LinkedIn","Mastodon","BlueSky","Threads","Twitter"',
    '"Jan (1)","21 Dec 2026","21 Jan 2027","Week 1","Guest-66","Pat Guest","Someone","Captain-9","21 Jan 2027","23 Jan 2027","28 Jan 2027","","","","","pat@example.org","@patfb","patig","","","","","","@patx"',
].join("\n");
const CAPTAINS = '"WikiTree ID","Name ","Email"\n"Captain-9","Cass Captain","cass@example.org"\n';

function challenge(extra = {}) {
    const c = emptyChallenge();
    Object.assign(c, { year: "2027", number: "1", start: "2027-01-21" });
    c.guest.id = "Guest-66";
    Object.assign(c.standing, { trackerUrl: TRACKER, bountyScriptUrl: SCRIPT }, extra.standing || {});
    autoFill({ c, touched: { year: true, number: true } });
    return c;
}

const reply = (text, status = 200) => Promise.resolve({ ok: status === 200, status, text: () => Promise.resolve(text) });

/** Stands in for Google: answers by the tab named in the address. */
function google(asked) {
    return (url) => {
        asked.push(url);
        if (url.startsWith(SCRIPT)) return reply(JSON.stringify({ revealCc: "a@example.org, b@example.org" }));
        const u = new URL(url);
        const sheet = u.searchParams.get("sheet");
        if (sheet === "2027 Calendar") return reply(u.searchParams.get("tq").includes('"Guest-66"') ? CALENDAR_2027 : CALENDAR_2027.split("\n")[0]);
        if (sheet === "WTC Captains") return reply(CAPTAINS);
        if (sheet === "2027 Participants") return reply('"WikiTree ID","Name ","Email"\n');
        return reply("", 404);
    };
}

test("rowsByHeader: values are keyed by the trimmed header text", () => {
    assert.deepEqual(rowsByHeader(CAPTAINS, (r) => r[0] === "WikiTree ID"), [{ "WikiTree ID": "Captain-9", Name: "Cass Captain", Email: "cass@example.org" }]);
});

test("fill: guest email and handles from the Calendar row, captain from the same row and WTC Captains, Cc from the helper", async () => {
    const asked = [];
    const { fills, notes } = await trackerFills(challenge(), google(asked));
    assert.deepEqual(Object.fromEntries(fills), {
        "guest.email": "pat@example.org",
        "guest.handles.facebook": "@patfb",
        "guest.handles.instagram": "patig",
        "guest.handles.x": "@patx",
        "captain.id": "Captain-9",
        "captain.email": "cass@example.org",
        "captain.name": "Cass Captain",
        "standing.revealCc": "a@example.org, b@example.org",
    });
    assert.deepEqual(notes, []);
    const calendar = new URL(asked[0]);
    assert.equal(calendar.searchParams.get("sheet"), "2027 Calendar");
    assert.equal(calendar.searchParams.get("tq"), `select * where E = "Guest-66" or A = 'Month'`);
});

test("fill: a first-time captain's email comes from the year's Participants tab", async () => {
    const c = challenge();
    c.captain.id = "New-1";
    const fetchFn = (url) => {
        const sheet = url.startsWith(SCRIPT) ? "" : new URL(url).searchParams.get("sheet");
        if (sheet === "2027 Calendar") return reply(CALENDAR_2027);
        if (sheet === "WTC Captains") return reply('"WikiTree ID","Name ","Email"\n');
        if (sheet === "2027 Participants") return reply('"WikiTree ID","Name ","Email"\n"New-1","Nia New","nia@example.org"\n');
        return reply("{}");
    };
    const fills = Object.fromEntries((await trackerFills(c, fetchFn)).fills);
    assert.equal(fills["captain.email"], "nia@example.org");
    assert.equal(fills["captain.id"], undefined, "a captain ID already typed is kept");
});

test("fill: missing links and a guest not on the Calendar tab are explained, not guessed", async () => {
    const empty = challenge({ standing: { trackerUrl: "", bountyScriptUrl: "" } });
    const none = await trackerFills(empty, () => assert.fail("nothing should be fetched"));
    assert.deepEqual(none.fills, []);
    assert.match(none.notes.join(" "), /Challenge Tracker helper link/);
    assert.match(none.notes.join(" "), /helper link/);
    const c = challenge();
    c.guest.id = "Other-1";
    const res = await trackerFills(c, google([]));
    assert.match(res.notes.join(" "), /Other-1 is not in the Profile ID column of the 2027 Calendar tab/);
});

const TRACKER_SCRIPT = "https://script.google.com/macros/s/AKfycbTracker/exec";

test("fill through the Tracker helper: one request, the Tracker link is not used", async () => {
    const asked = [];
    const c = challenge({ standing: { trackerScriptUrl: TRACKER_SCRIPT } });
    const fetchFn = (url) => {
        asked.push(url);
        if (url.startsWith(SCRIPT)) return reply(JSON.stringify({ revealCc: "a@example.org" }));
        if (url.startsWith(TRACKER_SCRIPT))
            return reply(JSON.stringify({ year: "2027", guest: { Email: "pat@example.org", Captain: "Captain-9", Facebook: "@patfb", Twitter: "@patx" }, captain: { id: "Captain-9", name: "Cass Captain", email: "cass@example.org" } }));
        return assert.fail(`the Tracker itself should not be read: ${url}`);
    };
    const { fills, notes } = await trackerFills(c, fetchFn);
    assert.deepEqual(Object.fromEntries(fills), {
        "guest.email": "pat@example.org",
        "guest.handles.facebook": "@patfb",
        "guest.handles.x": "@patx",
        "captain.id": "Captain-9",
        "captain.email": "cass@example.org",
        "captain.name": "Cass Captain",
        "standing.revealCc": "a@example.org",
    });
    assert.deepEqual(notes, []);
    assert.equal(asked[0], `${TRACKER_SCRIPT}?year=2027&guest=Guest-66`);
});

test("fill through the Tracker helper: a typed captain is asked for by ID, and the helper's notes are shown", async () => {
    const c = challenge({ standing: { trackerScriptUrl: TRACKER_SCRIPT, bountyScriptUrl: "" } });
    c.captain.id = "Bob-2";
    c.standing.revealCc = "kept@example.org";
    let asked = "";
    const res = await trackerFills(c, (url) => ((asked = url), reply(JSON.stringify({ year: "2027", guestNote: "Guest-66 is not in the Profile ID column of the 2027 Calendar tab.", captainNote: "Bob-2 is not on the WTC Captains tab." }))));
    assert.equal(asked, `${TRACKER_SCRIPT}?year=2027&guest=Guest-66&captain=Bob-2`);
    assert.deepEqual(res.fills, []);
    assert.deepEqual(res.notes, ["Guest-66 is not in the Profile ID column of the 2027 Calendar tab.", "Bob-2 is not on the WTC Captains tab."]);
    const broken = await trackerFills(c, () => reply("<html>sign in</html>"));
    assert.match(broken.notes.join(" "), /Tracker helper could not be read/);
});

test("the guest emails use the guest's address on the To line", () => {
    const c = challenge();
    c.guest.email = "pat@example.org";
    const d = derive(c);
    assert.deepEqual(guestEmail(c, d).headers[0], ["To", "pat@example.org"]);
    assert.deepEqual(postRevealEmail(c, d).headers[0], ["To", "pat@example.org"]);
});

test("no addresses or private sheet links are written into the uploaded files", () => {
    assert.equal(STANDING.revealCc, "");
    assert.equal(STANDING.trackerUrl, "");
    assert.equal(STANDING.trackerScriptUrl, "");
    assert.equal(STANDING.bountyScriptUrl, "");
    assert.equal(STANDING.bountySheetUrl, "");
    const root = path.resolve(import.meta.dirname, "..");
    const files = ["index.html", ...fs.readdirSync(path.join(root, "js")).filter((f) => f.endsWith(".js")).map((f) => `js/${f}`), ...fs.readdirSync(path.join(root, "js/blocks")).map((f) => `js/blocks/${f}`)];
    for (const f of files) {
        const text = fs.readFileSync(path.join(root, f), "utf8");
        assert.ok(!/[\w.+-]+@(gmail|yahoo|hotmail|outlook)\.com/i.test(text), `${f} holds a personal email address`);
        assert.ok(!/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]{20,}/.test(text), `${f} holds a Google Sheet link`);
        assert.ok(!/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}/.test(text), `${f} holds an Apps Script link`);
    }
});
