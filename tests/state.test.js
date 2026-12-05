import test from "node:test";
import assert from "node:assert/strict";
import { getPath, setPath, merge, freshState, autoFill, fromSaved, toSaved, exportText, importText, load, save, STORAGE_KEY } from "../js/state.js";
import { emptyChallenge } from "../js/derive.js";

const memoryStorage = (initial = {}) => {
    const data = { ...initial };
    return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = v), data };
};

test("getPath and setPath follow dotted paths", () => {
    const o = { a: { b: { c: 1 } } };
    assert.equal(getPath(o, "a.b.c"), 1);
    assert.equal(getPath(o, "a.x.c"), undefined);
    setPath(o, "a.b.c", 2);
    assert.equal(o.a.b.c, 2);
});

test("merge keeps only known keys of the same type", () => {
    const base = { a: "x", n: { m: "y", k: "z" } };
    merge(base, { a: 5, n: { m: "new", extra: 1 }, other: "no" });
    assert.deepEqual(base, { a: "x", n: { m: "new", k: "z" } });
    assert.deepEqual(merge({ a: "x" }, null), { a: "x" });
    assert.deepEqual(merge({ a: "x" }, [1]), { a: "x" });
});

test("autoFill sets year, number, and reveal from the start date", () => {
    const s = freshState();
    s.c.start = "2026-12-03";
    s.c.revealChoice = "thu";
    autoFill(s);
    assert.equal(s.c.year, "2026");
    assert.equal(s.c.number, "12");
    assert.equal(s.c.revealDate, "2026-12-17");
    assert.equal(s.c.times.reveal, "13:00");
    s.c.revealChoice = "wed";
    autoFill(s);
    assert.equal(s.c.revealDate, "2026-12-16");
    assert.equal(s.c.times.reveal, "20:00");
});

test("autoFill leaves year and number alone once typed, and a custom reveal alone", () => {
    const s = freshState();
    s.touched.year = true;
    s.touched.number = true;
    s.c.year = "2027";
    s.c.number = "1";
    s.c.start = "2026-12-03";
    s.c.revealChoice = "custom";
    s.c.revealDate = "2026-12-18";
    autoFill(s);
    assert.equal(s.c.year, "2027");
    assert.equal(s.c.number, "1");
    assert.equal(s.c.revealDate, "2026-12-18");
});

test("autoFill does nothing with a bad start date", () => {
    const s = freshState();
    s.c.start = "soon";
    const before = JSON.stringify(s);
    autoFill(s);
    assert.equal(JSON.stringify(s), before);
});

test("export then import gives the same challenge and checklist", () => {
    const s = freshState();
    s.c.guest.id = "Bentschneider-5";
    s.c.guest.handles.x = "@someone";
    s.checked["c-space"] = true;
    s.touched.year = true;
    const back = importText(exportText(s));
    assert.deepEqual(back.c, s.c);
    assert.deepEqual(back.checked, { "c-space": true });
    assert.equal(back.touched.year, true);
    assert.equal(back.touched.number, false);
});

test("import refuses files that are not ours, with a plain message", () => {
    assert.throws(() => importText("not json"), /could not be read/);
    assert.throws(() => importText(JSON.stringify({ hello: 1 })), /not a Challenge Kit file/);
    assert.throws(() => importText(JSON.stringify({ app: "other", challenge: {} })), /not a Challenge Kit file/);
});

test("an old or partial file still loads, filling in new fields", () => {
    const back = fromSaved({ challenge: { guest: { id: "Bentschneider-5" } }, checked: { a: true, b: "yes" } });
    assert.equal(back.c.guest.id, "Bentschneider-5");
    assert.deepEqual(back.c.guest.handles, emptyChallenge().guest.handles);
    assert.deepEqual(back.checked, { a: true });
});

test("saved text carries the app version and no function or odd values", () => {
    const saved = toSaved(freshState());
    assert.equal(saved.app, "challenge-kit");
    assert.equal(saved.format, 1);
    assert.ok(saved.version);
});

test("load and save use the storage, and survive bad data and a full or blocked storage", () => {
    const storage = memoryStorage();
    const s = freshState();
    s.c.guest.name = "Someone";
    assert.equal(save(storage, s), true);
    assert.equal(load(storage).c.guest.name, "Someone");
    assert.equal(load(memoryStorage({ [STORAGE_KEY]: "{broken" })).c.guest.name, "");
    assert.equal(load(memoryStorage()).c.guest.name, "");
    assert.equal(save({ setItem() { throw new Error("full"); } }, s), false);
    assert.equal(load({ getItem() { throw new Error("blocked"); } }).c.guest.name, "");
});

test("a file written by the guest-prep skill opens in the kit and fills the guest boxes", () => {
    const file = JSON.stringify({
        app: "challenge-kit", format: 1, version: "0.3.0", savedAt: "2026-12-04T00:00:00Z",
        challenge: { year: "2027", number: "1", start: "2027-01-21", guest: { id: "Burdack-66", name: "Mark Burdack", bio: "is a genealogist.", intro: "a genealogist.", connections: "Germany and the United States", unknownKey: 1 }, cc7Count: "41", notAField: "x" },
        checked: {}, touched: { year: false, number: false },
    });
    const s = importText(file);
    assert.equal(s.c.guest.id, "Burdack-66");
    assert.equal(s.c.guest.connections, "Germany and the United States");
    assert.equal(s.c.cc7Count, "41");
    assert.equal(s.c.guest.pronoun, "they");
    assert.equal("notAField" in s.c, false);
});
