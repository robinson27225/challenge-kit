// The five WikiTree Challenge badges: the badge name (what the Award/Remove User Badges page shows), the badge ID, the comment, and where the list of people comes from. Badge IDs end
// with the two-digit year (challenge_captain_26), and the comment names the year. The comments are Azure's own wording
// (7 December 2026). They are awarded on Special:EditBadges (sysops only): it takes more than 15 people at once, and its
// comment keeps an HTML link, which Special:AwardBadge drops. Awarding happens on WikiTree, so Azure does it herself.

export const EDIT_BADGES_URL = "https://www.wikitree.com/wiki/Special:EditBadges";

export function badgeList(c, d) {
    const year = c.year || "[YEAR]";
    const yy = d.yy || "[YY]";
    const n = d.number || "[N]";
    const mvp = c.mvp || {};
    const link = '<a href="/wiki/Help:WikiTree_Challenge">WikiTree Challenge</a>';
    return [
        {
            key: "captain",
            title: "Team captain",
            name: `WikiTree Challenge ${year} Team Captain`,
            id: `challenge_captain_${yy}`,
            comment: `Leader of a team in the ${link} in ${year}.`,
            who: `The team captain for challenge ${n}${c.captain && c.captain.name ? ` (${c.captain.name}${c.captain.id ? `, ${c.captain.id}` : ""})` : ""}.`,
            when: "In Registration setup",
        },
        {
            key: "participants",
            title: "Participants",
            name: `WikiTree Challenge ${year}`,
            id: `challenge_${yy}`,
            comment: `Collaborated with one or more week-long ${link} teams in ${year}.`,
            who: `The WikiTree IDs in column A of the Challenge Tracker (${year} Participants tab), for the rows with an X in the column headed ${n} (columns G to R are headed 12 down to 1).`,
            when: "Wednesday before kick-off, then every late sign-up through Wrap-up day: do the last check first thing, before the Wrap-up, because the Scoreboard stops counting new participants when the challenge ends",
        },
        {
            key: "bounty",
            title: "Bounty hunters",
            name: `WikiTree Challenge ${year} Bounty Hunter`,
            id: `challenge_bounty_${yy}`,
            comment: `Claimed a special point bounty in the ${link} in ${year}.`,
            who: `Every researcher ID in column A of tab ${d.bountyTab || n} of the WTC Bounty sheet: the Connection, Brick Wall, and Discovery sections.`,
            when: "After the Wrap-up, once the last bounty points are in and you have pressed Update results (bounty points still count after the challenge ends)",
        },
        {
            key: "winners",
            title: "Winners",
            name: `WikiTree Challenge ${year} Winner`,
            id: `challenge_winner_${yy}`,
            comment: `A highest-scoring member of a team in the ${link} in ${year}.`,
            who: "The top five scorers on the Scoreboard.",
            when: "After the Wrap-up, once the last bounty points are in and the Scoreboard is final",
        },
        {
            key: "mvp",
            title: "MVP",
            name: `WikiTree Challenge ${year} MVP`,
            id: `challenge_mvp_${yy}`,
            comment: `Most Valuable Player from the team for a week the ${link} in ${year}.`,
            who: mvp.id ? `${mvp.name ? `${mvp.name}, ` : ""}${mvp.id}: the MVP you picked with Claude's help (saved with the kit file).` : `The MVP you picked with Claude's help during the challenge week (the ${year} MVP list starts fresh). Type the MVP's WikiTree ID in the form (Challenge week results) and it shows here.`,
            ids: mvp.id ? [mvp.id] : [],
            when: "Before the Wrap-up, where the MVP is announced",
        },
    ];
}
