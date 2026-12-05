// Test helpers: a stand-in WikiTree API server, the real WikiTreeAPI.js loaded the way a browser loads it,
// and a sample challenge (Challenge 12, December 2026) built from the real data Azure pasted.
import http from "node:http";
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { emptyChallenge, derive } from "../js/derive.js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.join(here, "..");

/** Starts a server that answers like api.wikitree.com. `respond(params)` returns [statusCode, body]. */
export async function startMockApi(respond) {
    const requests = [];
    const server = http.createServer((req, res) => {
        let body = "";
        req.on("data", (chunk) => (body += chunk));
        req.on("end", () => {
            const params = Object.fromEntries(new URLSearchParams(body));
            requests.push({ method: req.method, params, contentType: req.headers["content-type"] });
            const [code, payload] = respond(params);
            res.writeHead(code, { "Content-Type": "application/json" });
            res.end(typeof payload === "string" ? payload : JSON.stringify(payload));
        });
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const url = `http://127.0.0.1:${server.address().port}/api.php`;
    return { url, requests, close: () => new Promise((resolve) => server.close(resolve)) };
}

/** Loads the real WikiTreeAPI.js as a classic script with a fake window, like a browser page. */
export function loadWikiTreeApi() {
    globalThis.window = globalThis;
    globalThis.condLog = () => {};
    if (!globalThis.WikiTreeAPI) vm.runInThisContext(fs.readFileSync(path.join(root, "WikiTreeAPI.js"), "utf8"), { filename: "WikiTreeAPI.js" });
    return globalThis.WikiTreeAPI;
}

export const realGuestResponse = () => JSON.parse(fs.readFileSync(path.join(here, "fixtures", "real-guest-ancestors.json"), "utf8"));

/** Challenge 12 (December 2026) as Azure ran it, entered into the form. */
export function challenge12() {
    const c = emptyChallenge();
    c.year = "2026";
    c.number = "12";
    c.start = "2026-12-03";
    c.revealDate = "2026-12-17";
    c.guest = {
        ...c.guest,
        id: "Bentschneider-5",
        name: "Andrea Bentschneider",
        pronoun: "she",
        city: "Hamburg",
        tz: "Europe/Berlin",
        bio: "is a professional genealogist and the founder of [https://www.beyond-history.com/ Beyond History] and the [https://germangenealogycollective.com German Genealogy Collective]. She serves as president of the Association of German-Speaking Professional Genealogists, and she has spent her career helping researchers around the world find, read, and make sense of German records. She makes her home in Hamburg.",
        intro: "the Hamburg-based professional genealogist behind [Beyond History](https://www.beyond-history.com/) and the [German Genealogy Collective](https://germangenealogycollective.com/). She serves as president of the Association of German-Speaking Professional Genealogists, and she has spent her career helping researchers around the world find, read, and make sense of German records. This time the records are her own, and she is especially hoping to learn more about her maternal line.",
        connections: "Germany and the United States",
        notes: "Andrea is most interested in her maternal line. Most of her own research has gone into the paternal side, so her mother's family is where discoveries are most likely to be new to her.",
    };
    c.captain = { name: "Alexandra-Brigitte Scholz", id: "Scholz-412" };
    c.g2gId = "2103482";
    c.discordChannelId = "1566838378488406136";
    c.revealYoutubeId = "D2I1nFGgnxE";
    c.kickoffReplayId = "";
    return c;
}

export const derived = (c) => derive(c);
