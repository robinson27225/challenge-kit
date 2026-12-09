// "Fill from the Challenge Tracker": the guest's email and social handles (the "<year> Calendar" tab, the row whose
// Profile ID is the guest), the captain's WikiTree ID when it is empty (the same row), the captain's name and email
// (the "WTC Captains" tab, or the year's Participants tab for a first-time captain), and the after-reveal Cc addresses
// (kept in the Apps Script on the bounty sheet, never in these public files). Only empty boxes are filled.
// The Tracker is read through its Apps Script (the "Tracker helper"), so it can stay shared with the team only; without the
// helper link, the old way (Google's CSV export of a sheet shared by link) is used.
import { sheetId, csvUrl, csvRows, scriptLink, withParams } from "./blocks/badge-lists.js";

// Calendar tab headers for each guest handle box (the kit has no Mastodon box).
const HANDLE_HEADERS = { facebook: "Facebook", x: "Twitter", instagram: "Instagram", threads: "Threads", bluesky: "BlueSky", linkedin: "LinkedIn", youtube: "YouTube" };

const quoteId = (id) => (/^[^"\\]+$/.test(id) ? `"${id}"` : null);

/** One header row plus matching rows, as objects keyed by the header text (trimmed). */
export function rowsByHeader(csv, isHeader) {
    const rows = csvRows(csv);
    const head = rows.find(isHeader);
    if (!head) return [];
    const keys = head.map((k) => k.trim());
    return rows.filter((r) => r !== head).map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] || "").trim()])));
}

/** Finds what can be filled. `fetchFn(url)` resolves to a fetch Response. Returns { fills: [[path, value]], notes: [] }. */
export async function trackerFills(c, fetchFn) {
    const fills = [];
    const notes = [];
    const helper = scriptLink(c.standing.trackerScriptUrl);
    const id = helper ? "" : sheetId(c.standing.trackerUrl);
    const read = async (url) => {
        const res = await fetchFn(url, { credentials: "omit" });
        if (!res.ok) throw new Error(String(res.status));
        const text = await res.text();
        if (/^\s*<!doctype html|^\s*<html/i.test(text)) throw new Error("private");
        return text;
    };
    if (!helper && !id) notes.push("Add the Challenge Tracker helper link in Standing details to fill the guest's and captain's details.");
    let captainId = c.captain.id.trim();
    if (helper && c.year) {
        const guestId = c.guest.id.trim();
        if (!guestId) notes.push("Fill in the guest's WikiTree ID first.");
        else {
            try {
                const data = JSON.parse(await read(withParams(helper, { year: c.year, guest: guestId, ...(captainId ? { captain: captainId } : {}) })));
                if (data.error) notes.push(`The Tracker helper says: ${data.error}`);
                if (data.guestNote) notes.push(data.guestNote);
                if (data.captainNote) notes.push(data.captainNote);
                const row = data.guest || {};
                if (row.Email) fills.push(["guest.email", row.Email]);
                for (const [key, header] of Object.entries(HANDLE_HEADERS)) if (row[header]) fills.push([`guest.handles.${key}`, row[header]]);
                if (row.Captain && !captainId) fills.push(["captain.id", row.Captain]);
                if (data.captain && data.captain.email) {
                    fills.push(["captain.email", data.captain.email]);
                    if (data.captain.name) fills.push(["captain.name", data.captain.name]);
                }
            } catch (e) {
                notes.push(`The Tracker helper could not be read (${e.message}). Check that its link is the web app link (ending in /exec) and that it is deployed for "Anyone".`);
            }
        }
    }
    if (id && c.year) {
        const guestId = quoteId(c.guest.id.trim());
        if (!guestId) notes.push("Fill in the guest's WikiTree ID first.");
        else {
            try {
                const csv = await read(csvUrl(id, `${c.year} Calendar`, { query: `select * where E = ${guestId} or A = 'Month'` }));
                const row = rowsByHeader(csv, (r) => r[0] === "Month")[0];
                if (!row) notes.push(`${c.guest.id} is not in the Profile ID column of the ${c.year} Calendar tab.`);
                else {
                    if (row.Email) fills.push(["guest.email", row.Email]);
                    for (const [key, header] of Object.entries(HANDLE_HEADERS)) if (row[header]) fills.push([`guest.handles.${key}`, row[header]]);
                    if (row.Captain && !captainId) {
                        captainId = row.Captain;
                        fills.push(["captain.id", row.Captain]);
                    }
                }
            } catch (e) {
                notes.push(`The ${c.year} Calendar tab could not be read (${e.message}).`);
            }
        }
        const capQ = captainId && quoteId(captainId);
        if (capQ) {
            try {
                let row = rowsByHeader(await read(csvUrl(id, "WTC Captains", { query: `select A, B, C where A = ${capQ} or A = 'WikiTree ID'` })), (r) => r[0] === "WikiTree ID")[0];
                if (row && row.Email) {
                    fills.push(["captain.email", row.Email]);
                    if (row.Name) fills.push(["captain.name", row.Name]);
                } else {
                    row = rowsByHeader(await read(csvUrl(id, `${c.year} Participants`, { query: `select A, C, F where A = ${capQ} or A = 'WikiTree ID'` })), (r) => r[0] === "WikiTree ID")[0];
                    if (row && row.Email) fills.push(["captain.email", row.Email]);
                    if (row && row.Name) fills.push(["captain.name", row.Name]);
                    if (!row || !row.Email) notes.push(`No email for ${captainId} in the WTC Captains tab or the ${c.year} Participants tab.`);
                }
            } catch (e) {
                notes.push(`The captain's email could not be read (${e.message}).`);
            }
        }
    }
    const script = scriptLink(c.standing.bountyScriptUrl);
    if (script) {
        try {
            const data = JSON.parse(await (await fetchFn(script, { credentials: "omit" })).text());
            if (data.revealCc) fills.push(["standing.revealCc", data.revealCc]);
        } catch {
            notes.push("The bounty sheet helper could not be read for the Cc addresses.");
        }
    } else if (!c.standing.revealCc.trim()) notes.push("Add the bounty sheet helper link in Standing details to fill the after-reveal Cc addresses.");
    return { fills, notes };
}
