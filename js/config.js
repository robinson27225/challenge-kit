// Version and standing details. To release: change VERSION and RELEASED here, "version" in package.json,
// and add an entry to CHANGELOG.md (a test checks that the first two agree).
export const VERSION = "1.13.0";
export const RELEASED = "Released 10 December 2026";

export const APP_ID = "ChallengeKit";
export const ET = "America/New_York";

// Details that stay the same from month to month. They come from the real Challenge 12 pages and the
// checklist, and every one of them can be changed in the "Standing details" box on the page.
export const STANDING = {
    wtcAccount: "WikiTree-122",
    zoomId: "83430757286",
    discordServerId: "494893309152722955",
    // Addresses for the Cc line of the post-reveal email. Left empty on purpose: this file is uploaded to a public
    // server, so team members' personal addresses are typed into the page instead (kept in the browser only).
    revealCc: "",
    // The WikiTree Challenge bounty Google Sheet for the year (one tab per challenge). Typed into the page, not stored here.
    bountySheetUrl: "",
    // The WikiTree Challenge Tracker Google Sheet (participants for the Participants badge list). Typed into the page, never
    // stored here: anyone with its link can see participants' email addresses.
    trackerUrl: "",
    // The Challenge Tracker's Apps Script web app (the "Tracker helper"): it hands out only participant IDs by tick, the
    // guest's Calendar row, and a captain's name and email, so the Tracker can be shared with the team only. Typed into the
    // page; when it is filled in, the kit reads through it instead of the Tracker link.
    trackerScriptUrl: "",
    // The bounty sheet's Apps Script web app (the "bounty sheet helper"): it hands out the Brick Wall IDs and the after-reveal
    // Cc addresses, so the sheet stays private and the addresses stay out of these public files. Typed into the page.
    bountyScriptUrl: "",
};

// The unlock code the page asks for (see js/gate.js). Only a salted, slow hash is stored here, never the code. To change the
// code, ask Claude to make a new one: it replaces these three values, and every browser is asked again.
export const GATE = { salt: "d3c999ad5002901ed189b0d2dd8b6ad8", iterations: 300000, hash: "3382831e61d5983f073f227167ba9497fe051557973c00125e619007c755870d" };

// The challenge YouTube playlist for each year (the reveal and replay links carry it). A box on the page can override it.
export const PLAYLISTS = {
    2026: "PLEqK4ICkQWXT4Ko23lB2MKMx7AqZVU-d0",
    2027: "PLPnOe6e5b-Qg", // confirmed by Azure (8 Dec 2026): newer YouTube playlist IDs are shorter
};

// The challenge team. IDs are from the pages Azure pasted and her morning brief.
export const TEAM = [
    { name: "Azure Robinson", id: "Robinson-27225" },
    { name: "Eowyn Langholf", id: "Langholf-2" },
    { name: "Greg Clarke", id: "Clarke-11007" },
    { name: "Celia Marsh", id: "Marsh-9608" },
    { name: "Aleš Trtnik", id: "Trtnik-2" },
];

// Session length in minutes, from the WikiTree Events calendar (Zooms 30 minutes, reveal 1 hour).
export const SESSION_MINUTES = { kickoff: 30, chat: 30, wrap: 30, reveal: 60 };

// Default times (ET, 24 hour). The reveal is Thursday 1pm ET unless Azure picks the Wednesday 8pm option.
export const DEFAULT_TIMES = { kickoff: "12:00", chat: "12:00", wrap: "12:00", reveal: "13:00" };
export const REVEAL_OPTIONS = [
    { id: "thu", label: "Thursday 1pm ET (14 days after kick-off)", days: 14, time: "13:00" },
    { id: "wed", label: "Wednesday 8pm ET (13 days after kick-off)", days: 13, time: "20:00" },
];
