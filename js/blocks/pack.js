// The challenge pack: one folder per challenge (on Azure's Mac, outside the kit) holding what Claude needs to pick the MVP and write
// the Highlights post. The kit names the folder and the files, and saves the WikiTree+ Scoreboard pages as text.
// The G2G collaboration post and the Space page are saved by the "Challenge capture" bookmark (kept outside this repository),
// which names its files the same way: "WTC <year>-<number> <what> <date-time>.txt".

export const PACK_ROOT = "~/Claude Tasks/challenge-packs";

/** "Mark Burdack" -> "mark-burdack" */
export function slug(text) {
    return String(text || "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

/** The folder for this challenge, for example "~/Claude Tasks/challenge-packs/2027-1-mark-burdack". */
export function packFolder(c, d) {
    const parts = [c.year, d.number, slug(c.guest.name)].filter(Boolean);
    return `${PACK_ROOT}/${parts.join("-") || "challenge"}`;
}

/** 20261209-1704 (the computer's own clock). */
export function stampOf(date) {
    const p = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}`;
}

/** The name of a saved file, the same way the Challenge capture bookmark names its files. */
export function packFileName(c, d, what, date) {
    return `WTC ${c.year}-${d.number} ${what} ${stampOf(date)}.txt`;
}

/** What goes in the folder, in the order Azure collects it. `how` says where each comes from. */
export function packContents(c, d) {
    return [
        { key: "scoreboard", file: "scoreboard", what: "Scoreboard, Distances, Profiles, and Connections tabs", how: 'The "Save the Scoreboard pages" button below (one text file)' },
        { key: "g2g", file: "g2g-collaboration", what: "The G2G collaboration post: every answer and comment, with names and WikiTree IDs", how: 'The "Challenge capture" bookmark, clicked on the collaboration post' },
        { key: "space", file: "space-page", what: "The challenge Space page: every change (who, when, the edit note) and the page's wiki text", how: 'The "Challenge capture" bookmark, clicked on the Space page' },
        { key: "chat", file: "chat-extract", what: "The ChatExtract output from the #current-challenge channel", how: "ChatExtract: the command on the Discord tab writes straight into the chat-extract folder here" },
        { key: "transcripts", file: "zoom-transcripts", what: "The Zoom transcripts: Kick-off, Weekend Chat, and (after the Wrap-up) the Wrap-up", how: "Download from Zoom" },
        { key: "kit", file: "challenge-kit", what: "This challenge's saved kit file (Save to file at the top of the form)", how: "The Save to file button, saved into this folder" },
    ];
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** A WikiTree+ report page as plain text: table cells separated by tabs, one row per line, no scripts or styles. */
export function pageToText(html) {
    let t = String(html)
        .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(?:tr|p|div|h\d|li|table)>/gi, "\n")
        .replace(/<\/?t[dh]\b[^>]*>/gi, "\t")
        .replace(/<[^>]+>/g, "");
    t = t.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (m, dec, hex, name) => {
        if (dec) return String.fromCodePoint(Number(dec));
        if (hex) return String.fromCodePoint(parseInt(hex, 16));
        return ENTITIES[name.toLowerCase()] ?? m;
    });
    return t
        .replace(/[ \t]*\t[ \t]*/g, "\t")
        .replace(/\t+\n/g, "\n")
        .replace(/(^|\n)\t+/g, "$1")
        .replace(/\n\s*\n+/g, "\n")
        .trim();
}

/** The four Scoreboard pages for a challenge. */
export function scoreboardPages(d) {
    return [
        { title: "SCOREBOARD (scores, bounty points, profiles, edits)", url: d.scoreUrl },
        { title: "DISTANCES (how far each participant's connection reaches, and how it changed)", url: d.distancesUrl },
        { title: "PROFILES (every new profile and who created it)", url: d.profilesUrl },
        { title: "CONNECTIONS", url: d.connectionsUrl },
    ];
}

/** Reads the four pages and joins them into one text file. `fetchFn` is window.fetch (the tests pass a stand-in). */
export async function readScoreboardPages(c, d, fetchFn, date = new Date()) {
    const sections = [];
    const problems = [];
    let got = 0;
    for (const page of scoreboardPages(d)) {
        let body;
        try {
            const res = await fetchFn(page.url, { credentials: "omit" });
            if (res.status === 404) body = "(WikiTree+ has no such page for this challenge yet. It starts at the kick-off.)";
            else if (!res.ok) body = `(WikiTree+ answered with an error: ${res.status}.)`;
            else {
                body = pageToText(await res.text());
                got++;
            }
        } catch (e) {
            body = `(Could not be read from this browser${e && e.message ? `: ${e.message}` : ""}.)`;
        }
        if (body.startsWith("(")) problems.push(`${page.title.split(" (")[0].toLowerCase()}: ${body.slice(1, -1)}`);
        sections.push(`==== ${page.title} ====\n${page.url}\n\n${body}\n`);
    }
    if (!got) return { ok: false, message: `None of the Scoreboard pages could be read. ${problems.join(" ")} On each page, select everything (Cmd+A), copy (Cmd+C), and paste it into a text file in the pack folder instead.` };
    const header = `CHALLENGE ${c.year} #${d.number}: ${c.guest.name || "guest"}\nSaved: ${date.toString()}\n`;
    return { ok: true, name: packFileName(c, d, "scoreboard", date), text: `${header}\n${sections.join("\n")}`, got, problems };
}
