// A soft gate: the page asks for a team unlock code before it opens. Only a salted, slow hash of the code is stored (in
// config.js, which is public), never the code itself. This keeps casual visitors out. It is not strong security: the page
// is a set of static files, so someone who reads the source could get around it. The page holds nothing private: the
// guest details are public WikiTree information, and what you type stays in your own browser.
import { GATE } from "./config.js";

export const UNLOCK_KEY = "challengeKit.unlocked.v1";
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Capitals, spaces, and hyphens do not matter: "Cedar Lantern-42" and "cedarlantern42" are the same code. */
export const normalize = (code) => String(code ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

export async function hashCode(code, gate = GATE, subtle = globalThis.crypto.subtle) {
    const key = await subtle.importKey("raw", enc.encode(normalize(code)), "PBKDF2", false, ["deriveBits"]);
    const bits = await subtle.deriveBits({ name: "PBKDF2", salt: enc.encode(gate.salt), iterations: gate.iterations, hash: "SHA-256" }, key, 256);
    return hex(bits);
}

export const gateEnabled = (gate = GATE) => Boolean(gate.hash);

export async function checkCode(code, gate = GATE, subtle) {
    if (!normalize(code)) return false;
    return (await hashCode(code, gate, subtle)) === gate.hash;
}

/** Unlocked on this computer? The stored value is the hash, so changing the code locks every browser again. */
export function isUnlocked(storage, gate = GATE) {
    if (!gateEnabled(gate)) return true;
    try {
        return storage.getItem(UNLOCK_KEY) === gate.hash;
    } catch {
        return false;
    }
}

export function remember(storage, gate = GATE) {
    try {
        storage.setItem(UNLOCK_KEY, gate.hash);
        return true;
    } catch {
        return false; // blocked or full: the page still opens this time, and asks again next time
    }
}

export function forget(storage) {
    try {
        storage.removeItem(UNLOCK_KEY);
    } catch {
        /* nothing to forget */
    }
}
