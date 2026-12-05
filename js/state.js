// The form values, saved in this browser only, plus Export and Import (a JSON file Azure keeps herself).
import { VERSION, REVEAL_OPTIONS } from "./config.js";
import { emptyChallenge } from "./derive.js";
import { addDays, isValidISO, parseISO } from "./dates.js";

export const STORAGE_KEY = "challengeKit.draft.v1";

export const getPath = (obj, path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);

export function setPath(obj, path, value) {
    const keys = path.split(".");
    const last = keys.pop();
    const target = keys.reduce((o, k) => o[k], obj);
    target[last] = value;
}

/** Copies saved values onto a blank challenge, keeping only keys that exist there and have the same kind of value. */
export function merge(base, saved) {
    if (saved == null || typeof saved !== "object" || Array.isArray(saved)) return base;
    for (const key of Object.keys(base)) {
        if (!(key in saved)) continue;
        const b = base[key];
        const s = saved[key];
        if (b && typeof b === "object" && !Array.isArray(b)) base[key] = merge({ ...b }, s);
        else if (typeof b === typeof s) base[key] = s;
    }
    return base;
}

export function freshState() {
    return { c: emptyChallenge(), checked: {}, touched: { year: false, number: false } };
}

/** Fills year, challenge number, and the reveal date from the start date, unless Azure has typed her own. */
export function autoFill(state) {
    const { c, touched } = state;
    if (isValidISO(c.start)) {
        const { y, m } = parseISO(c.start);
        if (!touched.year) c.year = String(y);
        if (!touched.number) c.number = String(m);
        const option = REVEAL_OPTIONS.find((o) => o.id === c.revealChoice);
        if (option) {
            c.revealDate = addDays(c.start, option.days);
            c.times.reveal = option.time;
        }
    }
    return state;
}

export function fromSaved(saved) {
    const state = freshState();
    if (saved && typeof saved === "object") {
        state.c = merge(state.c, saved.challenge);
        if (saved.checked && typeof saved.checked === "object") {
            for (const [id, v] of Object.entries(saved.checked)) if (v === true) state.checked[id] = true;
        }
        if (saved.touched && typeof saved.touched === "object") {
            state.touched.year = saved.touched.year === true;
            state.touched.number = saved.touched.number === true;
        }
    }
    return state;
}

export function toSaved(state) {
    return { app: "challenge-kit", format: 1, version: VERSION, savedAt: new Date().toISOString(), challenge: state.c, checked: state.checked, touched: state.touched };
}

export function exportText(state) {
    return JSON.stringify(toSaved(state), null, 2);
}

/** Reads an exported file. Throws an Error with a plain message when the file is not one of ours. */
export function importText(text) {
    let data;
    try {
        data = JSON.parse(text);
    } catch {
        throw new Error("That file is not a Challenge Kit file (it could not be read as JSON).");
    }
    if (!data || data.app !== "challenge-kit" || typeof data.challenge !== "object") {
        throw new Error("That file is not a Challenge Kit file.");
    }
    return fromSaved(data);
}

export function load(storage) {
    try {
        const text = storage.getItem(STORAGE_KEY);
        return text ? fromSaved(JSON.parse(text)) : freshState();
    } catch {
        return freshState();
    }
}

export function save(storage, state) {
    try {
        storage.setItem(STORAGE_KEY, JSON.stringify(toSaved(state)));
        return true;
    } catch {
        return false;
    }
}
