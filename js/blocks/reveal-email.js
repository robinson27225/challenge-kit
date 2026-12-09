// The Resources email that goes to the guest after the reveal, from Azure's real Challenge 11 email.
// Gmail is WYSIWYG, so the body is a small Markdown-like source that the page shows formatted and copies as
// formatted text (see richtext.js). `headers` are shown above the body and are not part of the copied text.
import { checker } from "../derive.js";

const CC_NAMES = ["Greg Clarke", "Celia Marsh", "Eowyn Langholf"];

export function postRevealEmail(c, d) {
    const k = checker();
    const first = k.need(d.first, "Guest name");
    // The week's work and finds are on the collaboration post (the registration post only holds sign-ups).
    const g2g = k.need(d.collabUrl, "G2G collaboration post number");
    const discord = k.need(d.discordChannelUrl, "Discord channel ID");
    const drive = k.need(c.revealImagesUrl, "Reveal images link");
    const gid = c.guest.id;
    const extra = c.resourcesExtra
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => `* ${l.replace(/^[*•]\s*/, "")}`);
    const lines = [
        `Hi ${first},`,
        `Following up with all the resources that were mentioned during [your challenge](${d.spaceUrl}) reveal:`,
        "",
        `* [WikiTree Discord Server](https://www.wikitree.com/wiki/Help:Discord): [#${d.discordChannelName}](${discord}) challenge chat channel`,
        "* [WikiTree Plus](https://www.wikitree.com/wiki/Help:WikiTree_Plus): (from any query you can click the Map Profiles button to see the results on a dynamic map)",
        `   * [${d.plusProfileList}](${d.plusProfileListUrl}) profiles added during your challenge week`,
        `   * [${d.plusCc7}](${d.plusCc7Url}) profiles within seven degrees of your profile (won't show private profiles or past them)`,
        `* [Distances](${d.distancesUrl}) how close each challenge researcher is to you, and how that changed during the week`,
        `* [WikiTree Challenge Guest Stars](https://www.wikitree.com/wiki/Category:WikiTree_Challenge_Guest_Stars) category (click My Connections and enter ${gid} to see how you connect to past guests)`,
        `* [Interesting Finds](${d.spaceUrl}#Interesting_Finds) on your challenge space page`,
        `* [G2G challenge post](${g2g}) where our community worked and shared finds during your week`,
        ...extra,
        `* Images from the reveal: [Google Drive](${drive})`,
        "",
        "Feel free to reach out if you have any questions or need assistance navigating these resources, profiles, and records.",
        `Thank you again for allowing us to [add](${d.scoreUrl}) you and [your family](${d.fanchartUrl}) to the WikiTree collaborative family tree. Your participation helps build our shared family tree!`,
        "Best wishes,",
        "Azure and the WikiTree Challenge team",
    ];
    const cc = (c.standing.revealCc || "").trim();
    if (!cc) k.note("The Cc line is a placeholder. Team members' personal addresses are not stored in the kit's files (they are uploaded to a public server). Press \"Fill from the Challenge Tracker\" once the bounty sheet helper link is in Standing details, or type the addresses under Standing details.");
    if (!extra.length) k.note("Guest-specific lines (a famous connection, a namesake, surname hubs, a book) go in the \"Extra resources\" box. They are added after the G2G line; move them in Gmail if you want a different order.");
    k.note(`The Discord channel name (#${d.discordChannelName}) is built from the challenge number and the guest's name. Check it against the real channel.`);
    k.note("The Interesting Finds line is the plain version. If you want \"including ...\" after it, add the sentence in Gmail.");
    return {
        text: lines.join("\n"),
        headers: [
            ["To", (c.guest.email || "").trim() || "[GUEST EMAIL]"],
            ["Cc", cc || `[${CC_NAMES.join(", ")}]`],
            ["Subject", `WikiTree Challenge Week ${d.number} Resources`],
        ],
        notes: k.notes,
    };
}
