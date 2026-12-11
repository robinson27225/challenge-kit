// The YouTube text for the three Zoom replays, checked against Azure's real Challenge 12 videos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { zoomVideos, youtubeHandle, TITLE_LIMIT } from "../js/blocks/zoom-videos.js";
import { buildChecklist } from "../js/checklist.js";
import { derive } from "../js/derive.js";
import { challenge12 } from "./helpers.js";

const make = (change = () => {}) => {
    const c = challenge12();
    c.g2gId = "2103482";
    c.collabG2gId = "";
    c.guest.handles = { ...c.guest.handles, youtube: "@BeyondHistoryGermany" };
    change(c);
    return zoomVideos(c, derive(c));
};

test("zoom videos: titles and openings match the real Challenge 12 replays", () => {
    const [kick, chat, wrap] = make();
    assert.equal(kick.title, "2026 WikiTree Challenge 12 Kick-off for Andrea Bentschneider @BeyondHistoryGermany");
    assert.equal(chat.title, "2026 WikiTree Challenge 12 Chat for Andrea Bentschneider");
    assert.equal(wrap.title, "2026 WikiTree Challenge 12 Wrap-up for Andrea Bentschneider");
    const lines = (v) => v.description.split("\n").slice(0, 3);
    assert.deepEqual(lines(kick), ["Kicking off the week of #CollaborativeGenealogy for Andrea Bentschneider", "https://www.wikitree.com/g2g/2103482", "https://www.wikitree.com/wiki/Space:WikiTree_Challenge_2026_Challenge_12"]);
    assert.equal(lines(chat)[0], "Chatting about the week of #CollaborativeGenealogy for Andrea Bentschneider");
    assert.equal(lines(wrap)[0], "Wrapping up the week of #CollaborativeGenealogy for Andrea Bentschneider");
});

test("zoom videos: the collaboration post replaces the sign-up post once its number is known", () => {
    assert.ok(make().every((v) => v.notes.some((n) => /sign-up post until/.test(n))));
    for (const v of make((c) => (c.collabG2gId = "2199999"))) {
        assert.match(v.description, /g2g\/2199999/);
        assert.doesNotMatch(v.description, /2103482/);
        assert.ok(!v.notes.some((n) => /sign-up post until/.test(n)));
    }
});

test("zoom videos: says public or unlisted, and what is missing", () => {
    const [kick, chat] = make((c) => { c.guest.handles.youtube = ""; c.g2gId = ""; c.guest.name = ""; });
    assert.match(kick.title, /for \[GUEST NAME\]$/);
    assert.match(kick.description, /\[G2G REGISTRATION POST NUMBER\]/);
    assert.ok(kick.notes.some((n) => /^Public if the guest was there/.test(n)));
    assert.ok(kick.notes.some((n) => /No YouTube handle/.test(n)));
    assert.ok(chat.notes.some((n) => /^Unlisted, unless/.test(n)));
});

test("zoom videos: a tag that would make the title too long is left off, and YouTube's rules are kept", () => {
    const [kick] = make((c) => (c.guest.handles.youtube = "@" + "a".repeat(60)));
    assert.ok(kick.title.length <= TITLE_LIMIT);
    assert.doesNotMatch(kick.title, /@/);
    for (const v of make()) {
        assert.doesNotMatch(v.title + v.description, /[<>]/, "YouTube refuses angle brackets");
        assert.ok(v.description.length <= 5000);
    }
});

test("zoom videos: handles from a name, a tag, or a channel address", () => {
    assert.equal(youtubeHandle("@gideongreenspan"), "@gideongreenspan");
    assert.equal(youtubeHandle("gideongreenspan"), "@gideongreenspan");
    assert.equal(youtubeHandle("https://www.youtube.com/@BlaineBettinger/videos"), "@BlaineBettinger");
    for (const none of ["", "none", "N/A", "https://www.youtube.com/channel/UC123", undefined]) assert.equal(youtubeHandle(none), "");
});

test("zoom videos: the checklist opens the tab from the three upload steps and the Wednesday-before step", () => {
    const c = challenge12();
    const items = Object.fromEntries(buildChecklist(c, derive(c)).flatMap((s) => s.items).map((i) => [i.id, i]));
    for (const id of ["h-kickoff-upload", "h-chat-upload", "h-wrap-upload", "g-zoom-videos"]) assert.equal(items[id]?.tab, "zooms", id);
    assert.equal(items["g-zoom-videos"].due, "2026-12-02");
});
