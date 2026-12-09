// The G2G challenge post and the eight answers (added, then hidden). Follows Azure's real Challenge 12 post.
// G2G is a Question2Answer site with a WYSIWYG editor. The text here is a small Markdown-like source ([text](address) links,
// "* " bullets); the page shows it formatted and copies it as formatted text (see richtext.js), not as Markdown symbols.
import { weekdayDayMonth, dayMonth } from "../dates.js";
import { checker } from "../derive.js";

export function g2gTitle(c, d) {
    const k = checker();
    const name = k.need(c.guest.name, "Guest name");
    return { text: `${c.year} WikiTree Challenge ${d.number}: Help research for ${name}`, notes: k.notes };
}

// Two posts per challenge (since 1.7.0):
// - the registration post, the Monday about a month before kick-off: people sign up by answering it (all through the week);
// - the collaboration post, the morning of kick-off before the Zoom: it holds the eight great-grandparent answers, and the
//   week's research happens there. Nothing has to be hidden any more.
// Both are closed after the Highlights post.

/** The intro paragraphs both posts share, and the session list (replays are linked on the Space page only). */
function shared(c, d, k) {
    const g = c.guest;
    const name = k.need(g.name, "Guest name");
    const intro = k.need(g.intro, "Guest intro for G2G");
    const s = d.sessions;
    const zoom = d.zoomUrl;
    const cc7 = g.connections.trim()
        ? `${d.pn.Poss} connections so far reach into ${g.connections.trim()}. Take a look through [${d.pn.poss} CC7](${d.cc7Url}) and see where you might be able to help.`
        : `Take a look through [${d.pn.poss} CC7](${d.cc7Url}) and see where you might be able to help.`;
    const week = `${weekdayDayMonth(c.start)}, at ${s.kickoff.etLabel.replace(" ET", "")} ET and ends ${dayMonth(s.wrap.iso)}, at ${s.wrap.etLabel.replace(" ET", "")} ET`;
    const list = [
        `* [${s.kickoff.short} ${s.kickoff.etLabel}/${s.kickoff.utc} Kick-off](${zoom}) `,
        `* [${s.chat.short} ${s.chat.etLabel}/${s.chat.utc} Weekend Chat](${zoom}) `,
        `* [${s.wrap.short} ${s.wrap.etLabel}/${s.wrap.utc} Wrapup](${zoom}) `,
        ...(d.revealWatchUtm ? [`* [${s.reveal.short} ${s.reveal.etLabel} Reveal](${d.revealWatchUtm}) `] : []),
        `* Replays of the Zoom sessions go on the [challenge's Space page](${d.spaceUrl}#Event_Schedule_and_Links) after each session.`,
    ].join("\n");
    if (!d.playlistId) k.note(`No YouTube playlist is known for ${c.year}, so the reveal link has no playlist part. Add the playlist ID under Standing details.`);
    if (!d.revealWatchUtm) k.note("The reveal line is left out until the reveal YouTube video ID is in the form (the StreamYard broadcast comes after this post). Edit the post to add it.");
    return { name, intro, cc7, week, list };
}

/** The registration post: sign up by answering. */
export function g2gBody(c, d) {
    const k = checker();
    const p = shared(c, d, k);
    const lines = [
        "Hello WikiTreers!",
        "In the [WikiTree Challenge](https://www.wikitree.com/wiki/Help:WikiTree_Challenge) we research together to make discoveries for a special genealogy guest star. We research their family out to seven degrees in all directions.",
        `Up next is [${p.name}](${d.guestUrl}), ${p.intro}`,
        p.cc7,
        `Our week begins ${p.week}. You don't need any particular skills or local expertise to participate. Everyone is welcome to join us!`,
        "If you would like to help, all you need to do is post an answer below letting us know you are interested. You'll receive an email shortly before the challenge week starts with details on how to get involved. You can still sign up here after the week has started.",
        "Let's do this!",
    ];
    // The "WikiTree profile" line is not in the body: the G2G form has its own field for it (see g2gFields).
    const text = `${lines.join("\n")}\n\n${p.list}`;
    k.note("Post this first. Its G2G post number goes into the form (G2G registration post number), and the Space page, hold notes, calendar, and emails use it.");
    k.note("This post only collects sign-ups: the eight great-grandparents go on the collaboration post on kick-off morning, so nothing needs hiding. Close it after the Highlights post.");
    return { text, notes: k.notes };
}

/** The collaboration post title. Follows the title of the real Challenge 12 post during its week. */
export function collabTitle(c, d) {
    const k = checker();
    const name = k.need(c.guest.name, "Guest name");
    return { text: `${c.year} WikiTree Challenge ${d.number}: Research for ${name} happening now`, notes: k.notes };
}

/** The collaboration post: posted the morning of kick-off, before the Zoom, with the eight great-grandparents as answers. */
export function collabBody(c, d) {
    const k = checker();
    const p = shared(c, d, k);
    const reg = k.need(d.g2gUrl, "G2G registration post number");
    const lines = [
        "Hello WikiTreers!",
        "In the [WikiTree Challenge](https://www.wikitree.com/wiki/Help:WikiTree_Challenge) we research together to make discoveries for a special genealogy guest star. We research their family out to seven degrees in all directions.",
        `This week we are researching for [${p.name}](${d.guestUrl}), ${p.intro}`,
        p.cc7,
        `Our week begins ${p.week}. The answers below are ${d.pn.poss} eight great-grandparents: share your finds and claim your bounties here. The [challenge's Space page](${d.spaceUrl}) has the score sheet, the bounty opportunities, and everything else for the week.`,
        `Not signed up yet? Post an answer on the [registration post](${reg}) so we can count you in. Everyone is welcome to join us, even after the kick-off!`,
        "Let's do this!",
    ];
    const text = `${lines.join("\n")}\n\n${p.list}`;
    k.note("Post this the morning of kick-off, before the Zoom, then add the eight answers below. Put its G2G post number in the form (G2G collaboration post number): the Space page, the Discord message, and the after-reveal email link to it. Close it after the Highlights post.");
    return { text, notes: k.notes };
}

/** The two G2G form fields that sit outside the body: the WikiTree ID/URL field and the Surnames/Tags field. */
export function g2gFields(c, d) {
    const tags = ["challenges", "wikitree_challenge", "announcements", ...c.g2gTags.trim().split(/[\s,]+/).filter(Boolean)];
    const unique = tags.filter((t, i) => tags.indexOf(t) === i);
    const k = checker();
    if (!c.g2gTags.trim()) k.note("Guest-specific tags (a place or surname, such as the australia on a past post) are added in the \"Extra G2G tags\" box. Use underscores for spaces, as the form says.");
    return {
        profile: { text: d.spaceSlug, notes: [] },
        tags: { text: unique.join(" "), notes: k.notes },
    };
}

/** One answer per great-grandparent, on the collaboration post: the name as a link. Azure types the "1." herself in the editor, so it is not in the text. */
export function g2gAnswers(slots) {
    return slots.map((s, i) => {
        if (s.status !== "ok") return { n: i + 1, slot: s, text: "", notes: [`${s.label}: ${s.status === "missing" ? "no profile on WikiTree" : s.status === "living" ? "living, so no answer is written" : "private or not readable"}.`] };
        return { n: i + 1, slot: s, text: `[${s.full}](https://www.wikitree.com/wiki/${s.wtid})`, notes: [] };
    });
}
