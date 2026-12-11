// The page: a form on the left, one tab per ready-to-paste block on the right.
// Everything stays in this browser. The network calls are the read-only WikiTree lookup and, on the Badges tab when asked,
// reading the badge lists (the WikiTree+ Scoreboard and two Google Sheets; see js/blocks/badge-lists.js), and, with the
// "Fill from the Challenge Tracker" button, the guest's and captain's details (js/tracker.js).
import { VERSION, RELEASED, REVEAL_OPTIONS, APP_ID } from "./config.js";
import { derive } from "./derive.js";
import { loadGreatGrandparents } from "./ancestors.js";
import { holdAndNote, researchNoteBullet } from "./blocks/hold.js";
import { spacePage } from "./blocks/space.js";
import { calendarSection } from "./blocks/calendar.js";
import { g2gTitle, g2gBody, g2gAnswers, g2gFields, collabTitle, collabBody } from "./blocks/g2g.js";
import { guestEmail, captainRequestEmail } from "./blocks/emails.js";
import { postRevealEmail } from "./blocks/reveal-email.js";
import { leadersEmail } from "./blocks/leaders-email.js";
import { massEmail } from "./blocks/mass-email.js";
import { badgeList, EDIT_BADGES_URL } from "./blocks/badges.js";
import { readList, cleanIds, checkSignups, checkProfiles } from "./blocks/badge-lists.js";
import { zoomVideos } from "./blocks/zoom-videos.js";
import { socialImport } from "./blocks/social-import.js";
import { packFolder, packContents, readScoreboardPages } from "./blocks/pack.js";
import { trackerFills } from "./tracker.js";
import { gateEnabled, isUnlocked, checkCode, remember, forget } from "./gate.js";
import { discordStart, discordTeamThread, discordExtractCommand } from "./blocks/discord.js";
import { toHtml, toPlain, toElements } from "./richtext.js";
import { buildIcs, eventDetails } from "./blocks/ics.js";
import { buildChecklist, keyDates, checklistTsv } from "./checklist.js";
import { isValidISO, isThursday, weekdayName, parseTime, dayMon, timeLabel, inZone } from "./dates.js";
import { getPath, setPath, autoFill, load, save, exportText, importText, freshState } from "./state.js";
import { finishLogin, renderLogin } from "./login.js";

const api = window.WikiTreeAPI;
let state = load(window.localStorage);
let ancestors = null; // result of the last lookup
let activeTab = "ancestors";

// ------------------------------------------------------------------ small DOM helpers

function h(tag, props = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
        if (key === "class") el.className = value;
        else if (key === "text") el.textContent = value;
        else if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
        else if (value === true) el.setAttribute(key, "");
        else if (value !== false && value != null) el.setAttribute(key, value);
    }
    for (const kid of kids.flat(Infinity)) {
        if (kid == null || kid === false) continue;
        el.append(kid.nodeType ? kid : document.createTextNode(kid));
    }
    return el;
}

/** Text with `code` pieces shown in code style. */
const withCode = (text) => text.split("`").map((part, i) => (i % 2 ? h("code", { text: part }) : part));

function flash(button) {
    const label = button.dataset.label || button.textContent;
    button.dataset.label = label;
    button.textContent = "Copied";
    setTimeout(() => (button.textContent = label), 1500);
}

/** Copies formatted text (what a WYSIWYG editor such as G2G or Gmail keeps), with plain text as the fallback. */
async function copyRich(html, plain, preview, button) {
    try {
        if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
            await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([plain], { type: "text/plain" }) })]);
            return flash(button);
        }
    } catch {
        // fall through to selecting the preview
    }
    const range = document.createRange();
    range.selectNodeContents(preview);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    document.execCommand("copy");
    sel.removeAllRanges();
    flash(button);
}

async function copyText(text, button) {
    try {
        await navigator.clipboard.writeText(text);
    } catch {
        const area = h("textarea", { style: "position:fixed;opacity:0" });
        area.value = text;
        document.body.append(area);
        area.select();
        document.execCommand("copy");
        area.remove();
    }
    flash(button);
}

function download(filename, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = h("a", { href: url, download: filename });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ------------------------------------------------------------------ the form

const GROUPS = [
    {
        title: "Guest",
        fields: [
            { path: "guest.id", label: "Guest's WikiTree ID", type: "text", placeholder: "Surname-123", lookup: true, help: "Or paste the profile's web address." },
            { special: "tracker" },
            { path: "guest.name", label: "Guest's name", type: "text", help: "Filled from WikiTree when it can be read. A semi-private guest has to be typed." },
            { path: "guest.email", label: "Guest's email", type: "text", help: "For the To line of the guest emails. Filled from the Calendar tab of the Challenge Tracker." },
            { path: "guest.pronoun", label: "Pronoun for the G2G post", type: "select", options: [["they", "they / their"], ["she", "she / her"], ["he", "he / his"]], help: "Pick the one the guest uses." },
            { path: "guest.city", label: "Guest's city", type: "text", placeholder: "Hamburg", help: "For the guest's local times in the email." },
            { path: "guest.tz", label: "Guest's time zone", type: "text", placeholder: "Europe/Berlin", list: "ZoneList", help: "Use the form Europe/Berlin or America/Chicago." },
            { path: "guest.bio", label: "Guest bio (Space page)", type: "textarea", rows: 4, help: "The sentences after the guest's name, as the guest approved them (2 to 3 sentences, ending with where the guest lives)." },
            { path: "guest.intro", label: "Guest intro (G2G post and captain email)", type: "textarea", rows: 4, help: "What follows \"Up next is Name,\" and \"Our guest star is Name,\"." },
            { path: "guest.connections", label: "Where the connections reach", type: "text", placeholder: "Germany and the United States", help: "G2G line \"connections so far reach into ...\". Empty skips the sentence." },
            { path: "guest.notes", label: "Notes from the guest (one per line)", type: "textarea", rows: 3, help: "Goes under Notes from Guest Star on the Space page." },
            { path: "guest.thanks", label: "Thank the guest for (email)", type: "text", placeholder: "the profiles you've already added", help: "Finishes \"... and thank you for ...\". Empty gives a plain welcome." },
            { path: "guest.alreadyNoted", label: "Already noted for the Space page (email)", type: "text", help: "A sentence such as \"I've already noted that ...\". Optional." },
        ],
        more: {
            title: "Guest's social handles (for the email)",
            fields: [
                ["facebook", "Facebook"], ["x", "X/Twitter"], ["instagram", "Instagram"], ["threads", "Threads"], ["bluesky", "Bluesky"], ["linkedin", "LinkedIn"], ["youtube", "YouTube"],
            ].map(([key, label]) => ({ path: `guest.handles.${key}`, label, type: "text" })),
        },
    },
    {
        title: "Dates (all times ET)",
        fields: [
            { path: "start", label: "Kick-off date (a Thursday)", type: "date" },
            { special: "reveal" },
            { path: "number", label: "Challenge number", type: "text", help: "Usually the month number. Used in the page title, e.g. Challenge 12.", touch: "number" },
            { path: "year", label: "Challenge year", type: "text", touch: "year" },
        ],
        more: {
            title: "Session times (ET, 24 hour)",
            fields: [
                { path: "times.kickoff", label: "Kick-off", type: "time" },
                { path: "times.chat", label: "Weekend chat (Saturday)", type: "time" },
                { path: "times.wrap", label: "Wrap-up (next Thursday)", type: "time" },
                { path: "times.reveal", label: "Reveal", type: "time" },
            ],
        },
    },
    {
        title: "People and links",
        fields: [
            { path: "captain.name", label: "Team captain's name", type: "text" },
            { path: "captain.id", label: "Team captain's WikiTree ID", type: "text" },
            { path: "captain.email", label: "Team captain's email", type: "text", help: "Filled from the WTC Captains tab of the Challenge Tracker (or the Participants tab for a first-time captain)." },
            { path: "g2gId", label: "G2G registration post number", type: "text", placeholder: "2103482", help: "From the G2G address, once the registration post is published." },
            { path: "collabG2gId", label: "G2G collaboration post number (kick-off morning)", type: "text", help: "From the G2G address, once the collaboration post is published. The Space page, Discord message, and after-reveal email then link to it." },
            { path: "highlightsG2gId", label: "G2G Highlights post number", type: "text", help: "From the G2G address, once the Highlights post is published. Used for the Highlights social post's link." },
            { path: "discordChannelId", label: "Discord channel ID", type: "text" },
            { path: "revealYoutubeId", label: "Reveal YouTube video ID", type: "text", placeholder: "D2I1nFGgnxE", help: "The part after v= in the address." },
            { path: "kickoffReplayId", label: "Kick-off replay video ID (after the kick-off)", type: "text", help: "Replays are linked on the Space page only: each ID turns that Zoom line into its replay. The G2G post and Discord point to the Space page." },
            { path: "chatReplayId", label: "Weekend Chat replay video ID (after the chat)", type: "text" },
            { path: "wrapReplayId", label: "Wrap-up replay video ID (after the wrap-up)", type: "text" },
            { path: "greenRoomUrl", label: "Guest's green room link (StreamYard)", type: "text" },
            { path: "revealImagesUrl", label: "Reveal images link (Google Drive, shared with the guest after the reveal)", type: "text" },
        ],
        more: {
            title: "Team captain's social handles",
            fields: [
                ["facebook", "Facebook"], ["x", "X/Twitter"], ["instagram", "Instagram"], ["threads", "Threads"], ["bluesky", "Bluesky"], ["linkedin", "LinkedIn"], ["youtube", "YouTube"],
            ].map(([key, label]) => ({ path: `captain.handles.${key}`, label, type: "text" })),
        },
    },
    {
        title: "Discord",
        fields: [
            { path: "captain.discord", label: "Team captain's Discord name", type: "text", placeholder: "@name" },
            { path: "cc7Count", label: "Starting CC7 count", type: "text", help: "The number of profiles in the guest's CC7 (from the CC7 Views CSV)." },
            { path: "discordRegions", label: "Flags and region role line", type: "textarea", rows: 2, help: "As in the message, for example :flag_de: :flag_us: then @Germany on the next line." },
        ],
    },
    {
        title: "Challenge week results",
        fields: [
            { path: "mvp.id", label: "MVP's WikiTree ID", type: "text", placeholder: "Surname-123", help: "The MVP you picked with Claude. Saved with the kit file, and shown on the MVP badge card." },
            { path: "mvp.name", label: "MVP's name", type: "text" },
        ],
    },
    {
        title: "Space page extras",
        fields: [
            { path: "cc7Summary", label: "CC7 paragraph (captain email)", type: "textarea", rows: 4, help: "The starting CC7 size, where it reaches, and so on." },
            { path: "locations", label: "Locations list (Space page)", type: "textarea", rows: 4, help: "Paste the finished list; empty leaves a blank # line." },
            { path: "g2gTags", label: "Extra G2G tags (after challenges, wikitree_challenge, and announcements)", type: "text", help: "A place or surname, separated by spaces. Use underscores for spaces in a tag." },
            { path: "resourcesExtra", label: "Extra resources for the after-reveal email (one per line)", type: "textarea", rows: 4, help: "Guest-specific lines, such as a famous connection, a namesake, surname hubs, or a book. Links are written [text](address)." },
            { path: "firstOfYear", label: "First challenge of the year (shows the yearly setup in the checklist)", type: "checkbox" },
        ],
    },
    {
        title: "Standing details",
        details: true,
        fields: [
            { path: "standing.zoomId", label: "Challenge Zoom meeting ID", type: "text" },
            { path: "standing.wtcAccount", label: "Project account (profile manager, hold template)", type: "text" },
            { path: "standing.discordServerId", label: "Discord server ID", type: "text" },
            { path: "playlistId", label: "YouTube playlist ID (only to override)", type: "text", help: "Leave empty to use the playlist built in for the year (2026 and 2027)." },
            { path: "standing.bountySheetUrl", label: "Bounty sheet link (the WTC Bounty sheet)", type: "text", help: "Saved in this browser only. From 2027 one sheet holds every year, with a tab for each challenge named like 2027-1. For a challenge in an older year, paste that year's own sheet link (and its helper link below), whose tabs are numbered 1 to 12." },
            { path: "standing.trackerScriptUrl", label: "Challenge Tracker helper link (Apps Script web app, ending in /exec)", type: "text", help: "For the Participants badge list and the guest's and captain's details, while the Tracker stays shared with the team only. Saved in this browser only. Set up once (see the README)." },
            { path: "standing.trackerUrl", label: "Challenge Tracker link (old way, only while the Tracker is shared by link)", type: "text", help: "Used only when the helper link above is empty. Clear it once the helper works. Saved in this browser only, never in the uploaded files (the sheet holds email addresses)." },
            { path: "standing.bountyScriptUrl", label: "Bounty sheet helper link (Apps Script web app, ending in /exec)", type: "text", help: "Hands the kit the Brick Wall IDs and the after-reveal Cc addresses while the bounty sheet stays private. Saved in this browser only. Set up once a year (see the README)." },
            { path: "standing.revealCc", label: "Cc addresses for the after-reveal email", type: "text", help: "Greg, Celia, and Eowyn, separated by commas. Saved in this browser only, never in the uploaded files." },
        ],
    },
];

const inputs = new Map(); // path -> element

function fieldControl(def) {
    const id = `f-${def.path.replaceAll(".", "-")}`;
    const value = getPath(state.c, def.path);
    let control;
    if (def.type === "textarea") control = h("textarea", { class: "form-control", id, rows: def.rows || 3 });
    else if (def.type === "select") control = h("select", { class: "form-select", id }, def.options.map(([v, label]) => h("option", { value: v, text: label })));
    else if (def.type === "checkbox") control = h("input", { class: "form-check-input", type: "checkbox", id });
    else control = h("input", { class: "form-control", type: def.type, id, placeholder: def.placeholder || false, list: def.list || false });
    if (def.type === "checkbox") control.checked = Boolean(value);
    else control.value = value ?? "";
    inputs.set(def.path, control);
    const onChange = () => {
        const v = def.type === "checkbox" ? control.checked : control.value;
        setPath(state.c, def.path, v);
        if (def.touch) state.touched[def.touch] = true;
        if (def.path === "start") autoFill(state);
        afterChange(def.path === "start");
    };
    control.addEventListener(def.type === "checkbox" || def.type === "select" ? "change" : "input", onChange);
    if (def.type === "checkbox") {
        return h("div", { class: "form-check mb-2" }, control, h("label", { class: "form-check-label", for: id, text: def.label }));
    }
    const lookup = def.lookup
        ? h("div", { class: "input-group" }, control, h("button", { type: "button", class: "btn btn-primary", id: "LookUp", onclick: runLookup }, "Look up"))
        : control;
    return h("div", { class: "mb-3" }, h("label", { class: "form-label", for: id, text: def.label }), lookup, def.help ? h("div", { class: "form-text", text: def.help }) : null);
}

function revealControl() {
    const radios = [...REVEAL_OPTIONS.map((o) => [o.id, o.label]), ["custom", "Another date (set it below)"]].map(([value, label]) => {
        const id = `reveal-${value}`;
        const input = h("input", { class: "form-check-input", type: "radio", name: "revealChoice", id, value });
        input.checked = state.c.revealChoice === value;
        input.addEventListener("change", () => {
            state.c.revealChoice = value;
            autoFill(state);
            afterChange(true);
        });
        return h("div", { class: "form-check" }, input, h("label", { class: "form-check-label", for: id, text: label }));
    });
    const date = h("input", { class: "form-control mt-2", type: "date", id: "f-revealDate", "aria-label": "Reveal date" });
    date.value = state.c.revealDate;
    inputs.set("revealDate", date);
    date.addEventListener("input", () => {
        state.c.revealDate = date.value;
        state.c.revealChoice = "custom";
        document.querySelector("#reveal-custom").checked = true;
        afterChange(false);
    });
    return h("div", { class: "mb-3" }, h("div", { class: "form-label", text: "Reveal" }), radios, date);
}

/** "Fill from the Challenge Tracker": fills the empty boxes only, then says what it did. */
function trackerControl() {
    const status = h("div", { class: "form-text", "aria-live": "polite" });
    const button = h("button", { type: "button", class: "btn btn-secondary btn-sm" }, "Fill from the Challenge Tracker");
    button.addEventListener("click", async () => {
        button.disabled = true;
        status.textContent = "Reading the Challenge Tracker...";
        const { fills, notes } = await trackerFills(state.c, (url, opts) => window.fetch(url, opts));
        const filled = [];
        const kept = [];
        for (const [path, value] of fills) {
            const now = String(getPath(state.c, path) ?? "").trim();
            if (!now) {
                setPath(state.c, path, value);
                filled.push(path);
            } else if (now !== value) kept.push(path);
        }
        syncInputs();
        afterChange(false);
        button.disabled = false;
        const label = (p) => ({ "guest.email": "guest's email", "captain.email": "captain's email", "captain.id": "captain's WikiTree ID", "captain.name": "captain's name", "standing.revealCc": "after-reveal Cc" })[p] || (p.startsWith("guest.handles.") ? `guest's ${p.split(".").pop()}` : p);
        status.textContent = "";
        status.append(h("div", {},
            h("div", { text: filled.length ? `Filled: ${filled.map(label).join(", ")}.` : "Nothing new to fill." }),
            kept.length ? h("div", { text: `Left as you typed (the Tracker has something different): ${kept.map(label).join(", ")}.` }) : null,
            notes.map((n) => h("div", { text: n })),
        ));
    });
    return h("div", { class: "mb-3" }, button, status);
}

function buildForm() {
    const form = document.querySelector("#Form");
    form.textContent = "";
    inputs.clear();
    const zones = h("datalist", { id: "ZoneList" }, ["Europe/London", "Europe/Berlin", "Europe/Paris", "Europe/Amsterdam", "Europe/Stockholm", "Europe/Warsaw", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Toronto", "Australia/Sydney", "Australia/Perth", "Pacific/Auckland", "Africa/Johannesburg"].map((z) => h("option", { value: z })));
    form.append(zones);
    for (const group of GROUPS) {
        const body = group.fields.map((def) => (def.special === "reveal" ? revealControl() : def.special === "tracker" ? trackerControl() : fieldControl(def)));
        if (group.more) body.push(h("details", { class: "mb-2" }, h("summary", { class: "form-label", text: group.more.title }), h("div", { class: "pt-2" }, group.more.fields.map(fieldControl))));
        form.append(group.details ? h("details", { class: "form-group-box" }, h("summary", { text: group.title }), body) : h("fieldset", { class: "form-group-box" }, h("legend", { text: group.title }), body));
    }
}

/** After autoFill changes year, number, or the reveal, show the new values in their boxes. */
function syncInputs() {
    for (const [path, el] of inputs) {
        if (document.activeElement === el) continue;
        const v = path === "revealDate" ? state.c.revealDate : getPath(state.c, path);
        if (el.type === "checkbox") el.checked = Boolean(v);
        else if (el.value !== (v ?? "")) el.value = v ?? "";
    }
    for (const o of [...REVEAL_OPTIONS.map((x) => x.id), "custom"]) {
        const radio = document.querySelector(`#reveal-${o}`);
        if (radio) radio.checked = state.c.revealChoice === o;
    }
}

let timer;
function afterChange(needSync) {
    if (needSync) syncInputs();
    clearTimeout(timer);
    timer = setTimeout(() => {
        save(window.localStorage, state);
        renderStatus();
        renderTab();
    }, 120);
}

// ------------------------------------------------------------------ checking the basics

const validZone = (tz) => {
    try {
        new Intl.DateTimeFormat("en-US", { timeZone: tz });
        return true;
    } catch {
        return false;
    }
};

function basics() {
    const c = state.c;
    const missing = [];
    const warnings = [];
    if (!isValidISO(c.start)) missing.push("the kick-off date");
    else if (!isThursday(c.start)) warnings.push(`The kick-off date is a ${weekdayName(c.start)}. Challenges start on a Thursday, so check it.`);
    if (!isValidISO(c.revealDate)) missing.push("the reveal date");
    for (const [key, label] of [["kickoff", "kick-off"], ["chat", "weekend chat"], ["wrap", "wrap-up"], ["reveal", "reveal"]]) {
        try {
            parseTime(c.times[key]);
        } catch {
            missing.push(`the ${label} time`);
        }
    }
    if (!c.year.trim()) missing.push("the challenge year");
    if (!c.number.trim()) missing.push("the challenge number");
    if (!c.guest.id.trim()) missing.push("the guest's WikiTree ID");
    if (c.guest.tz && !validZone(c.guest.tz)) warnings.push(`"${c.guest.tz}" is not a time zone the page knows (try Europe/Berlin). Guest local times are left out until it is fixed.`);
    return { missing, warnings };
}

function currentDerived() {
    const { missing } = basics();
    if (missing.length) return { missing };
    const copy = JSON.parse(JSON.stringify(state.c));
    if (copy.guest.tz && !validZone(copy.guest.tz)) copy.guest.tz = "";
    return { c: copy, d: derive(copy) };
}

function renderStatus() {
    const box = document.querySelector("#Status");
    box.textContent = "";
    for (const w of basics().warnings) box.append(h("div", { class: "status alert alert-warning", role: "alert", text: w }));
}

// ------------------------------------------------------------------ blocks

function notesList(notes) {
    return notes && notes.length ? [h("p", { class: "notes-title", text: "Check before pasting" }), h("ul", { class: "notes" }, notes.map((n) => h("li", { text: n })))] : [];
}

function blockCard(title, out, extra = []) {
    const area = h("textarea", { class: "form-control block-text", readonly: true, rows: Math.min(Math.max(out.text.split("\n").length + 1, 3), 22), "aria-label": title });
    area.value = out.text;
    const copy = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyText(out.text, copy) }, "Copy");
    return h("div", { class: "block" }, h("div", { class: "block-head" }, h("h3", { text: title }), h("div", { class: "d-flex gap-2" }, extra, copy)), area, notesList(out.notes));
}

function richCard(title, out, extra = []) {
    const source = out.body ?? out.text; // an email's header lines (To, Subject) are shown above the body, not copied with it
    const html = toHtml(source);
    const plain = toPlain(source);
    const preview = h("div", { class: "rich-preview" }, toElements(source));
    const copy = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyRich(html, plain, preview, copy) }, "Copy formatted");
    const headers = out.headers ? h("div", { class: "mail-headers" }, out.headers.map(([k, v]) => h("div", {}, h("b", { text: `${k}: ` }), v))) : null;
    return h("div", { class: "block" }, h("div", { class: "block-head" }, h("h3", { text: title }), h("div", { class: "d-flex gap-2" }, extra, copy)), headers, preview, notesList(out.notes));
}

/** The mass email: shown as people will see it, copied as the Message file of the Mass Mail script. */
function massEmailCard(c, d) {
    const out = massEmail(c, d);
    const copy = h("button", { type: "button", class: "btn btn-primary btn-sm", onclick: () => copyText(out.script, copy) }, "Copy for the script");
    return h("div", { class: "block" }, h("div", { class: "block-head" }, h("h3", { text: "Previous participants: mass email" }), copy),
        h("div", { class: "mail-headers" }, h("b", { text: "Subject: " }), out.subject), h("div", { class: "rich-preview" }, toElements(out.body)), notesList(out.notes));
}

const needMessage = (missing) => h("div", { class: "alert alert-info" }, `To make this text, fill in: ${missing.join(", ")}.`);
const needSlots = () => h("div", { class: "alert alert-info" }, "Look up the guest first (the Look up button next to the WikiTree ID). The great-grandparents come from WikiTree.");

function renderAncestors() {
    const wrap = h("div");
    wrap.append(h("p", { text: "Read from WikiTree, three generations up from the guest. Log in with the Apps button (top right) if you can see profiles that are private to the public." }));
    if (!ancestors) return [wrap, h("p", { class: "text-muted", text: "Nothing looked up yet." })];
    if (ancestors.loading) return [wrap, h("p", { text: "Looking up..." })];
    if (!ancestors.ok) return [wrap, h("div", { class: "alert alert-danger", role: "alert", text: ancestors.message })];
    const rows = ancestors.slots.map((s) =>
        h("tr", {}, h("td", { text: s.n }), h("td", { text: s.label }),
            h("td", { class: s.status === "ok" ? "slot-ok" : "slot-bad", text: s.status === "ok" ? s.full : { missing: "No profile on WikiTree", private: "Private or not readable", living: "Living, left out" }[s.status] }),
            h("td", {}, s.status === "ok" ? h("a", { href: `https://www.wikitree.com/wiki/${s.wtid}`, target: "_blank", rel: "noopener", text: s.wtid }) : ""))
    );
    wrap.append(h("table", { class: "table table-sm" }, h("thead", {}, h("tr", {}, ["#", "Relationship", "Name", "WikiTree ID"].map((t) => h("th", { text: t })))), h("tbody", {}, rows)));
    const g = ancestors.guest;
    wrap.append(h("p", {}, h("a", { class: "btn btn-secondary btn-sm", href: `https://www.wikitree.com/apps/${g.wtid}#name=${g.wtid}&view=cc7`, target: "_blank", rel: "noopener", text: "Open the CC7 Views app" }), " Use its CSV button for the CC7 file (starting CC7 count, locations, and where the connections reach)."));
    wrap.append(h("p", { class: "form-text", text: g.nameReadable ? `Guest: ${g.name} (${g.wtid}).` : `Guest: ${g.wtid}. WikiTree does not show this profile's name to the public, so type the name in the form.` }));
    const okIds = ancestors.slots.filter((s) => s.status === "ok").map((s) => s.wtid);
    if (okIds.length) {
        const tabNo = derive(state.c).bountyTab || "N";
        wrap.append(blockCard("IDs for the bounty sheet (Connection column)", {
            text: okIds.join("\n"),
            notes: [`Paste into the Connection column (C) under Connection Bounties on tab ${tabNo} of the bounty sheet. The Profile column fills itself. Leave the participant ID column empty until someone wins a bounty.`, "Points: 15 for a connection, 25 for a brick wall, 10 for an interesting find, only on rows that have a participant ID."],
        }));
    }
    if (ancestors.problems.length) {
        wrap.append(h("div", { class: "alert alert-warning" }, h("strong", { text: "Not included in any text: " }), h("ul", { class: "mb-0" }, ancestors.problems.map((p) => h("li", { text: p })))));
    } else wrap.append(h("div", { class: "alert alert-success", text: "All eight great-grandparents were read." }));
    return wrap;
}

function renderHold(c, d) {
    if (!ancestors || !ancestors.ok) return needSlots();
    const both = holdAndNote(c, d);
    const note = researchNoteBullet(c, d);
    const noteBtn = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyText(note.text, noteBtn) }, "Copy note only");
    const rows = ancestors.slots.map((s) =>
        h("tr", {}, h("td", { text: s.label }),
            s.status === "ok" ? [h("td", { text: s.full }), h("td", {}, h("a", { href: `https://www.wikitree.com/wiki/${s.wtid}`, target: "_blank", rel: "noopener", text: s.wtid }))] : [h("td", { class: "slot-bad", colspan: 2, text: ancestors.problems.find((p) => p.startsWith(s.label)) })]));
    return [
        h("p", { text: "The same text goes on each of the eight profiles: the template at the top, and the bullet under Research Notes. WikiTree adds the signature (~~~~) when you save." }),
        blockCard("Hold template and research note", both, [noteBtn]),
        h("table", { class: "table table-sm" }, h("thead", {}, h("tr", {}, ["Relationship", "Name", "Profile"].map((t) => h("th", { text: t })))), h("tbody", {}, rows)),
    ];
}

function renderG2g(c, d) {
    const slots = ancestors && ancestors.ok ? ancestors.slots : [];
    const answers = g2gAnswers(slots).map((a) =>
        a.text ? richCard(`Answer ${a.n}: ${a.slot.label}`, { text: a.text, notes: [] }) : h("div", { class: "block" }, h("h3", { text: `Answer ${a.n}: ${a.slot.label}` }), h("p", { class: "mb-0 slot-bad", text: a.notes[0] }))
    );
    const fields = g2gFields(c, d);
    return [
        h("h3", { class: "h5", text: "1. Registration post (the Monday about a month before kick-off)" }),
        h("p", { class: "form-text", text: "People sign up by answering it, all through the challenge week. Close it after the Highlights post." }),
        blockCard("Title", g2gTitle(c, d)),
        richCard("Post text", g2gBody(c, d)),
        blockCard("Field: WikiTree ID/URL (if this relates to a person or free-space profile)", fields.profile),
        blockCard("Field: Surnames/Tags", fields.tags),
        h("h3", { class: "h5 mt-4", text: "2. Collaboration post (kick-off morning, before the Zoom)" }),
        h("p", { class: "form-text", text: "Holds the eight great-grandparents as answers; the week's research happens here. Close it after the Highlights post." }),
        blockCard("Title", collabTitle(c, d)),
        richCard("Post text", collabBody(c, d)),
        blockCard("Field: WikiTree ID/URL (if this relates to a person or free-space profile)", fields.profile),
        blockCard("Field: Surnames/Tags", fields.tags),
        h("h3", { class: "h5 mt-4", text: "Answers to add to the collaboration post" }),
        h("p", { class: "form-text", text: "Each answer is the name as a link. Type the number (1. to 8.) in front of it yourself." }),
        slots.length ? answers : needSlots(),
    ];
}

function renderIcs(c, d) {
    const ics = buildIcs(c, d);
    const rows = eventDetails(c, d).map((e) => {
        const text = `${e.title}\n${e.session.iso} ${e.session.etLabel} (${e.session.utc})\n${e.session.minutes} minutes\nLocation: ${e.location}\nDescription: ${e.description}`;
        const btn = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyText(text, btn) }, "Copy details");
        return h("tr", {}, h("td", { text: e.title }), h("td", { text: `${dayMon(e.session.iso)}, ${e.session.etLabel} (${e.session.utc})` }), h("td", { text: `${e.session.minutes} min` }), h("td", { class: "text-break", text: e.location || "[missing]" }), h("td", {}, btn));
    });
    const file = `wikitree-challenge-${c.year}-${d.number}.ics`;
    const button = h("button", { type: "button", class: "btn btn-primary", onclick: () => download(file, ics.text, "text/calendar") }, `Download ${file}`);
    return [
        h("p", { text: "Four events for the WikiTree Events Google Calendar, in the same form as the events already there. Importing adds events to a calendar, so you do that yourself." }),
        h("table", { class: "table table-sm" }, h("thead", {}, h("tr", {}, ["Title", "When", "Length", "Location", ""].map((t) => h("th", { text: t })))), h("tbody", {}, rows)),
        h("div", { class: "mb-3" }, button),
        notesList(ics.notes),
        blockCard("File contents", { text: ics.text.replace(/\r\n/g, "\n"), notes: [] }),
    ];
}

function renderSocial(c, d) {
    const out = socialImport(c, d);
    const when = (iso) => {
        const ms = Date.parse(iso);
        const et = inZone(ms, "America/New_York");
        const pt = inZone(ms, "America/Los_Angeles");
        return `${dayMon(pt.iso)}, ${timeLabel(pt.time)} PT (${timeLabel(et.time)} ET)`;
    };
    const rows = out.file.posts.map((p) => h("tr", {}, h("td", { text: p.label }), h("td", { text: when(p.at) }), h("td", { text: p.values.g2g ? `G2G ${p.values.g2g}` : p.stage === "reveal" ? "YouTube" : "no G2G number yet" })));
    const button = h("button", { type: "button", class: "btn btn-primary", onclick: () => download(out.fileName, out.text, "application/json") }, `Download ${out.fileName}`);
    return [
        h("p", { text: "The ten challenge posts use your WTC_ templates in the Social Scheduler. This file holds only what fills their blanks (week, dates, guest, G2G post numbers, the reveal time and YouTube ID) and when each post goes out. In the Scheduler, open Queue, then Import a challenge, and choose this file and the pictures from the challenge pack folder. Nothing is sent from here." }),
        h("table", { class: "table table-sm" }, h("thead", {}, h("tr", {}, ["Post", "Goes out", "Link"].map((t) => h("th", { text: t })))), h("tbody", {}, rows)),
        h("div", { class: "mb-3" }, button),
        notesList(out.notes),
        blockCard("File contents", { text: out.text, notes: [] }),
    ];
}

function renderChecklist(c, d) {
    const sections = buildChecklist(c, d);
    const total = sections.reduce((n, s) => n + s.items.length, 0);
    const done = sections.reduce((n, s) => n + s.items.filter((i) => state.checked[i.id]).length, 0);
    const tsvOut = () => checklistTsv(c, d, state.checked);
    const sheetBtn = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyText(tsvOut(), sheetBtn) }, "Copy for Google Sheet");
    const dates = keyDates(c, d).map((k) => h("div", {}, h("b", { text: `${k.label}: ` }), k.text));
    const out = [
        h("div", { class: "d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2" }, h("strong", { id: "Progress", text: `${done} of ${total} done` }), sheetBtn),
        h("div", { class: "key-dates mb-3" }, dates),
        h("p", { class: "form-text", text: "Boxes are saved in this browser only. Use Save to file (top left) to keep a copy or move to another computer. To let the Morning Brief see progress, paste the sheet rows into a tab of your Google Sheet; items with no date in your list stay undated." }),
    ];
    for (const s of sections) {
        out.push(h("section", { class: "check-section" }, h("h3", { text: `${s.id}. ${s.title}` }), s.note ? h("p", { class: "note", text: s.note }) : null,
            s.items.map((it, index) => {
                const heading = it.group && it.group !== (s.items[index - 1] || {}).group ? h("h4", { class: "check-group", text: it.group }) : null;
                const box = h("input", { class: "form-check-input mt-0", type: "checkbox", id: `chk-${it.id}` });
                box.checked = Boolean(state.checked[it.id]);
                const row = h("div", { class: `check-item${box.checked ? " done" : ""}` }, box,
                    h("label", { class: "check-text", for: box.id }, withCode(it.text), it.tab ? [" ", h("a", { href: "#", onclick: (e) => (e.preventDefault(), switchTab(it.tab)), text: "(open the text)" })] : null,
                        it.href ? [" ", h("a", { href: it.href, target: "_blank", rel: "noopener", text: it.hrefText || "(open)" })] : null),
                    h("span", { class: "check-due", text: it.dueLabel ? `${it.dueLabel}` : it.due ? dayMon(it.due) : "" }));
                box.addEventListener("change", () => {
                    if (box.checked) state.checked[it.id] = true;
                    else delete state.checked[it.id];
                    row.classList.toggle("done", box.checked);
                    save(window.localStorage, state);
                    const n = sections.reduce((count, sec) => count + sec.items.filter((i) => state.checked[i.id]).length, 0);
                    document.querySelector("#Progress").textContent = `${n} of ${total} done`;
                });
                return [heading, row];
            })));
    }
    return out;
}

// Lists read or pasted on the Badges tab, kept while the page is open (key: badge, year, and challenge number).
const badgeLists = new Map();

/** The "Get the list" panel under a badge card: reads the IDs, shows them, and copies them one per line (the form Edit Badges takes). */
function listPanel(b, c, d) {
    const cacheKey = `${b.key}|${c.year}|${c.number}`;
    const saved = badgeLists.get(cacheKey) || { ids: [], rows: null, message: "", where: "", pasted: "" };
    badgeLists.set(cacheKey, saved);
    const getLabel = { participants: "Get the list from the Challenge Tracker", bounty: "Get the list from the bounty sheet", winners: "Get the top five from the Scoreboard" }[b.key];
    const pasteHelp = {
        participants: `Or paste column A of the ${c.year} Participants tab (the rows for challenge ${d.number}):`,
        bounty: `Or paste column A of tab ${d.bountyTab} of the bounty sheet (the Connection, Brick Wall, and Discovery sections):`,
        winners: "Or paste the top five names from the Scoreboard (with their WikiTree IDs):",
    }[b.key];
    const paste = h("textarea", { class: "form-control form-control-sm", rows: 3, "aria-label": pasteHelp });
    paste.value = saved.pasted;
    const details = h("details", { class: "mt-2" }, h("summary", { class: "form-text", text: "Paste the cells instead" }), h("p", { class: "form-text mb-1", text: pasteHelp }), paste);
    const out = h("div");
    const draw = () => {
        out.textContent = "";
        if (saved.message) out.append(h("div", { class: "alert alert-warning py-2 mt-2 mb-0", role: "alert", text: saved.message }));
        if (!saved.ids.length) return;
        const lines = saved.ids.join("\n");
        const area = h("textarea", { class: "form-control form-control-sm mt-2", readonly: true, rows: Math.min(saved.ids.length + 1, 12), "aria-label": `${b.title} WikiTree IDs` });
        area.value = lines;
        const perLine = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyText(lines, perLine) }, "Copy IDs, one per line");
        const count = `${saved.ids.length} ${saved.ids.length === 1 ? "person" : "people"}${saved.where ? `, from ${saved.where}` : ""}`;
        out.append(h("div", { class: "d-flex flex-wrap align-items-center gap-2 mt-2" }, h("b", { text: count }), perLine));
        if (saved.rows) out.append(h("ol", { class: "form-text mb-0 mt-1" }, saved.rows.map((r) => h("li", { value: r.place, text: `${r.name} (${r.id}), ${r.total} points` }))));
        out.append(area);
    };
    const get = h("button", { type: "button", class: "btn btn-primary btn-sm" }, getLabel);
    get.addEventListener("click", async () => {
        get.disabled = true;
        get.textContent = "Reading...";
        const result = await readList(b.key, c, d, (url, opts) => window.fetch(url, opts));
        Object.assign(saved, { ids: result.ok ? result.ids : [], rows: result.rows || null, where: result.where || "", message: result.ok ? (result.ids.length ? "" : "The list is empty.") : result.message });
        get.disabled = false;
        get.textContent = getLabel;
        if (!result.ok) details.open = true;
        draw();
    });
    paste.addEventListener("input", () => {
        saved.pasted = paste.value;
        Object.assign(saved, { ids: cleanIds([paste.value]), rows: null, where: "the cells you pasted", message: "" });
        draw();
    });
    draw();
    return h("div", { class: "id-list mt-3 pt-3 border-top" }, h("h4", { class: "check-group mt-0", text: `${b.title}: the WikiTree IDs` }), get, details, out);
}

const signupState = new Map();
const profilesState = new Map();

/** A titled list of WikiTree IDs with a Copy button (used by the sign-ups and Profiles tab checks). */
function idGroup(title, ids, help) {
    if (!ids.length) return h("p", { class: "form-text mb-1", text: `${title}: none.` });
    const lines = ids.join("\n");
    const btn = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyText(lines, btn) }, "Copy IDs, one per line");
    const area = h("textarea", { class: "form-control form-control-sm mt-1", readonly: true, rows: Math.min(ids.length + 1, 10), "aria-label": title });
    area.value = lines;
    return h("div", { class: "mt-2" }, h("div", { class: "d-flex flex-wrap align-items-center gap-2" }, h("b", { text: `${title}: ${ids.length}` }), btn), h("div", { class: "form-text", text: help }), area);
}

/** "Check the Profiles tab": who is making profiles on WikiTree+ without being counted or ticked. Reads only; Azure makes the changes. */
function profilesPanel(c, d) {
    const key = `${c.year}|${c.number}`;
    const saved = profilesState.get(key) || { pasted: "", result: null };
    profilesState.set(key, saved);
    const paste = h("textarea", { class: "form-control form-control-sm mt-2", rows: 3, placeholder: "Only if the button cannot read WikiTree+: paste the Profiles tab here (select all on that page, copy)", "aria-label": "The Profiles tab, pasted" });
    paste.value = saved.pasted;
    paste.addEventListener("input", () => {
        saved.pasted = paste.value;
        saved.result = null;
        draw();
    });
    const out = h("div");
    const draw = () => {
        out.textContent = "";
        const r = saved.result;
        if (!r) return;
        if (!r.ok) return out.append(h("div", { class: "alert alert-warning py-2 mt-2 mb-0", role: "alert", text: r.message }));
        const tab = `the ${c.year} Participants tab`;
        const counts = r.creators.map((x) => `${x.id} (${x.profiles}${x.participant ? "" : ", not counted"})`).join(", ");
        out.append(
            h("p", { class: "form-text mt-2 mb-1", text: `${r.creators.length} people have made new profiles (how many each): ${counts}.` }),
            idGroup("Not counted by WikiTree+", r.notCounted, "WikiTree+ says \"no\" under Participant. Give them the participant badge, then press Import users on the WikiTree+ Team page."),
            ...(r.col
                ? [
                      idGroup("Not on the Tracker: add a row", r.newPeople, `Not on ${tab} yet. Add a row for each (name, role, and email by hand) with an X in column ${r.col}.`),
                      idGroup(`On the Tracker: add an X in column ${r.col}`, r.needsTick, `Already on ${tab}, not yet ticked for challenge ${d.number}.`),
                  ]
                : [h("div", { class: "alert alert-secondary py-2 mt-2 mb-0", text: `The Tracker was not checked: ${r.trackerNote}` })]),
        );
    };
    const check = h("button", { type: "button", class: "btn btn-primary btn-sm mt-1" }, "Check the Profiles tab");
    check.addEventListener("click", async () => {
        check.disabled = true;
        check.textContent = "Checking...";
        saved.result = await checkProfiles(c, d, (url, opts) => window.fetch(url, opts), paste.value);
        check.disabled = false;
        check.textContent = "Check the Profiles tab";
        draw();
    });
    draw();
    return h(
        "section",
        { class: "card mb-3" },
        h(
            "div",
            { class: "card-body" },
            h("h3", { class: "h5", text: "Profiles tab of the Scoreboard" }),
            h("p", { class: "form-text" }, "Lists everyone making new profiles for challenge ", String(d.number), " who WikiTree+ does not count yet, or who is not ticked on the Tracker. ", h("a", { href: d.profilesUrl, target: "_blank", rel: "noopener" }, "Open the Profiles tab"), ". The kit only reads; you add the rows, X's, and badges, then press Import users on the ", h("a", { href: "https://plus.wikitree.com/team.htm", target: "_blank", rel: "noopener" }, "WikiTree+ Team page"), "."),
            paste,
            check,
            out,
        ),
    );
}

/** "Sign-ups from the G2G post": paste the bookmarklet's list, check it against the Tracker through the helper. */
function signupsPanel(c, d) {
    const key = `${c.year}|${c.number}`;
    const saved = signupState.get(key) || { pasted: "", result: null };
    signupState.set(key, saved);
    const paste = h("textarea", { class: "form-control form-control-sm", rows: 4, "aria-label": "WikiTree IDs of the people who signed up" });
    paste.value = saved.pasted;
    paste.addEventListener("input", () => {
        saved.pasted = paste.value;
        saved.result = null;
        draw();
    });
    const out = h("div");
    const draw = () => {
        out.textContent = "";
        const r = saved.result;
        if (!r) return;
        if (!r.ok) return out.append(h("div", { class: "alert alert-warning py-2 mt-2 mb-0", role: "alert", text: r.message }));
        const tab = `the ${c.year} Participants tab`;
        out.append(
            idGroup("New: add a row", r.newPeople, `Not on ${tab} yet. Add a row for each (name, role, and email by hand) with an X in column ${r.col}.`),
            idGroup(`On the tab: add an X in column ${r.col}`, r.needsTick, `Already on ${tab}, not yet ticked for challenge ${d.number}.`),
            idGroup("Already ticked", r.ticked, "Nothing to do."),
        );
    };
    const check = h("button", { type: "button", class: "btn btn-primary btn-sm mt-2" }, "Check against the Challenge Tracker");
    check.addEventListener("click", async () => {
        check.disabled = true;
        check.textContent = "Checking...";
        saved.result = await checkSignups([paste.value], c, (url, opts) => window.fetch(url, opts));
        check.disabled = false;
        check.textContent = "Check against the Challenge Tracker";
        draw();
    });
    draw();
    return h(
        "section",
        { class: "card mb-3" },
        h(
            "div",
            { class: "card-body" },
            h("h3", { class: "h5", text: "Sign-ups from the G2G post" }),
            h("p", { class: "form-text", text: `On the G2G registration post, click the "Challenge sign-ups" bookmark and copy its list (do it again after the week for late sign-ups). Paste it here to see who is new and who needs an X for challenge ${d.number}. The kit only reads the Tracker; you make the changes.` }),
            paste,
            check,
            out,
        ),
    );
}

function renderBadges(c, d) {
    const cards = badgeList(c, d).map((b) => {
        const open = h("a", { class: "btn btn-secondary btn-sm", href: EDIT_BADGES_URL, target: "_blank", rel: "noopener", text: "Edit Badges page" });
        const nameButton = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyText(b.name, nameButton) }, "Copy badge name");
        const idButton = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyText(b.id, idButton) }, "Copy badge ID");
        const notes = [`Badge ID: ${b.id}`, `Who gets it: ${b.who}`, `When: ${b.when}.`];
        const card = blockCard(b.name, { text: b.comment, notes }, [open, nameButton, idButton]);
        if (b.key === "mvp" && b.ids.length) {
            const mvpButton = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyText(b.ids.join("\n"), mvpButton) }, "Copy the MVP's ID");
            card.append(h("div", { class: "d-flex flex-wrap align-items-center gap-2 mt-2" }, h("b", { text: `MVP: ${b.ids.join(", ")}` }), mvpButton));
        }
        if (["participants", "bounty", "winners"].includes(b.key)) card.append(listPanel(b, c, d));
        return card;
    });
    return [
        h("p", { text: "Award each badge on the Edit Badges page (sysops only); each card shows the badge's name, as that page lists it: it takes any number of people at once, and the comment keeps its link. The Copy button copies the comment, with the link written as HTML for that page. For the participants, bounty hunters, and winners, \"Get the list\" reads their WikiTree IDs, ready to copy." }),
        h("p", { class: "form-text", text: "The Award Badge page takes at most 15 people and drops the link from the comment, so use Edit Badges." }),
        signupsPanel(c, d),
        profilesPanel(c, d),
        cards,
    ];
}

const packState = new Map();

/** "Challenge pack": the folder for this challenge, what goes in it, and the button that saves the Scoreboard pages. */
function renderPack(c, d) {
    const key = `${c.year}|${c.number}`;
    const saved = packState.get(key) || { message: "", ok: true };
    packState.set(key, saved);
    const folder = packFolder(c, d);
    const out = h("div", { class: saved.ok ? "form-text mt-2" : "alert alert-warning py-2 mt-2 mb-0", text: saved.message });
    const folderBtn = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyText(folder, folderBtn) }, "Copy the folder path");
    const save = h("button", { type: "button", class: "btn btn-primary btn-sm" }, "Save the Scoreboard pages");
    save.addEventListener("click", async () => {
        save.disabled = true;
        save.textContent = "Reading WikiTree+...";
        const r = await readScoreboardPages(c, d, (url, opts) => window.fetch(url, opts));
        save.disabled = false;
        save.textContent = "Save the Scoreboard pages";
        saved.ok = r.ok;
        if (r.ok) {
            download(r.name, r.text, "text/plain;charset=utf-8");
            saved.message = `Saved ${r.name} to your Downloads folder (${r.got} of 4 pages read${r.problems.length ? `; not read: ${r.problems.join("; ")}` : ""}). Move it to the pack folder.`;
        } else {
            saved.message = r.message;
        }
        out.className = saved.ok ? "form-text mt-2" : "alert alert-warning py-2 mt-2 mb-0";
        out.textContent = saved.message;
    });
    const rows = packContents(c, d).map((f) => h("tr", {}, h("td", { text: f.what }), h("td", { text: f.how })));
    return [
        h("p", { text: "One folder per challenge holds everything Claude needs to pick the MVP before the Wrap-up and to write the Highlights post. Keep this challenge's saved kit file in it too." }),
        h("section", { class: "card mb-3" }, h("div", { class: "card-body" },
            h("h3", { class: "h5", text: "Folder for this challenge" }),
            h("p", { class: "mb-2" }, h("code", { text: folder })),
            folderBtn,
            h("p", { class: "form-text mt-2 mb-0", text: "Make it once, before the kick-off. Files saved from the browser land in Downloads first; move them here, or ask Claude to move the new WTC files for you." }),
        )),
        h("section", { class: "card mb-3" }, h("div", { class: "card-body" },
            h("h3", { class: "h5", text: "What goes in it" }),
            h("table", { class: "table table-sm" }, h("thead", {}, h("tr", {}, ["What", "Where it comes from"].map((t) => h("th", { text: t })))), h("tbody", {}, rows)),
            h("p", { class: "form-text mb-0", text: 'Save the set twice: before the Wrap-up (for the MVP) and after the reveal (for the Highlights post). The file names end in the date and time, so the two sets stay apart. The bookmark is the "Challenge capture" bookmark; its install steps are kept outside the kit.' }),
        )),
        h("section", { class: "card mb-3" }, h("div", { class: "card-body" },
            h("h3", { class: "h5", text: "Save the Scoreboard pages" }),
            h("p", { class: "form-text", text: "Reads the Scoreboard, Distances, Profiles, and Connections tabs of this challenge on WikiTree+ and saves them as one text file. The kit only reads; it works on apps.wikitree.com. If WikiTree+ cannot be read from your browser, copy each tab (Cmd+A, Cmd+C) into a text file in the folder." }),
            save,
            out,
        )),
    ];
}

/** "Zoom videos": the YouTube title, description, and tags for the three replays, all written before kick-off. */
function renderZoomVideos(c, d) {
    const copyBtn = (label, text) => {
        const b = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyText(text, b) }, label);
        return b;
    };
    return [
        h("p", { text: "The YouTube text for all three Zoom replays, ready before kick-off. Upload each video right after its Zoom (the captain's Friday and Sunday emails link to the replays) and paste its title, description, and tags from here." }),
        zoomVideos(c, d).map((v) => blockCard(`${v.label}: ${v.title}`, { text: v.description, notes: v.notes }, [copyBtn("Copy title", v.title), copyBtn("Copy tags", v.tags)])),
    ];
}

const TABS = [
    ["ancestors", "Great-grandparents", () => renderAncestors(), false],
    ["hold", "Hold and notes", (c, d) => renderHold(c, d), true],
    ["space", "Space page", (c, d) => blockCard("Space page markup", spacePage(c, d, ancestors && ancestors.ok ? ancestors.slots : [])), true],
    ["calendar", "Calendar section", (c, d) => blockCard("Calendar page section", calendarSection(c, d)), true],
    ["g2g", "G2G posts", (c, d) => renderG2g(c, d), true],
    ["emails", "Emails", (c, d) => [richCard("Guest: links and details", guestEmail(c, d)), massEmailCard(c, d), richCard("Project leaders and groups: help spread the word", leadersEmail(c, d)), richCard("Guest after the reveal: resources", postRevealEmail(c, d)), richCard("Past captains: captain request (not every challenge)", captainRequestEmail(c, d))], true],
    ["discord", "Discord", (c, d) => [blockCard("#current-challenge starting message", discordStart(c, d)), blockCard("WikiTree Team Assistance Needed thread message", discordTeamThread()), blockCard("Chat extract (ChatExtract) terminal command", discordExtractCommand(c, d))], true],
    ["badges", "Badges", (c, d) => renderBadges(c, d), true],
    ["social", "Social posts", (c, d) => renderSocial(c, d), true],
    ["ics", "Calendar file", (c, d) => renderIcs(c, d), true],
    ["zooms", "Zoom videos", (c, d) => renderZoomVideos(c, d), true],
    ["pack", "Challenge pack", (c, d) => renderPack(c, d), true],
    ["checklist", "Checklist", (c, d) => renderChecklist(c, d), true],
];

function switchTab(id) {
    activeTab = id;
    renderTabs();
    renderTab();
}

function renderTabs() {
    const list = document.querySelector("#Tabs");
    list.textContent = "";
    for (const [id, label] of TABS) {
        list.append(h("li", { class: "nav-item", role: "presentation" }, h("button", { type: "button", class: `nav-link${id === activeTab ? " active" : ""}`, role: "tab", "aria-selected": id === activeTab ? "true" : "false", onclick: () => switchTab(id) }, label)));
    }
}

function renderTab() {
    const body = document.querySelector("#TabContent");
    const tab = TABS.find(([id]) => id === activeTab);
    body.textContent = "";
    const ctx = tab[3] ? currentDerived() : {};
    if (tab[3] && ctx.missing) return void body.append(needMessage(ctx.missing));
    body.append(...[tab[2](ctx.c, ctx.d)].flat(Infinity));
}

// ------------------------------------------------------------------ lookup, save, open, start over

async function runLookup() {
    const id = state.c.guest.id;
    ancestors = { loading: true };
    switchTab("ancestors");
    ancestors = await loadGreatGrandparents(api, id, APP_ID);
    if (ancestors.ok) {
        state.c.guest.id = ancestors.guest.wtid || state.c.guest.id;
        if (!state.c.guest.name && ancestors.guest.name) state.c.guest.name = ancestors.guest.name;
        syncInputs();
        save(window.localStorage, state);
    }
    renderStatus();
    renderTab();
}

function replaceState(next) {
    state = next;
    ancestors = null;
    buildForm();
    save(window.localStorage, state);
    renderStatus();
    renderTab();
}

function wireToolbar() {
    document.querySelector("#SaveFile").addEventListener("click", () => {
        const c = state.c;
        download(`challenge-kit-${c.year || "draft"}-${c.number || "x"}.json`, exportText(state), "application/json");
    });
    const fileInput = document.querySelector("#FileInput");
    document.querySelector("#OpenFile").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
        const file = fileInput.files[0];
        fileInput.value = "";
        if (!file) return;
        try {
            replaceState(importText(await file.text()));
            if (state.c.guest.id) runLookup();
        } catch (err) {
            const box = document.querySelector("#Status");
            box.textContent = "";
            box.append(h("div", { class: "status red alert alert-danger", role: "alert", text: err.message }));
        }
    });
    document.querySelector("#StartOver").addEventListener("click", () => {
        if (window.confirm("Start over? This clears every box on this page (a file you saved is not touched).")) replaceState(freshState());
    });
}

function safeStorage() {
    try {
        return window.localStorage;
    } catch {
        return { getItem: () => null, setItem() { throw new Error("blocked"); }, removeItem() {} };
    }
}

/** The unlock screen: the page stays closed until a team member types the code. */
function showLock() {
    const root = document.querySelector("#Lock");
    const error = h("div", { class: "alert alert-danger mt-3", role: "alert", hidden: true, text: "That code did not work. Check it and try again." });
    const input = h("input", { type: "password", class: "form-control", id: "UnlockCode", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": "Unlock code" });
    const button = h("button", { type: "submit", class: "btn btn-primary" }, "Unlock");
    const form = h("form", { class: "d-flex gap-2", novalidate: true }, input, button);
    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        button.disabled = true;
        const ok = await checkCode(input.value);
        button.disabled = false;
        if (!ok) {
            error.hidden = false;
            input.select();
            return;
        }
        remember(safeStorage());
        root.hidden = true;
        root.replaceChildren();
        openApp();
    });
    root.replaceChildren(h("div", { class: "block", style: "max-width: 32rem" },
        h("h2", { class: "h4", text: "This page is for the WikiTree Challenge team" }),
        h("p", { text: "Type the team's unlock code to open the Challenge Kit. If you are on the team and do not have the code, ask Azure Robinson (Robinson-27225) or the Challenge leadership team." }),
        h("label", { class: "form-label", for: "UnlockCode", text: "Unlock code" }),
        form,
        error,
        h("p", { class: "form-text mt-3", text: "This computer remembers the code until you choose Lock this page (bottom of the page)." })));
    root.hidden = false;
    input.focus();
}

async function openApp() {
    document.querySelector("#Main").hidden = false;
    if (gateEnabled()) {
        const lockButton = document.querySelector("#LockPage");
        lockButton.hidden = false;
        lockButton.addEventListener("click", () => {
            forget(safeStorage());
            window.location.reload();
        });
    }
    await finishLogin(api);
    renderLogin(document.querySelector("#Login"), api);
    buildForm();
    wireToolbar();
    renderTabs();
    renderStatus();
    renderTab();
    if (state.c.guest.id) runLookup();
}

function start() {
    document.querySelector("#Version").textContent = `Challenge Kit v${VERSION} (${RELEASED})`;
    if (isUnlocked(safeStorage())) openApp();
    else showLock();
}

start();
