import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GATE } from "../js/config.js";
import { normalize, hashCode, checkCode, gateEnabled, isUnlocked, remember, forget, UNLOCK_KEY } from "../js/gate.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
// A throwaway gate for the tests: a made-up code, so these tests never touch the real one.
const TEST_GATE = { salt: "test-salt", iterations: 1000 };
const memoryStorage = () => {
    const data = {};
    return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = v), removeItem: (k) => void delete data[k], data };
};

test("the real gate is switched on, with a salted, slow hash (and the code itself is nowhere in the files)", () => {
    assert.ok(gateEnabled(GATE));
    assert.match(GATE.hash, /^[0-9a-f]{64}$/);
    assert.ok(GATE.salt.length >= 16);
    assert.ok(GATE.iterations >= 200000);
    for (const f of ["js/config.js", "js/gate.js", "js/app.js", "index.html", "README.md", "CHANGELOG.md"]) {
        const text = fs.readFileSync(path.join(root, f), "utf8");
        assert.ok(!/unlock code (is|:)\s*\S+-\S+-\S+-\d+/i.test(text), `${f} does not state the code`);
    }
});

test("codes ignore capitals, spaces, and hyphens", async () => {
    assert.equal(normalize(" Cedar Lantern-42 "), "cedarlantern42");
    const gate = { ...TEST_GATE, hash: await hashCode("cedar-lantern-42", TEST_GATE) };
    assert.ok(await checkCode("Cedar Lantern 42", gate));
    assert.ok(await checkCode("CEDARLANTERN42", gate));
    assert.ok(!(await checkCode("cedar-lantern-43", gate)));
    assert.ok(!(await checkCode("", gate)));
    assert.ok(!(await checkCode("   ", gate)));
});

test("the same code gives a different hash with a different salt", async () => {
    assert.notEqual(await hashCode("x1", { salt: "a", iterations: 1000 }), await hashCode("x1", { salt: "b", iterations: 1000 }));
});

test("unlocked stays remembered until the code changes or the page is locked", async () => {
    const gate = { ...TEST_GATE, hash: await hashCode("cedar-lantern-42", TEST_GATE) };
    const storage = memoryStorage();
    assert.equal(isUnlocked(storage, gate), false);
    assert.equal(remember(storage, gate), true);
    assert.equal(isUnlocked(storage, gate), true);
    assert.equal(isUnlocked(storage, { ...gate, hash: "0".repeat(64) }), false, "a new code locks old browsers");
    forget(storage);
    assert.equal(isUnlocked(storage, gate), false);
    assert.ok(!(UNLOCK_KEY in storage.data));
});

test("blocked storage does not crash: the page stays locked on the next visit", async () => {
    const gate = { ...TEST_GATE, hash: await hashCode("x1", TEST_GATE) };
    const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
    assert.equal(isUnlocked(blocked, gate), false);
    assert.equal(remember(blocked, gate), false);
    forget(blocked);
});

test("a gate with no hash is open (for a copy that is not shared)", () => {
    assert.equal(gateEnabled({ salt: "", iterations: 1, hash: "" }), false);
    assert.equal(isUnlocked(memoryStorage(), { salt: "", iterations: 1, hash: "" }), true);
});
