// Turns the form values (one "challenge" object) into the schedule, links, and wording every block shares.
// Nothing here is typed twice: change a date or ID once and every block follows.
import { ET, SESSION_MINUTES, DEFAULT_TIMES, STANDING, TEAM, PLAYLISTS } from "./config.js";
import {
    addDays, dayMon, dayMonYear, parseISO, timeLabel, utcLabel, zonedToUtcMs, yyyymmdd, weekdayName,
} from "./dates.js";

const PRONOUNS = {
    she: { Poss: "Her", poss: "her" },
    he: { Poss: "His", poss: "his" },
    they: { Poss: "Their", poss: "their" },
};

const plusSearch = (query) => `https://plus.wikitree.com/default.htm?report=srch1&Query=${encodeURIComponent(query)}&MaxProfiles=50000&Format=&PageSize=50`;

/** A blank challenge with the standing details filled in. */
export function emptyChallenge() {
    return {
        year: "", number: "", start: "", firstOfYear: false,
        times: { ...DEFAULT_TIMES }, revealDate: "", revealChoice: "thu",
        guest: {
            id: "", name: "", email: "", pronoun: "they", city: "", tz: "", bio: "", intro: "", connections: "", notes: "",
            thanks: "", alreadyNoted: "", handles: { facebook: "", x: "", instagram: "", threads: "", bluesky: "", linkedin: "", youtube: "" },
        },
        captain: { name: "", id: "", email: "", discord: "", handles: { facebook: "", x: "", instagram: "", threads: "", bluesky: "", linkedin: "", youtube: "" } },
        cc7Count: "", discordRegions: "",
        mvp: { id: "", name: "" },
        g2gId: "", collabG2gId: "", highlightsG2gId: "", discordChannelId: "", revealYoutubeId: "", kickoffReplayId: "", chatReplayId: "", wrapReplayId: "", greenRoomUrl: "",
        playlistId: "", revealImagesUrl: "", resourcesExtra: "", g2gTags: "",
        cc7Summary: "", locations: "",
        standing: { ...STANDING },
    };
}

/** Collects "[LABEL]" placeholders and the "Check before pasting" notes for one block. */
export function checker() {
    const notes = [];
    return {
        notes,
        need(value, label) {
            const v = typeof value === "string" ? value.trim() : value;
            if (v) return v;
            notes.push(`${label} is empty. A [${label.toUpperCase()}] placeholder is in the text.`);
            return `[${label.toUpperCase()}]`;
        },
        note(text) {
            if (!notes.includes(text)) notes.push(text);
        },
    };
}

/** What the kit still needs before a block can be trusted. */
/** The bounty sheet tab for a challenge: "2027-1" from 2027 (one sheet holds every year), the plain number before that (one sheet a year). */
export function bountyTabName(year, number) {
    const y = Number(year);
    return y >= 2027 ? `${y}-${number}` : String(number);
}

export function derive(c) {
    const year = parseISO(c.start).y;
    const yy = String(c.year || year).slice(-2);
    const g = c.guest;
    const n = String(c.number);
    const spaceSlug = `Space:WikiTree_Challenge_${c.year}_Challenge_${n}`;
    const session = (key, iso, label) => {
        const time = c.times[key];
        const ms = zonedToUtcMs(iso, time, ET);
        return { key, iso, time, ms, label, minutes: SESSION_MINUTES[key], etLabel: `${timeLabel(time)} ET`, utc: utcLabel(ms), short: dayMon(iso) };
    };
    const sessions = {
        kickoff: session("kickoff", c.start, "Kick-off"),
        chat: session("chat", addDays(c.start, 2), "Weekend Chat"),
        wrap: session("wrap", addDays(c.start, 7), "Wrapup"),
        reveal: session("reveal", c.revealDate, "Reveal"),
    };
    const zoomUrl = `https://wikitree.zoom.us/j/${c.standing.zoomId}`;
    const playlistTag = `WTC${c.year}`;
    const revealWatch = c.revealYoutubeId ? `https://www.youtube.com/watch?v=${c.revealYoutubeId}` : "";
    const playlistId = c.playlistId.trim() || PLAYLISTS[c.year] || "";
    const listPart = playlistId ? `&list=${playlistId}` : "";
    const revealWatchPlaylist = revealWatch ? `${revealWatch}${listPart}` : "";
    const utm = `utm_source=wikitree&utm_medium=Space:WikiTree_Challenge_${c.year}_Challenge_${n}&utm_campaign=${playlistTag}`;
    const gid = g.id;
    return {
        year: c.year, yy, number: n, bountyTab: bountyTabName(c.year, n), playlistTag, sessions,
        endIso: sessions.wrap.iso,
        pn: PRONOUNS[g.pronoun] || PRONOUNS.they,
        first: g.name ? g.name.split(" ")[0] : "",
        spaceSlug,
        spaceTitle: `WikiTree Challenge ${c.year} Challenge ${n}`,
        spaceUrl: `https://www.wikitree.com/wiki/${spaceSlug}`,
        g2gUrl: c.g2gId ? `https://www.wikitree.com/g2g/${c.g2gId}` : "",
        collabUrl: String(c.collabG2gId || "").trim() ? `https://www.wikitree.com/g2g/${String(c.collabG2gId).trim()}` : "",
        guestUrl: `https://www.wikitree.com/wiki/${gid}`,
        cc7Url: `https://www.wikitree.com/apps/${gid}#name=${gid}&view=cc7`,
        scoreUrl: `https://plus.wikitree.com/Challenges/WikiTreeChallenge/${yyyymmdd(c.start)}/User.htm`,
        captainBadgeUrl: `https://www.wikitree.com/index.php?title=Special:Badges&b=challenge_captain_${yy}`,
        participantBadgeUrl: `https://www.wikitree.com/index.php?title=Special:Badges&b=challenge_${yy}`,
        zoomUrl, revealWatch, revealWatchPlaylist,
        revealWatchUtm: revealWatch ? `${revealWatch}${listPart}&${utm}` : "",
        playlistId, listPart,
        discordChannelName: `ch-${n}-${(g.name || "guest-name").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
        discordChannelUrl: c.discordChannelId ? `https://discord.com/channels/${c.standing.discordServerId}/${c.discordChannelId}` : "",
        fanchartUrl: `https://www.wikitree.com/apps/${gid}#name=${gid}&view=fanchart`,
        distancesUrl: `https://plus.wikitree.com/Challenges/WikiTreeChallenge/${yyyymmdd(c.start)}/Distances.htm`,
        connectionsUrl: `https://plus.wikitree.com/Challenges/WikiTreeChallenge/${yyyymmdd(c.start)}/Connections.htm`,
        profilesUrl: `https://plus.wikitree.com/Challenges/WikiTreeChallenge/${yyyymmdd(c.start)}/Profiles.htm`,
        plusProfileList: `ProfileList="WikiTreeChallenge\\${yyyymmdd(c.start)}"`,
        plusProfileListUrl: plusSearch(`ProfileList="WikiTreeChallenge\\${yyyymmdd(c.start)}"`),
        plusCc7: `CC7=${gid}`,
        plusCc7Url: plusSearch(`CC7=${gid}`),
        utm, weekdayOfStart: weekdayName(c.start), team: TEAM,
        startShort: dayMon(c.start), startFull: dayMonYear(c.start),
    };
}
