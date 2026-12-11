// The YouTube text for the three Zoom replays (Kick-off, Weekend Chat, Wrap-up), written together before kick-off so each
// upload is only paste and go. Titles and the opening line follow Azure's real 2026 replays; the closing text is from the
// Challenge 12 Weekend Chat video. YouTube descriptions are plain text.
import { checker } from "../derive.js";

export const TITLE_LIMIT = 100; // YouTube's limit

const ABOUT = `WikiTree is the free, collaborative family tree connecting hundreds of thousands of genealogists and family historians around the world. Together, we're working toward one shared goal: building the most accurate, connected global family tree in history.

Whether you're just starting your family history research, hitting genealogy brick walls, decoding your DNA results, or deep into decades of research, you'll find your community here. Subscribe to discover how WikiTree works with:
• Step-by-step tutorials: Learn how to add sources, verify historical records, and use free genealogy tools.
• DNA and research tips: Overcome brick walls and connect with distant cousins using DNA matches.
• Community events and live shows: Join our weekly roundups, research challenges, and member Q&As.

Come find your cousins and start researching for free. No fees, ever! Visit https://www.wikitree.com/ to join.

#WikiTree #Genealogy #FamilyHistory #FamilyTree #DNAResearch`;

export const VIDEO_TAGS = "genealogy, challenge, family, history, cousins, research, ancestors, grand-parents, relate, notable, projects, tree, dna, heritage";

const SESSIONS = [
    { key: "kickoff", label: "Kick-off", opening: "Kicking off" },
    { key: "chat", label: "Weekend Chat", title: "Chat", opening: "Chatting about" },
    { key: "wrap", label: "Wrap-up", opening: "Wrapping up" },
];

/** The guest's YouTube handle as "@name", from "@name", "name", or a channel address. Empty when there is none to tag. */
export function youtubeHandle(value) {
    const v = String(value || "").trim();
    const inAddress = v.match(/@[\w.·-]+/);
    if (inAddress) return inAddress[0];
    return /^[\w.·-]{3,30}$/.test(v) && !/^(none|n\/?a|unknown)$/i.test(v) ? `@${v}` : "";
}

/** The three videos, in order: { key, label, title, description, tags, notes }. */
export function zoomVideos(c, d) {
    const handle = youtubeHandle(c.guest.handles && c.guest.handles.youtube);
    return SESSIONS.map((s) => {
        const k = checker();
        const name = k.need(c.guest.name, "Guest name");
        // The collaboration post is where the work happens; it only exists from kick-off morning.
        const g2g = d.collabUrl || k.need(d.g2gUrl, "G2G registration post number");
        if (!d.collabUrl) k.note("The G2G link is the sign-up post until the collaboration post's number is in the form (kick-off morning). Copy the description again after that.");
        const base = `${c.year} WikiTree Challenge ${d.number} ${s.title || s.label} for ${name}`;
        // The guest comes to the Kick-off. For the other two the tag goes on only if they were there.
        const tagged = handle ? `${base} ${handle}` : base;
        const title = s.key === "kickoff" && tagged.length <= TITLE_LIMIT ? tagged : base;
        if (s.key === "kickoff") {
            k.note("Public if the guest was there. If not, set it to unlisted and take the guest's tag off the title.");
            if (!handle) k.note("No YouTube handle for the guest is in the form, so the title has no tag.");
        } else {
            k.note(`Unlisted, unless the guest was there: then make it public${handle && tagged.length <= TITLE_LIMIT ? ` and add ${handle} to the end of the title` : ""}.`);
        }
        if (title.length > TITLE_LIMIT) k.note(`The title is ${title.length} characters. YouTube allows ${TITLE_LIMIT}.`);
        k.note(`Add it to the WikiTree Challenge ${c.year} playlist. Then put the video's ID in the form (${s.label} replay).`);
        return {
            key: s.key,
            label: s.label,
            title,
            description: `${s.opening} the week of #CollaborativeGenealogy for ${name}\n${g2g}\n${d.spaceUrl}\n\n${ABOUT}`,
            tags: VIDEO_TAGS,
            notes: k.notes,
        };
    });
}
