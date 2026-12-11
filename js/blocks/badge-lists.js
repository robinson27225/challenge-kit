import { bountyTabName } from "../derive.js";
// The lists of WikiTree IDs for three badges, read when Azure presses "Get the list" on the Badges tab:
// - participants: column A of the "<year> Participants" tab of the Challenge Tracker, rows with an X in the challenge's column
//   (columns G to R are headed 12 down to 1, newest first), handed out by the Apps Script on the Tracker (the "Tracker helper")
// - bounty hunters: every Researcher's ID in column A of tab <number> of the bounty sheet (the Connection, Brick Wall, and
//   Discovery sections; the sheets differ in where each section starts and Discovery can grow, so the whole column is read and
//   only the WikiTree IDs are kept), handed out by the Apps Script on the bounty sheet (the sheet itself stays private; see the README)
// - winners: the top five places on the WikiTree+ Scoreboard (public; WikiTree+ lets apps.wikitree.com read it)
// The helpers' links are typed into the page and kept in this browser. Without a helper link the kit falls back to Google's
// public CSV export of the sheet, which works only while a sheet is shared as "anyone with the link can view" (the old way:
// the Challenge Tracker holds participants' email addresses, so its link must never be written into these public files).

export const BOUNTY_RANGE = "A1:A1000"; // all of column A of a bounty sheet tab: every section, however many rows Discovery has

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

/** The Participants tab column for a challenge: G for 12, H for 11, ... R for 1. */
export function challengeColumn(n) {
    return String.fromCharCode("G".charCodeAt(0) + (12 - n));
}

/** An Apps Script web app link typed into Standing details, or "". */
export function scriptLink(value) {
    const link = String(value || "").trim();
    return /^https:\/\/script\.google(usercontent)?\.com\//.test(link) ? link : "";
}

/** The link with extra query parameters added. */
export function withParams(link, params) {
    return `${link}${link.includes("?") ? "&" : "?"}${new URLSearchParams(params)}`;
}

export function participantsSource(c) {
    const script = scriptLink(c.standing.trackerScriptUrl);
    const id = sheetId(c.standing.trackerUrl);
    const n = Number(c.number);
    if (!script && !id) return { need: "the Challenge Tracker helper link (Standing details)" };
    if (!c.year || !Number.isInteger(n) || n < 1 || n > 12) return { need: "the year and a challenge number from 1 to 12" };
    const col = challengeColumn(n);
    const where = `the ticks in column ${col} of the ${c.year} Participants tab`;
    if (script) return { url: withParams(script, { year: c.year, participants: n }), json: true, helper: "Tracker helper", where, n, col };
    // The header row comes back too, so the page can check that the column really is headed with this challenge number.
    const query = `select A, ${col} where ${col} = 'X' or ${col} = 'x' or A = 'WikiTree ID'`;
    return { url: csvUrl(id, `${c.year} Participants`, { query }), where, n, col };
}

/** The Apps Script on the bounty sheet (preferred: the sheet stays private), or the sheet itself if it is shared by link. */
export function bountySource(c) {
    const n = Number(c.number);
    if (!Number.isInteger(n) || n < 1 || n > 12) return { need: "a challenge number from 1 to 12" };
    const script = scriptLink(c.standing.bountyScriptUrl);
    const tab = bountyTabName(c.year, n);
    const where = `all three sections of tab ${tab} of the bounty sheet`;
    // The year goes along so a helper on a one-sheet-for-all-years layout can find the tab "<year>-<number>"; older helpers ignore it.
    if (script) return { url: withParams(script, { tab: n, ...(c.year ? { year: c.year } : {}) }), json: true, helper: "bounty sheet helper", where };
    const id = sheetId(c.standing.bountySheetUrl);
    if (!id) return { need: "the bounty sheet helper link (Standing details)" };
    return { url: csvUrl(id, tab, { range: BOUNTY_RANGE }), where };
}

/** Rows of a CSV text, each an array of values (quoted values may hold commas and doubled quotes). */
export function csvRows(csv) {
    const rows = [];
    for (const line of String(csv).split(/\r?\n/)) {
        if (!line.trim()) continue;
        const row = [];
        let value = "";
        let quoted = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (quoted) {
                if (ch === '"' && line[i + 1] === '"') (value += '"'), i++;
                else if (ch === '"') quoted = false;
                else value += ch;
            } else if (ch === '"') quoted = true;
            else if (ch === ",") row.push(value.trim()), (value = "");
            else value += ch;
        }
        row.push(value.trim());
        rows.push(row);
    }
    return rows;
}

/** First column of a CSV text. */
export function firstColumn(csv) {
    return csvRows(csv).map((r) => r[0] ?? "");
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
        return "Google would not share this sheet with the page: it is private. Add its helper link (the Apps Script web app: the Challenge Tracker helper or the bounty sheet helper) in Standing details, or paste the cells below.";
    if (status === "network")
        return "The page could not reach it. This only works on the WikiTree Apps server (apps.wikitree.com), not from a copy on your computer. You can paste the cells below instead.";
    return `It could not be read (${status}). You can paste the cells below instead.`;
}

const idKey = (id) => String(id).trim().replace(/ /g, "_").toLowerCase();

/** Sorts G2G sign-ups against the Tracker: already ticked for this challenge, on the tab but not ticked, or new. */
export function compareSignups(signups, ticked, roster) {
    const t = new Set(ticked.map(idKey));
    const r = new Set(roster.map(idKey));
    const out = { ticked: [], needsTick: [], newPeople: [] };
    for (const id of cleanIds(signups)) {
        if (t.has(idKey(id))) out.ticked.push(id);
        else if (r.has(idKey(id))) out.needsTick.push(id);
        else out.newPeople.push(id);
    }
    return out;
}

/** Reads the Tracker helper for this challenge's ticks and the whole tab's roster. Returns { ok, col, ticked, allIds } or { ok: false, message }. */
async function readRoster(c, fetchFn) {
    const src = participantsSource(c);
    if (src.need) return { ok: false, message: `Fill in ${src.need} first.` };
    if (!src.json) return { ok: false, message: "Checking against the Tracker needs the Challenge Tracker helper link (Standing details)." };
    let data;
    try {
        const res = await fetchFn(withParams(src.url, { roster: 1 }), { credentials: "omit" });
        data = JSON.parse(await res.text());
    } catch {
        return { ok: false, message: 'The Tracker helper did not answer as expected. Check that its link is the web app link (ending in /exec) and that it is deployed for "Anyone".' };
    }
    if (data.error) return { ok: false, message: `The Tracker helper says: ${data.error}` };
    if (data.heading !== String(src.n)) return { ok: false, message: headingProblem(c, src, data.heading) };
    if (!Array.isArray(data.allIds)) return { ok: false, message: "The Tracker helper is an older version. Paste the new tracker-helper.gs and deploy a new version (Manage deployments, edit, New version)." };
    return { ok: true, col: src.col, ticked: data.ids || [], allIds: data.allIds };
}

/** Reads the Tracker helper for the challenge's ticks and the tab's roster, then sorts the sign-ups. */
export async function checkSignups(signups, c, fetchFn) {
    const ids = cleanIds(signups);
    if (!ids.length) return { ok: false, message: "Paste the WikiTree IDs from the Challenge sign-ups bookmarklet first." };
    const roster = await readRoster(c, fetchFn);
    if (!roster.ok) return roster;
    return { ok: true, col: roster.col, ...compareSignups(ids, roster.ticked, roster.allIds) };
}

/** The rows of a WikiTree+ challenge Profiles report (Profiles.htm): each new profile, its creator, and whether WikiTree+ counts the creator as a participant.
 *  The report's HTML closes some cells with the wrong tag, so cells are split at their opening tags. */
export function profileRows(html) {
    const rows = [];
    for (const tr of String(html).split(/<tr\b/i).slice(1)) {
        const cells = tr.split(/<\/tr>/i)[0].split(/<t[dh]\b[^>]*>/i).slice(1).map((x) => x.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").trim());
        if (cells.length < 5 || cells[0] === "Profile") continue;
        const [profile, , , creator, participant] = cells;
        if (!/-\d+$/.test(creator)) continue;
        rows.push({ profile, creator, participant: participant.toLowerCase() === "yes" });
    }
    return rows;
}

/** The same rows from the Profiles tab copied as text (select all on the page, copy): one row per line, cells split by tabs. */
export function profileRowsFromText(text) {
    const rows = [];
    for (const line of String(text).split(/\r?\n/)) {
        const cells = line.split("\t").map((x) => x.trim());
        if (cells.length < 5 || cells[0] === "Profile") continue;
        const [profile, , , creator, participant] = cells;
        if (!/-\d+$/.test(creator) || !/^(yes|no)$/i.test(participant)) continue;
        rows.push({ profile, creator, participant: participant.toLowerCase() === "yes" });
    }
    return rows;
}

/** One entry per creator: { id, profiles, participant } (participant is false if WikiTree+ said "no" on any of their rows), most profiles first. */
export function profileCreators(rows) {
    const by = new Map();
    for (const r of rows) {
        const k = idKey(r.creator);
        const e = by.get(k) || { id: r.creator, profiles: 0, participant: true };
        e.profiles += 1;
        if (!r.participant) e.participant = false;
        by.set(k, e);
    }
    return [...by.values()].sort((a, b) => b.profiles - a.profiles || a.id.localeCompare(b.id));
}

/** Checks the Profiles tab of the Scoreboard: who is making profiles without being counted, and where each creator stands on the Tracker.
 *  The Tracker part is skipped (with a note) when the helper cannot be read, so the WikiTree+ part still helps. */
export async function checkProfiles(c, d, fetchFn, pasted = "") {
    let rows;
    if (String(pasted).trim()) {
        rows = profileRowsFromText(pasted);
        if (!rows.length) return { ok: false, message: "No rows found in what was pasted. On the Profiles tab, select everything (Cmd+A), copy (Cmd+C), and paste it here." };
    } else {
        let res;
        try {
            res = await fetchFn(d.profilesUrl, { credentials: "omit" });
        } catch (e) {
            const why = e && e.message ? ` (${e.message})` : "";
            return { ok: false, message: `WikiTree+ could not be read from this browser${why}. Open the Profiles tab from the link above, select everything (Cmd+A), copy (Cmd+C), paste it in the box, and check again.` };
        }
        if (res.status === 404) return { ok: false, message: "WikiTree+ has no Profiles tab for this challenge yet (it starts at the kick-off)." };
        if (!res.ok) return { ok: false, message: readProblem("plus", res.status) };
        rows = profileRows(await res.text());
    }
    const creators = profileCreators(rows);
    if (!creators.length) return { ok: false, message: "No new profiles on the Profiles tab yet." };
    const notCounted = creators.filter((x) => !x.participant).map((x) => x.id);
    const roster = await readRoster(c, fetchFn);
    const sorted = roster.ok ? compareSignups(creators.map((x) => x.id), roster.ticked, roster.allIds) : null;
    return { ok: true, creators, notCounted, col: roster.ok ? roster.col : null, trackerNote: roster.ok ? "" : roster.message, ...(sorted || { ticked: [], needsTick: [], newPeople: [] }) };
}

function headingProblem(c, source, heading) {
    const says = heading === undefined ? "" : ` (it says "${heading || ""}")`;
    return `Column ${source.col} of the ${c.year} Participants tab is not headed ${source.n}${says}, so the ticks could not be trusted. The kit expects columns G to R headed 12 down to 1.`;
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
    if (source.json) {
        let data;
        try {
            data = JSON.parse(text);
        } catch {
            return { ok: false, message: `The ${source.helper} did not answer as expected. Check that its link is the web app link (ending in /exec) and that it is deployed for "Anyone".` };
        }
        if (data.error) return { ok: false, message: `The ${source.helper} says: ${data.error}` };
        if (key === "participants" && data.heading !== String(source.n)) return { ok: false, message: headingProblem(c, source, data.heading) };
        return { ok: true, ids: cleanIds(data.ids || []), where: source.where };
    }
    if (/^\s*<!doctype html|^\s*<html/i.test(text)) return { ok: false, message: readProblem("sheet", "html") };
    if (key === "participants") {
        const rows = csvRows(text);
        const head = rows.find((r) => r[0] === "WikiTree ID");
        if (!head || head[1] !== String(source.n)) return { ok: false, message: headingProblem(c, source, head ? head[1] : undefined) };
        return { ok: true, ids: cleanIds(rows.filter((r) => r !== head).map((r) => r[0])), where: source.where };
    }
    return { ok: true, ids: cleanIds(firstColumn(text)), where: source.where };
}
