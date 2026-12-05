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

export function g2gBody(c, d) {
    const k = checker();
    const g = c.guest;
    const name = k.need(g.name, "Guest name");
    const intro = k.need(g.intro, "Guest intro for G2G");
    const s = d.sessions;
    const zoom = d.zoomUrl;
    const lines = [];
    lines.push("Hello WikiTreers!");
    lines.push("In the [WikiTree Challenge](https://www.wikitree.com/wiki/Help:WikiTree_Challenge) we research together to make discoveries for a special genealogy guest star. We research their family out to seven degrees in all directions.");
    lines.push(`Up next is [${name}](${d.guestUrl}), ${intro}`);
    if (g.connections.trim()) {
        lines.push(`${d.pn.Poss} connections so far reach into ${g.connections.trim()}. Take a look through [${d.pn.poss} CC7](${d.cc7Url}) and see where you might be able to help.`);
    } else {
        lines.push(`Take a look through [${d.pn.poss} CC7](${d.cc7Url}) and see where you might be able to help.`);
    }
    lines.push(
        `Our week begins ${weekdayDayMonth(c.start)}, at ${s.kickoff.etLabel.replace(" ET", "")} ET and ends ${dayMonth(s.wrap.iso)}, at ${s.wrap.etLabel.replace(" ET", "")} ET. ` +
            "You don't need any particular skills or local expertise to participate. Everyone is welcome to join us!"
    );
    lines.push("If you would like to help, all you need to do is post an answer below letting us know you are interested. You'll receive an email shortly before the challenge week starts with details on how to get involved.");
    lines.push("Let's do this!");
    const kickoff = c.kickoffReplayId
        ? `* [Kick-off replay](https://www.youtube.com/watch?v=${c.kickoffReplayId}${d.listPart}&${d.utm}) `
        : `* [${s.kickoff.short} ${s.kickoff.etLabel}/${s.kickoff.utc} Kick-off](${zoom}) `;
    const list = [
        kickoff,
        `* [${s.chat.short} ${s.chat.etLabel}/${s.chat.utc} Weekend Chat](${zoom}) `,
        `* [${s.wrap.short} ${s.wrap.etLabel}/${s.wrap.utc} Wrapup](${zoom}) `,
        ...(d.revealWatchUtm ? [`* [${s.reveal.short} ${s.reveal.etLabel} Reveal](${d.revealWatchUtm}) `] : []),
    ].join("\n");
    if (!d.playlistId) k.note(`No YouTube playlist is known for ${c.year}, so the replay link has no playlist part. Add the playlist ID under Standing details.`);
    if (!d.revealWatchUtm) k.note("The reveal line is left out until the reveal YouTube video ID is in the form (the StreamYard broadcast comes after this post). Edit the post to add it.");
    // The "WikiTree profile" line is not in the body: the G2G form has its own field for it (see g2gFields).
    const text = `${lines.join("\n")}\n\n${list}`;
    k.note("Post this first. The G2G post number it gets goes into the form, and then the Space page, hold notes, and calendar blocks use it.");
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

/** One answer per great-grandparent: the name as a link. Azure types the "1." herself in the editor, so it is not in the text. */
export function g2gAnswers(slots) {
    return slots.map((s, i) => {
        if (s.status !== "ok") return { n: i + 1, slot: s, text: "", notes: [`${s.label}: ${s.status === "missing" ? "no profile on WikiTree" : s.status === "living" ? "living, so no answer is written" : "private or not readable"}.`] };
        return { n: i + 1, slot: s, text: `[${s.full}](https://www.wikitree.com/wiki/${s.wtid})`, notes: [] };
    });
}
