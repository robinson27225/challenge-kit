// Discord: the starting message for the #current-challenge channel, the Team Assistance thread message, and the
// chat extract command. The message follows Azure's real Challenge 12 message. Discord reads Markdown, and
// <t:UNIX:R> or <t:UNIX:F> shows each person the time in their own time zone.
import { checker } from "../derive.js";
import { packFolder } from "./pack.js";

const stamp = (session) => Math.floor(session.ms / 1000);

export function discordStart(c, d) {
    const k = checker();
    const g = c.guest;
    const s = d.sessions;
    const name = k.need(g.name, "Guest name");
    const captain = k.need((c.captain.discord || "").trim().replace(/^@?/, "@").replace(/^@$/, ""), "Captain Discord name");
    const g2g = k.need(d.g2gUrl, "G2G registration post number");
    const g2gLinks = d.collabUrl ? `[G2G collaboration post](${d.collabUrl}) | [Sign-up post](${g2g})` : `[G2G sign-up post](${g2g})`;
    if (!d.collabUrl) k.note("The G2G collaboration post is added to the link line once its number is in the form (it is posted the morning of kick-off). Edit the message then.");
    const cc7Count = k.need(c.cc7Count, "CC7 count");
    const cc7Degrees = `https://www.wikitree.com/apps/${g.id}#name=${g.id}&view=cc7&degrees=7`;
    const cc7Plus = `https://plus.wikitree.com/default.htm?report=srch1&Query=CC7%3D${g.id}&MaxProfiles=5000`;
    const regions = (c.discordRegions || "").trim();
    if (!regions) k.note("The flags and region role line (like :flag_de: :flag_us: and @Germany) is empty. Type it in the Discord box of the form.");
    const lines = [
        "Hello @WT Challenge participants!",
        `The next challenge is up!! Let's see how much we can do! Coming up <t:${stamp(s.kickoff)}:R>`,
        `Week ${d.number}: [${name}](${d.guestUrl})`,
        `Team captain: ${captain}`,
        `[Scoresheet](${d.scoreUrl})`,
        "**Threads:** [Category Needed]() | [Profiles Needed]() | [WikiTree Team Assistance Needed]()",
        `${g2gLinks} | [Free space page](${d.spaceUrl}):`,
        `[Connections & Brick walls](${d.spaceUrl}#Bounty_Opportunities)`,
        `[Locations](${d.spaceUrl}#Locations)  within [${d.pn.poss} CC7](${cc7Degrees}) of [${cc7Count}](${cc7Plus})`,
        ...(regions ? [regions] : []),
        `[**Zoom links and replays**](${d.spaceUrl}#Event_Schedule_and_Links) (replays go on the Space page after each session) | [WikiTree Zoom](${d.zoomUrl})`,
        `- Kick-off <t:${stamp(s.kickoff)}:F>`,
        `- Chat <t:${stamp(s.chat)}:F>`,
        `- Wrap-up <t:${stamp(s.wrap)}:F>`,
        d.revealWatchPlaylist ? `- [Reveal](${d.revealWatchPlaylist}) <t:${stamp(s.reveal)}:F>` : `- Reveal <t:${stamp(s.reveal)}:F>`,
        "",
        "",
        `*Please* **remember** to wait until <t:${stamp(s.kickoff)}:F> to begin working on this challenge!`,
    ];
    if (!d.revealWatchPlaylist) k.note("The Reveal line has no link until the reveal YouTube video ID is in the form.");
    k.note("The WikiTree Zoom link at the top of the list covers every session. Replays are linked on the Space page only, so this message needs no edits after the Zooms.");
    k.note("The three thread links are left empty: make the threads the day before kick-off, then put each thread's link between the ( ) after its name.");
    return { text: lines.join("\n"), notes: k.notes };
}

/** The message that starts the "WikiTree Team Assistance Needed" thread. Azure's wording. */
export function discordTeamThread() {
    return {
        text: `During challenge weeks we expedite requests for privacy, lnab (last name at birth), and merges.

check first to see if the profile manager is another challenge participant or if the profile is orphaned, you can adopt and make the needed change.

@WikiTree Team members (usually @eowyntheelf and I) will get to these as we are able to.`.replace(/ \n/g, "\n"),
        notes: ["In Discord, type the @ names so Discord turns them into mentions."],
    };
}

/** Where ChatExtract writes: the challenge pack folder's chat-extract folder, in the form a Terminal command can use. */
export function chatExtractFolder(c, d) {
    return `${packFolder(c, d).replace(/^~/, "$HOME")}/chat-extract`;
}

/** The terminal command for ChatExtract (the read-only Discord bot). From 1.9.1 it writes into the challenge pack folder. */
export function discordExtractCommand(c, d) {
    const k = checker();
    const channel = k.need(c.discordChannelId, "Discord channel ID");
    k.note("Run it in a Terminal window, once before the Wrap-up and again before the Reveal. Re-running only fetches new messages, and --resync-days 7 picks up edits from the last week. Keep --threads on every run, or the thread messages drop out.");
    k.note("The files go into the chat-extract folder inside this challenge's pack folder (see the Challenge pack tab). The folder is made if it is not there. The pack folder name is built from the year, the challenge number, and the guest's name.");
    return {
        text: `cd ~/code/discord-extract && .venv/bin/dce export ${channel} --store discord-archive --out "${chatExtractFolder(c, d)}" --format all --threads --attachments --resync-days 7`,
        notes: k.notes,
    };
}
