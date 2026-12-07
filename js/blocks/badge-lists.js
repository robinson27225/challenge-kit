// The lists of WikiTree IDs for three badges, read when Azure presses "Get the list" on the Badges tab:
// - participants: column A of the "<year> Participants" tab of the Challenge Tracker, rows whose column B is the challenge number
// - bounty hunters: the Researcher's ID cells (A20:A28) of the Brick Wall Bounties section, tab <number> of the bounty sheet
// - winners: the top five places on the WikiTree+ Scoreboard (public; WikiTree+ lets apps.wikitree.com read it)
// The two Google Sheets are read through Google's public CSV export, which works only for a sheet shared as "anyone with the
// link can view". Their links are typed into the page and kept in this browser: the Challenge Tracker holds participants'
// email addresses, so its link must never be written into these public files.

export const BRICK_WALL_RANGE = "A20:A28"; // the Brick Wall Bounties rows of every bounty sheet tab (all tabs are identical)

/** The spreadsheet ID from a Google Sheets link, or the text itself when it already looks like an ID. */
export function sheetId(link) {
    const text = String(link || "").trim();
    const m = text.match(/\/spreadsheets\/d\/([A-Za-z0-9_-]{20,})/);
    if (m) return m[1];
    return /^[A-Za-z0-9_-]{20,}$/.test(text) ? text : "";
}

/** Google's CSV export of one tab, optionally narrowed by a range or a query. */
export function csvUrl(id, tab, { range, query } = {}) {
    const params = new URLSearchParams({ tqx: "out:csv", sheet: tab, headers: "0" });
    if (range) params.set("range", range);
    if (query) params.set("tq", query);
    return `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?${params}`;
}

export function participantsSource(c) {
    const id = sheetId(c.standing.trackerUrl);
    const n = Number(c.number);
    if (!id) return { need: "the Challenge Tracker link (Standing details)" };
    if (!c.year || !Number.isInteger(n) || n < 1) return { need: "the year and challenge number" };
    return { url: csvUrl(id, `${c.year} Participants`, { query: `select A where B = ${n}` }), where: `the ${c.year} Participants tab of the Challenge Tracker` };
}

export function bountySource(c) {
    const id = sheetId(c.standing.bountySheetUrl);
    const n = Number(c.number);
    if (!id) return { need: "the bounty sheet link (Standing details)" };
    if (!Number.isInteger(n) || n < 1) return { need: "the challenge number" };
    return { url: csvUrl(id, String(n), { range: BRICK_WALL_RANGE }), where: `the Brick Wall section of tab ${n} of the bounty sheet` };
}

/** First column of a CSV text (Google quotes every value). */
export function firstColumn(csv) {
    const out = [];
    for (const line of String(csv).split(/\r?\n/)) {
        if (!line.trim()) continue;
        const m = line.match(/^"((?:[^"]|"")*)"/);
        out.push(m ? m[1].replace(/""/g, '"') : line.split(",")[0]);
    }
    return out;
}

const ID_RE = /([\p{L}][\p{L}\p{M}'’ _-]*?-\d+)/u;

/** WikiTree IDs from pasted or read cells: a bare ID, a profile link, or "Name (Surname-123)". Blank, duplicate, and other
 *  cells (headers, notes) are dropped; the order is kept. */
export function cleanIds(values) {
    const seen = new Set();
    const ids = [];
    for (const raw of values) {
        for (const piece of String(raw).split(/[\n,;\t]+/)) {
            let text = piece.trim();
            if (!text) continue;
            const link = text.match(/wikitree\.com\/wiki\/([^\s?#]+)/i);
            if (link) text = decodeURIComponent(link[1]);
            const paren = text.match(/\(([^()]+-\d+)\)\s*$/);
            if (paren) text = paren[1];
            const m = text.match(ID_RE);
            if (!m || m[1].length !== text.length) continue;
            const id = m[1].replace(/ /g, "_");
            if (!seen.has(id)) {
                seen.add(id);
                ids.push(id);
            }
        }
    }
    return ids;
}

/** Rows of a WikiTree+ challenge Scoreboard page (User.htm): place, name, WikiTree ID, and total points. */
export function scoreboardRows(html) {
    const rows = [];
    for (const tr of String(html).split(/<tr\b/i).slice(1)) {
        const place = tr.match(/^[^>]*>\s*<td[^>]*>\s*(\d+)\s*<\/td>/i);
        const member = tr.match(/<th[^>]*>\s*<a[^>]*>([^<]*)\(([^()<]+-\d+)\)\s*<\/a>\s*<\/th>\s*<th[^>]*>\s*(\d*)\s*<\/th>/i);
        if (!place || !member) continue;
        rows.push({ place: Number(place[1]), name: member[1].trim(), id: member[2].trim(), total: Number(member[3] || 0) });
    }
    return rows;
}

/** The winners: places 1 to 5 with points (a tie for fifth place keeps everyone in it). */
export function topFive(rows) {
    return rows.filter((r) => r.place >= 1 && r.place <= 5 && r.total > 0);
}

/** A plain reason for a failed read, for the page. */
export function readProblem(kind, status) {
    if (kind === "sheet" && (status === 401 || status === 403 || status === "html"))
        return "Google would not share this sheet with the page: it is private. Set it to \"Anyone with the link can view\", or paste the cells below.";
    if (status === "network")
        return "The page could not reach it. This only works on the WikiTree Apps server (apps.wikitree.com), not from a copy on your computer. You can paste the cells below instead.";
    return `It could not be read (${status}). You can paste the cells below instead.`;
}

/** Reads one list. `fetchFn` is window.fetch (passed in so the tests can stand in for it). Returns { ok, ids, rows?, message? }. */
export async function readList(key, c, d, fetchFn) {
    const source = key === "winners" ? { url: d.scoreUrl, where: "the WikiTree+ Scoreboard" } : key === "participants" ? participantsSource(c) : bountySource(c);
    if (source.need) return { ok: false, message: `Fill in ${source.need} first, or paste the cells below.` };
    let res;
    try {
        res = await fetchFn(source.url, { credentials: "omit" });
    } catch {
        return { ok: false, message: readProblem(key === "winners" ? "plus" : "sheet", "network") };
    }
    if (key === "winners" && res.status === 404) return { ok: false, message: "WikiTree+ has no Scoreboard for this challenge yet (it starts at the kick-off)." };
    if (!res.ok) return { ok: false, message: readProblem(key === "winners" ? "plus" : "sheet", res.status) };
    const text = await res.text();
    if (key === "winners") {
        const rows = topFive(scoreboardRows(text));
        if (!rows.length) return { ok: false, message: "No scores found on the Scoreboard yet." };
        return { ok: true, ids: rows.map((r) => r.id), rows, where: source.where };
    }
    if (/^\s*<!doctype html|^\s*<html/i.test(text)) return { ok: false, message: readProblem("sheet", "html") };
    return { ok: true, ids: cleanIds(firstColumn(text)), where: source.where };
}
