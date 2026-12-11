// The mass email to previous participants, checked against Azure's real Challenge 12 email. The copied text is a script
// file, so the tests run it.
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { massEmail } from "../js/blocks/mass-email.js";
import { derive } from "../js/derive.js";
import { challenge12 } from "./helpers.js";

const make = (change = () => {}) => {
    const c = challenge12();
    change(c);
    return massEmail(c, derive(c));
};
const run = (out) => {
    const ctx = {};
    vm.runInNewContext(out.script, ctx);
    return ctx.MESSAGE;
};

test("mass email: the subject and details match the real Challenge 12 email", () => {
    const m = run(make());
    assert.equal(m.subject, "Week 12 is here: let’s research Andrea Bentschneider together! (3–10 Dec)");
    assert.equal(m.kickoff, "2026-12-03");
    for (const line of ["* When: Thursday, 3 December (Noon ET) through Thursday, 10 December", "* Register: Just post an answer here → https://www.wikitree.com/g2g/2103482", "* Challenge space page: https://www.wikitree.com/wiki/Space:WikiTree_Challenge_2026_Challenge_12", "* Reveal: Thursday, 17 December at 1pm ET → https://www.youtube.com/watch?v=D2I1nFGgnxE"]) assert.ok(m.text.split("\n").includes(line), line);
    assert.match(m.text, /This round, our guest star is Andrea Bentschneider \(https:\/\/www\.wikitree\.com\/wiki\/Bentschneider-5\), the Hamburg-based/);
    assert.match(m.text, /We'll be growing her connections out to seven degrees in every direction\./);
    assert.match(m.html, /<a href="https:\/\/www\.wikitree\.com\/wiki\/Bentschneider-5" style="color:#25422D;">Andrea Bentschneider<\/a>/);
    assert.match(m.html, /<strong>Register:<\/strong> Just post an answer here → <a href="https:\/\/www\.wikitree\.com\/g2g\/2103482"/);
    assert.doesNotMatch(m.html + m.text, /\]\(|undefined|—/);
});

test("mass email: both copies always say the same thing", () => {
    const plain = (s) => s.replace(/<[^>]+>/g, " ").replace(/\(https?:[^)]*\)/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/^\* /gm, "").replace(/\s+/g, " ").replace(/ ([,.])/g, "$1").trim();
    const m = run(make());
    assert.equal(plain(m.html), plain(m.text));
});

test("mass email: quotes, line breaks, and symbols in the form do not break the script", () => {
    const m = run(make((c) => {
        c.guest.name = 'Jo "JJ" O\'Neil';
        c.guest.intro = 'a "quoted" <b>genealogist</b> & more \\ 🎉\n*/ ";alert(1)//';
    }));
    assert.match(m.subject, /Jo "JJ" O'Neil/);
    assert.match(m.html, /&lt;b&gt;genealogist&lt;\/b&gt; &amp; more/);
    assert.match(m.html, /&#127881;/);
    assert.match(m.text, /🎉/);
    const hidden = make((c) => (c.guest.name = "A\nvar BAD = 1;"));
    const ctx = {};
    vm.runInNewContext(hidden.script, ctx);
    assert.equal(ctx.BAD, undefined);
});

test("mass email: says what is missing, across two months, and without a reveal link", () => {
    const out = make((c) => {
        c.start = "2027-01-28";
        c.revealDate = "2027-02-11";
        c.g2gId = "";
        c.guest.intro = "";
        c.guest.connections = "";
        c.revealYoutubeId = "";
    });
    assert.match(out.subject, /\(28 Jan–4 Feb\)$/);
    assert.match(run(out).text, /\[G2G REGISTRATION POST NUMBER\]/);
    assert.match(run(out).text, /\[GUEST INTRO\]/);
    assert.doesNotMatch(out.text, /so far reaches/);
    assert.ok(out.text.includes("* Reveal: Thursday, 11 February at 1pm ET\n"));
    for (const n of [/G2G registration post number is empty/, /Where the connections reach/, /no YouTube link/, /Send it 14 Jan to 21 Jan/]) assert.ok(out.notes.some((x) => n.test(x)), String(n));
});
