import test from "node:test";
import assert from "node:assert/strict";
import { emptyChallenge, derive } from "../js/derive.js";
import { socialImport, weekDates, stageDays, challengeName, importFileName, FILE_FORMAT, YOUTUBE_STAND_IN } from "../js/blocks/social-import.js";

const kit = (over = {}) => {
    const c = { ...emptyChallenge(), year: "2027", number: "1", start: "2027-01-21", revealDate: "2027-02-04", g2gId: "111", collabG2gId: "222", revealYoutubeId: "abcDEF12345", ...over };
    c.guest = { ...c.guest, name: "Mark Burdack", pronoun: "he", ...(over.guest || {}) };
    c.times = { ...c.times, reveal: "15:00" };
    return c;
};
const byStage = (out) => Object.fromEntries(out.file.posts.map((p) => [p.stage, p]));

test("the file names the challenge, and holds the values that fill the templates' blanks", () => {
    const c = kit();
    const d = derive(c);
    const out = socialImport(c, d);
    assert.equal(out.file.format, FILE_FORMAT);
    assert.equal(out.file.challenge, "WTC 2027 01");
    assert.equal(challengeName(c, d), "WTC 2027 01");
    assert.equal(importFileName(c, d), "social-import-2027-01.json");
    assert.deepEqual(out.file.values, { week: "1", guest: "Mark Burdack", date: "21 Jan", dates: "21-28 Jan", time: "3pm", "his/her/their": "his", yt_id: "abcDEF12345", youtube: YOUTUBE_STAND_IN });
    assert.deepEqual(JSON.parse(out.text), out.file);
});

test("a week that crosses a month is written with both months", () => {
    assert.equal(weekDates("2026-12-03"), "3-10 Dec");
    assert.equal(weekDates("2026-12-28"), "28 Dec-4 Jan");
});

test("each post goes out at 5:30am Pacific on its day (13:30 UTC in winter, 12:30 UTC in summer)", () => {
    const winter = byStage(socialImport(kit(), derive(kit())));
    assert.equal(winter.open.day, "2026-12-21");
    assert.equal(winter.open.at, "2026-12-21T13:30:00.000Z");
    const summer = kit({ start: "2027-07-15", revealDate: "2027-07-29" });
    assert.equal(byStage(socialImport(summer, derive(summer))).kickoff.at, "2027-07-15T12:30:00.000Z");
});

test("the days follow the checklist: -31, -7, -2, 0, +2, +3, +5, +7, reveal, and the Friday after it", () => {
    const days = Object.fromEntries(stageDays(kit()).map((s) => [s.stage, s.day]));
    assert.deepEqual(days, {
        open: "2026-12-21", week_out: "2027-01-14", two_days: "2027-01-19", kickoff: "2027-01-21", chat: "2027-01-23",
        halfway: "2027-01-24", winding_down: "2027-01-26", wrapup: "2027-01-28", reveal: "2027-02-04", highlights: "2027-02-05",
    });
});

test("the G2G post number follows the stage: registration, then collaboration, then highlights; the reveal has none", () => {
    const c = kit({ highlightsG2gId: "333" });
    const p = byStage(socialImport(c, derive(c)));
    for (const s of ["open", "week_out", "two_days"]) assert.equal(p[s].values.g2g, "111", s);
    for (const s of ["kickoff", "chat", "halfway", "winding_down", "wrapup"]) assert.equal(p[s].values.g2g, "222", s);
    assert.equal(p.reveal.values.g2g, undefined);
    assert.equal(p.highlights.values.g2g, "333");
});

test("Highlights is left out until its G2G post exists, and the notes say what is missing", () => {
    const c = kit({ collabG2gId: "", revealYoutubeId: "" });
    const out = socialImport(c, derive(c));
    assert.equal(out.file.posts.length, 9);
    assert.ok(!out.file.posts.some((p) => p.stage === "highlights"));
    assert.equal(byStage(out).kickoff.values.g2g, undefined);
    const text = out.notes.join("\n");
    assert.match(text, /collaboration post number is empty/);
    assert.match(text, /Highlights post number is empty/);
    assert.match(text, /YouTube video ID is empty/);
});

test("a start that is not a Thursday warns about the templates that say Thursday and Noon ET", () => {
    const c = kit({ start: "2027-01-20", revealDate: "2027-02-04" });
    assert.match(socialImport(c, derive(c)).notes.join("\n"), /starts on a Wednesday/);
    const ok = kit();
    assert.doesNotMatch(socialImport(ok, derive(ok)).notes.join("\n"), /starts on a/);
});

test("the file has no post wording, no email address, and no em dash", () => {
    const c = kit();
    const out = socialImport(c, derive(c));
    assert.doesNotMatch(out.text, /@|—|WTChallenge/);
    assert.doesNotMatch(out.notes.join("\n"), /—/);
});
