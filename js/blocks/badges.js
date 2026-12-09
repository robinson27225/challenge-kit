// The five WikiTree Challenge badges: the badge ID, the comment, and where the list of people comes from. Badge IDs end
// with the two-digit year (challenge_captain_26), and the comment names the year. The comments are Azure's own wording
// (7 December 2026). They are awarded on Special:EditBadges (sysops only): it takes more than 15 people at once, and its
// comment keeps an HTML link, which Special:AwardBadge drops. Awarding happens on WikiTree, so Azure does it herself.

export const EDIT_BADGES_URL = "https://www.wikitree.com/wiki/Special:EditBadges";

export function badgeList(c, d) {
    const year = c.year || "[YEAR]";
    const yy = d.yy || "[YY]";
    const n = d.number || "[N]";
    const link = '<a href="/wiki/Help:WikiTree_Challenge">WikiTree Challenge</a>';
    return [
        {
            key: "captain",
            title: "Team captain",
            id: `challenge_captain_${yy}`,
            comment: `Leader of a team in the ${link} in ${year}.`,
            who: `The team captain for challenge ${n}${c.captain && c.captain.name ? ` (${c.captain.name}${c.captain.id ? `, ${c.captain.id}` : ""})` : ""}.`,
            when: "Registration setup (section C)",
        },
        {
            key: "participants",
            title: "Participants",
            id: `challenge_${yy}`,
            comment: `Collaborated with one or more week-long ${link} teams in ${year}.`,
            who: `The WikiTree IDs in column A of the Challenge Tracker (${year} Participants tab), for the rows with an X in the column headed ${n} (columns G to R are headed 12 down to 1).`,
            when: "Wednesday before kick-off (section G)",
        },
        {
            key: "bounty",
            title: "Bounty hunters",
            id: `challenge_bounty_${yy}`,
            comment: `Claimed a special point bounty in the ${link} in ${year}.`,
            who: `The researcher IDs (column A) in the Brick Wall Bounties section of tab ${n} of the WTC Bounty ${year} sheet.`,
            when: "Before the reveal (section I)",
        },
        {
            key: "winners",
            title: "Winners",
            id: `challenge_winner_${yy}`,
            comment: `A highest-scoring member of a team in the ${link} in ${year}.`,
            who: "The top five scorers on the Scoreboard.",
            when: "Before the reveal (section I)",
        },
        {
            key: "mvp",
            title: "MVP",
            id: `challenge_mvp_${yy}`,
            comment: `Most Valuable Player from the team for a week the ${link} in ${year}.`,
            who: `The MVP you picked with Claude's help during the challenge week (the ${year} MVP list starts fresh).`,
            when: "Before the Wrap-up, where the MVP is announced (section H)",
        },
    ];
}
