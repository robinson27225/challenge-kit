// Reads the guest's eight great-grandparents from the WikiTree API (read only) and turns them into
// "slots" in the order of the numbered ancestor list (8 = father's father's father ... 15 = mother's mother's mother).
// That is the order used on the G2G post and the Space page.
import { APP_ID } from "./config.js";

export const FIELDS = [
    "Id", "Name", "FirstName", "MiddleName", "LastNameAtBirth", "LastNameCurrent", "Suffix", "Prefix",
    "BirthDate", "DeathDate", "Gender", "IsLiving", "Father", "Mother", "Privacy",
];

/** "https://www.wikitree.com/wiki/Burdack-1" or " Burdack-1 " -> "Burdack-1". Returns "" when it is not an ID. */
export function normalizeId(text) {
    let s = String(text || "").trim();
    s = s.replace(/^https?:\/\/(www\.)?wikitree\.com\/wiki\//i, "").replace(/[?#].*$/, "");
    s = s.replace(/ /g, "_");
    return /^[^\s/]+-\d+$/.test(s) ? s : "";
}

/** Relationship in words for numbered ancestor n (8 to 15). */
export function relationship(n) {
    const bits = n.toString(2).slice(1); // after the leading 1: 0 = father, 1 = mother
    const words = [...bits].map((b) => (b === "0" ? "father" : "mother"));
    const first = words.shift();
    return [first[0].toUpperCase() + first.slice(1), ...words].join("'s ");
}

const SLOT_NUMBERS = [8, 9, 10, 11, 12, 13, 14, 15];

export function yearOf(date) {
    const y = /^(\d{4})/.exec(date || "");
    return y && y[1] !== "0000" ? y[1] : "";
}

/** "(1884-1946)", "(1873-)" when only the birth year is known, "" when neither is. */
export function lifeYears(p) {
    const b = yearOf(p.BirthDate);
    const d = yearOf(p.DeathDate);
    return b || d ? `(${b}-${d})` : "";
}

/** "Anna Margaretha (Schmidt) Bentschneider": given names, birth surname in brackets only when it differs. */
export function displayName(p) {
    const given = [p.Prefix, p.FirstName, p.MiddleName].filter(Boolean).join(" ").trim();
    const born = p.LastNameAtBirth || "";
    const current = p.LastNameCurrent || "";
    let name;
    if (born && current && born !== current) name = `${given} (${born}) ${current}`;
    else name = `${given} ${current || born}`;
    return `${name} ${p.Suffix || ""}`.replace(/\s+/g, " ").trim();
}

export const hasReadableName = (p) => Boolean(p && p.Name && p.FirstName && (p.LastNameAtBirth || p.LastNameCurrent));

function slotFor(n, person, reason) {
    const base = { n, label: relationship(n), status: reason, wtid: "", name: "", years: "" };
    if (reason !== "ok") return base;
    const name = displayName(person);
    const years = lifeYears(person);
    return { ...base, id: person.Id, wtid: person.Name, name, years, full: years ? `${name} ${years}` : name };
}

const REASON_TEXT = {
    missing: "no profile on WikiTree (a parent is not entered)",
    private: "private, or not readable from here (log in with the Apps button if you can see it)",
    living: "living, so left out",
};

/**
 * @param api an object with getPeople(appId, keys, fields, options), such as window.WikiTreeAPI
 * @returns {ok:false, error, message} or {ok:true, guest, slots, problems}
 */
export async function loadGreatGrandparents(api, rawKey, appId = APP_ID) {
    const key = normalizeId(rawKey);
    if (!key) return { ok: false, error: "bad-id", message: `"${rawKey}" does not look like a WikiTree ID. It should look like Surname-123.` };

    let status, byKey, people;
    try {
        [status, byKey, people] = await api.getPeople(appId, [key], FIELDS, { ancestors: 3 });
    } catch (err) {
        return { ok: false, error: "network", message: `WikiTree could not be reached (${err.message}). Nothing was changed.` };
    }
    const entry = byKey && (byKey[key] || Object.values(byKey)[0]);
    if (!entry || !entry.Id) {
        return { ok: false, error: "not-found", message: `No WikiTree profile was found for ${key}${entry && entry.status ? ` (${entry.status})` : ""}.` };
    }
    const byId = people && !Array.isArray(people) ? people : {};
    const guestRecord = byId[String(entry.Id)] || {};
    const guest = {
        wtid: guestRecord.Name || key,
        id: entry.Id,
        isLiving: guestRecord.IsLiving === 1,
        nameReadable: hasReadableName(guestRecord),
        name: hasReadableName(guestRecord) ? displayName(guestRecord) : "",
        firstName: guestRecord.FirstName || "",
    };

    const slots = SLOT_NUMBERS.map((n) => {
        const path = [...n.toString(2).slice(1)];
        let current = guestRecord;
        for (const step of path) {
            const parentId = step === "0" ? current.Father : current.Mother;
            if (!parentId) return slotFor(n, null, "missing");
            current = byId[String(parentId)];
            if (!current) return slotFor(n, null, "private");
        }
        if (current.IsLiving === 1) return slotFor(n, current, "living");
        if (!hasReadableName(current)) return slotFor(n, current, "private");
        return slotFor(n, current, "ok");
    });

    const problems = slots.filter((s) => s.status !== "ok").map((s) => `${s.label}: ${REASON_TEXT[s.status]}.`);
    return { ok: true, status, guest, slots, problems };
}
