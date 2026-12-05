import test from "node:test";
import assert from "node:assert/strict";
import { startMockApi, loadWikiTreeApi, realGuestResponse } from "./helpers.js";
import { loadGreatGrandparents, normalizeId, relationship, displayName, lifeYears } from "../js/ancestors.js";

const api = loadWikiTreeApi();

async function withApi(respond, fn) {
    const server = await startMockApi(respond);
    globalThis.API_URL = server.url;
    try {
        return await fn(server);
    } finally {
        await server.close();
    }
}

const person = (id, name, first, born, lnab, lnc, extra = {}) => ({ Id: id, Name: name, FirstName: first, LastNameAtBirth: lnab, LastNameCurrent: lnc, BirthDate: born, DeathDate: "1950-01-01", IsLiving: 0, Father: 0, Mother: 0, ...extra });

/** A guest whose eight great-grandparents are all readable, with private placeholders in between. */
function fullTree(overrides = {}) {
    const people = { 1: { Id: 1, Name: "Guest-1", IsLiving: 1, Father: -1, Mother: -2 }, "-1": { Id: -1, Father: -3, Mother: -4 }, "-2": { Id: -2, Father: -5, Mother: -6 } };
    [-3, -4, -5, -6].forEach((id, i) => (people[id] = { Id: id, Father: 100 + i * 2, Mother: 101 + i * 2 }));
    for (let i = 100; i < 108; i++) people[i] = person(i, `Ggp-${i}`, `Given${i}`, "1880-01-01", `Last${i}`, `Last${i}`);
    return { status: "", resultByKey: { "Guest-1": { Id: 1 } }, people: { ...people, ...overrides } };
}
const respondWith = (tree) => () => [200, [tree]];

test("normalizeId accepts IDs and WikiTree links, and rejects other text", () => {
    assert.equal(normalizeId(" Burdack-12 "), "Burdack-12");
    assert.equal(normalizeId("https://www.wikitree.com/wiki/Burdack-12"), "Burdack-12");
    assert.equal(normalizeId("https://www.wikitree.com/wiki/Burdack-12#Biography"), "Burdack-12");
    assert.equal(normalizeId("hello there"), "");
    assert.equal(normalizeId(""), "");
});

test("relationship words follow the numbered ancestor list", () => {
    assert.equal(relationship(8), "Father's father's father");
    assert.equal(relationship(11), "Father's mother's mother");
    assert.equal(relationship(12), "Mother's father's father");
    assert.equal(relationship(15), "Mother's mother's mother");
});

test("real data: the eight great-grandparents come back in the order of the real G2G post", async () => {
    const real = realGuestResponse();
    await withApi(() => [200, real], async (server) => {
        const result = await loadGreatGrandparents(api, "Bentschneider-5");
        assert.equal(result.ok, true);
        assert.deepEqual(result.slots.map((s) => s.wtid), ["Bentschneider-8", "Schmidt-25188", "Bock-2954", "Eggers-1693", "Rex-1270", "Meyer-30249", "Wolter-299", "Wernicke-39"]);
        // The labels used on the real G2G answers and the Space page's bounty list.
        assert.deepEqual(result.slots.map((s) => s.full), [
            "Ernst Carl Friedrich Bentschneider (1884-1946)",
            "Anna Margaretha (Schmidt) Bentschneider (1886-1963)",
            "Johann Friedrich Bock (1878-1943)",
            "Minna Maria Catharina Eggers (1873-1935)", // Azure's post shows (1873-): WikiTree has a death date now
            "Louis Hermann Rex (1890-1950)",
            "Elise Marie Emma (Meyer) Preine (1890-1965)",
            "Theodor Hans Berthold Wolter (1894-1958)",
            "Minna Wernicke (1894-1975)",
        ]);
        assert.deepEqual(result.problems, []);
        // The guest is semi-private: the API gives the ID but no readable name, so the kit asks for the name.
        assert.equal(result.guest.nameReadable, false);
        assert.equal(result.guest.isLiving, true);
        // It asked the way the Tree Apps do: POST, form encoded, three generations, one key.
        const req = server.requests[0];
        assert.equal(req.method, "POST");
        assert.match(req.contentType, /x-www-form-urlencoded/);
        assert.equal(req.params.action, "getPeople");
        assert.equal(req.params.keys, "Bentschneider-5");
        assert.equal(req.params.ancestors, "3");
        assert.equal(req.params.appId, "TA-ChallengeKit");
        assert.equal(server.requests.length, 1);
    });
});

test("a private ancestor between the guest and a great-grandparent does not break the walk", async () => {
    await withApi(respondWith(fullTree()), async () => {
        const result = await loadGreatGrandparents(api, "Guest-1");
        assert.equal(result.slots.filter((s) => s.status === "ok").length, 8);
    });
});

test("a private great-grandparent is reported, not silently dropped", async () => {
    const tree = fullTree({ 103: { Id: 103, Privacy: 20 } });
    await withApi(respondWith(tree), async () => {
        const result = await loadGreatGrandparents(api, "Guest-1");
        assert.equal(result.slots[3].status, "private");
        assert.equal(result.slots[3].name, "");
        assert.equal(result.problems.length, 1);
        assert.match(result.problems[0], /^Father's mother's mother: private/);
        assert.equal(result.slots.filter((s) => s.status === "ok").length, 7);
    });
});

test("a missing parent leaves every slot below it marked missing", async () => {
    const tree = fullTree({ "-3": { Id: -3, Father: 0, Mother: 0 } });
    await withApi(respondWith(tree), async () => {
        const result = await loadGreatGrandparents(api, "Guest-1");
        assert.deepEqual(result.slots.map((s) => s.status), ["missing", "missing", "ok", "ok", "ok", "ok", "ok", "ok"]);
        assert.match(result.problems[0], /^Father's father's father: no profile on WikiTree/);
    });
});

test("a living great-grandparent never appears in output", async () => {
    const tree = fullTree({ 104: { ...person(104, "Living-1", "Alive", "1950-01-01", "Living", "Living"), IsLiving: 1 } });
    await withApi(respondWith(tree), async () => {
        const result = await loadGreatGrandparents(api, "Guest-1");
        assert.equal(result.slots[4].status, "living");
        assert.equal(result.slots[4].name, "");
        assert.equal(result.slots[4].wtid, "");
    });
});

test("an unknown ID gives a clear message and no slots", async () => {
    const unknown = [{ status: "", resultByKey: { "Nosuchperson-99999": { status: "Invalid profile", Id: null } }, people: [] }];
    await withApi(() => [200, unknown], async () => {
        const result = await loadGreatGrandparents(api, "Nosuchperson-99999");
        assert.equal(result.ok, false);
        assert.equal(result.error, "not-found");
        assert.match(result.message, /No WikiTree profile was found for Nosuchperson-99999/);
        assert.match(result.message, /Invalid profile/);
    });
});

test("text that is not an ID never reaches the server", async () => {
    await withApi(respondWith(fullTree()), async (server) => {
        const result = await loadGreatGrandparents(api, "not an id");
        assert.equal(result.ok, false);
        assert.equal(result.error, "bad-id");
        assert.equal(server.requests.length, 0);
    });
});

test("a server error is reported as a network problem", async () => {
    await withApi(() => [500, "oops"], async () => {
        const result = await loadGreatGrandparents(api, "Guest-1");
        assert.equal(result.ok, false);
        assert.equal(result.error, "network");
        assert.match(result.message, /could not be reached/);
    });
});

test("name and life years follow WikiTree's long name pattern", () => {
    assert.equal(displayName({ FirstName: "Anna", LastNameAtBirth: "Schmidt", LastNameCurrent: "Bentschneider" }), "Anna (Schmidt) Bentschneider");
    assert.equal(displayName({ FirstName: "Minna", LastNameAtBirth: "Wernicke", LastNameCurrent: "Wernicke" }), "Minna Wernicke");
    assert.equal(displayName({ FirstName: "John", LastNameAtBirth: "Smith", LastNameCurrent: "Smith", Suffix: "Jr" }), "John Smith Jr");
    assert.equal(lifeYears({ BirthDate: "1873-06-03", DeathDate: "0000-00-00" }), "(1873-)");
    assert.equal(lifeYears({ BirthDate: "0000-00-00", DeathDate: "1950-00-00" }), "(-1950)");
    assert.equal(lifeYears({ BirthDate: "", DeathDate: "" }), "");
});
