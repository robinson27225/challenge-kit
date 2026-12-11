// Every block is compared with the real text Azure pasted (Challenge 12, and Challenge 9 for the captain email).
// The longer examples live in ~/code/docs/challenge-kit/examples (outside the repo, because the guest email holds a
// private link). If that folder is missing, those checks are skipped, and the short examples below still run.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { challenge12, realGuestResponse, startMockApi, loadWikiTreeApi } from "./helpers.js";
import { derive, emptyChallenge } from "../js/derive.js";
import { loadGreatGrandparents } from "../js/ancestors.js";
import { holdTemplate, researchNoteBullet, holdAndNote, weekRange } from "../js/blocks/hold.js";
import { calendarSection } from "../js/blocks/calendar.js";
import { spacePage } from "../js/blocks/space.js";
import { g2gBody, g2gTitle, g2gAnswers, g2gFields } from "../js/blocks/g2g.js";
import { guestEmail, captainRequestEmail, dateSpan } from "../js/blocks/emails.js";
import { postRevealEmail } from "../js/blocks/reveal-email.js";
import { toHtml, toPlain, parse } from "../js/richtext.js";
import { leadersEmail, locationLines } from "../js/blocks/leaders-email.js";
import { badgeList } from "../js/blocks/badges.js";

const EXAMPLES = process.env.CHALLENGE_KIT_EXAMPLES || path.join(os.homedir(), "code/docs/challenge-kit/examples");
const example = (name) => (fs.existsSync(path.join(EXAMPLES, name)) ? fs.readFileSync(path.join(EXAMPLES, name), "utf8") : null);
const needsExamples = (name) => (example(name) === null ? `examples folder not found (${name})` : false);

async function slotsForAndrea() {
    const api = loadWikiTreeApi();
    const server = await startMockApi(() => [200, realGuestResponse()]);
    globalThis.API_URL = server.url;
    try {
        return (await loadGreatGrandparents(api, "Bentschneider-5")).slots;
    } finally {
        await server.close();
    }
}

// ---------------------------------------------------------------- hold template and research note (real profile text)

test("hold template matches the real one", () => {
    const c = challenge12();
    assert.equal(holdTemplate(c, derive(c)), `{{Hold Request
|id= WikiTree-122
|name=WikiTree Challenge
|date=3 Dec 2026
}}`);
});

test("research note matches the real one, signature included", () => {
    const c = challenge12();
    assert.equal(
        researchNoteBullet(c, derive(c)).text,
        "*This profile is part of the [[Help:WikiTree Challenge|WikiTree Challenge]] (3-10 Dec) for guest star, [[Bentschneider-5|Andrea Bentschneider]], which is why it has the Hold Request sticker currently. Challenge participants, please wait until after the kick-off at Noon ET on 3 Dec 2026 to begin working. If you haven't registered yet, join us! {{G2GLink|2103482}} ~~~~"
    );
});

test("template and note together follow the real profile layout", () => {
    const c = challenge12();
    const text = holdAndNote(c, derive(c)).text;
    assert.ok(text.startsWith("{{Hold Request\n"));
    assert.ok(text.includes("}}\n\n\n== Research Notes ==\n*This profile is part of"));
});

test("the week range handles a week that crosses two months", () => {
    assert.equal(weekRange("2026-12-03", "2026-12-10"), "3-10 Dec");
    assert.equal(weekRange("2026-12-31", "2027-01-07"), "31 Dec-7 Jan");
});

// ---------------------------------------------------------------- calendar section (real Week 12 section)

test("calendar section matches the real Week 12 section", () => {
    const c = challenge12();
    const expected = `==== Week 12 ====
{{Calendar Event|display={{{1|}}}
|name=WikiTree Challenge
|page=Help:WikiTree_Challenge
|tracking=WikiTree_Challenge
|length=1 week
|start=2026-12-03 17:00:00
|g2g=2103482
|fsp=[[Space:WikiTree Challenge 2026 Challenge 12|12 Andrea Bentschneider]]
}}
{{Calendar Event|display={{{1|}}}
|name=WT Challenge
|page=Space:WikiTree_Challenge_2026_Challenge_12
|length=1 hour
|start=2026-12-03 17:00:00
|g2g=2103482
|fsp={{Zoom|83430757286|Week 12 Kick off}}
}}
{{Calendar Event|display={{{1|}}}
|name=WT Challenge
|page=Space:WikiTree_Challenge_2026_Challenge_12
|length=1 hour
|start=2026-12-05 17:00:00
|g2g=2103482
|fsp={{Zoom|83430757286|Week 12 Weekend Chat}}
}}
{{Calendar Event|display={{{1|}}}
|name=WT Challenge
|page=Space:WikiTree_Challenge_2026_Challenge_12
|length=1 hour
|start=2026-12-10 17:00:00
|g2g=2103482
|fsp={{Zoom|83430757286|Week 12 Wrap up}}
}}
{{Calendar Event|display={{{1|}}}
|name=WT Challenge Reveal
|page=Space:WikiTree_Challenge_2026_Challenge_12
|length=1 hour
|start=2026-12-17 18:00:00
|g2g=2103482
|fsp={{YouTube|D2I1nFGgnxE|Week 12|playlist=WTC2026}}
}}`;
    assert.equal(calendarSection(c, derive(c)).text, expected);
});

test("in summer the calendar times move with daylight saving (noon ET is 16:00 UTC)", () => {
    const c = { ...challenge12(), start: "2026-07-09", revealDate: "2026-07-23" };
    const text = calendarSection(c, derive(c)).text;
    assert.match(text, /\|start=2026-07-09 16:00:00/);
    assert.match(text, /\|start=2026-07-23 17:00:00/);
});

// ---------------------------------------------------------------- Space page (line by line against the real page)

test("Space page: every line comes from the real page, apart from the listed differences", { skip: needsExamples("space-page-challenge-12.txt") }, async () => {
    const c = challenge12();
    c.collabG2gId = "2103482"; // Challenge 12 had one post for both; since 1.7.0 the kit writes a Sign up line and points bounty claims to the collaboration post
    const generated = spacePage(c, derive(c), await slotsForAndrea()).text;
    const sample = example("space-page-challenge-12.txt");
    const trimmed = (text) => text.split("\n").map((l) => l.trimEnd()); // trailing spaces do not show on a wiki page
    const sampleLines = trimmed(sample);
    const generatedLines = trimmed(generated);
    const sampleSet = new Set(sampleLines);
    const generatedSet = new Set(generatedLines);

    // Lines the kit writes that the real page does not have: the kick-off Zoom line (the real page had the replay by then)
    // and Minna Eggers' label with her death year, which WikiTree has now.
    const onlyInKit = generatedLines.filter((l) => !sampleSet.has(l));
    assert.deepEqual(onlyInKit.sort(), [
        "#[[Eggers-1693|Minna Maria Catharina Eggers (1873-1935)]]",
        "*'''Sign up''': {{G2GLink|2103482}}",
        "*{{Zoom|83430757286|3 Dec Noon ET/5pm UTC Kick-off}}",
        ": These links are added at the beginning of the week by [[Robinson-27225|Azure]] or [[Langholf-2|Eowyn]]. The first person who makes a unique connection for an individual wins the bounty points for that person. Remember to claim any connection bounties in the G2G collaboration post {{G2GLink|2103482}}",
        ":These links were added by [[Marsh-9608|Celia Marsh]]. Remember to claim any brick wall bounties in the G2G collaboration post {{G2GLink|2103482}}!",
    ].sort());

    // Lines on the real page that the kit leaves empty on purpose: what members and Azure added during the week.
    const addedDuringTheWeek = [
        (l) => /Remember to claim any (connection|brick wall) bounties in the G2G [Pp]ost/.test(l), // reworded for the collaboration post (1.7.0)
        (l) => /^#(🇩🇪|🇺🇸) /.test(l),
        (l) => /^##(Hamburg|Mecklenburg-Vorpommern|Niedersachsen|Sachsen-Anhalt|Schleswig-Holstein|Michigan)$/.test(l),
        (l) => l.startsWith("#In the Ehrhardt Stammbaum"),
        (l) => l.startsWith("###[[Bentschneider-2|"),
        (l) => l.startsWith("#   Wernecke civil registry records"),
        (l) => l.startsWith("# Added West Ida Immanuel"),
        (l) => l === "*{{YouTube|uTk9_sj9UKM|Kick-off replay|playlist=WTC2026}}",
        (l) => l === "#[[Eggers-1693|Minna Maria Catharina Eggers (1873-)]]",
        (l) => l === "|{{YouTube|7ba9XfgyUZE}}",
        (l) => /^\|\[https?:\/\/\S+ Link\]$/.test(l) && !l.endsWith("// Link]"), // a post link that has been filled in
    ];
    const onlyOnRealPage = sampleLines.filter((l) => !generatedSet.has(l));
    const unexplained = onlyOnRealPage.filter((l) => !addedDuringTheWeek.some((test) => test(l)));
    assert.deepEqual(unexplained, []);

    // The shared lines come in the same order as on the real page.
    const firstOrder = (lines, other) => [...new Set(lines.filter((l) => l.length > 6 && other.has(l)))];
    assert.deepEqual(firstOrder(generatedLines, sampleSet), firstOrder(sampleLines, generatedSet));
});

test("Space page: guest, captain, scoreboard, and badge links use the form values", async () => {
    const c = challenge12();
    const text = spacePage(c, derive(c), await slotsForAndrea()).text;
    assert.ok(text.includes("*[https://www.wikitree.com/index.php?title=Special:Badges&b=challenge_captain_26 Team Captain]: [[Scholz-412|Alexandra-Brigitte Scholz]]"));
    assert.ok(text.includes("https://plus.wikitree.com/Challenges/WikiTreeChallenge/20261203/User.htm"));
    assert.ok(text.startsWith("[[Category:WikiTree Challenge 2026 Work Pages]]\n== WikiTree Challenge 12 =="));
});

test("Space page: a replay ID swaps the kick-off line, and pasted locations replace the empty list", async () => {
    const c = { ...challenge12(), kickoffReplayId: "abc123", locations: "#🇩🇪 '''Germany'''\n##Hamburg" };
    const text = spacePage(c, derive(c), await slotsForAndrea()).text;
    assert.ok(text.includes("*{{YouTube|abc123|Kick-off replay|playlist=WTC2026}}"));
    assert.ok(!text.includes("Kick-off}}"));
    assert.ok(text.includes("here:\n#🇩🇪 '''Germany'''\n##Hamburg\n"));
});

test("Space page: empty fields become visible placeholders with a note, not silent gaps", () => {
    const c = emptyChallenge();
    Object.assign(c, { year: "2027", number: "1", start: "2027-01-21", revealDate: "2027-02-04" });
    c.guest.id = "Burdack-1";
    const out = spacePage(c, derive(c), []);
    for (const label of ["GUEST NAME", "GUEST BIO", "CAPTAIN NAME", "CAPTAIN WIKITREE ID", "G2G REGISTRATION POST NUMBER", "DISCORD CHANNEL ID", "REVEAL YOUTUBE VIDEO ID"]) {
        assert.ok(out.text.includes(`[${label}]`), `missing placeholder ${label}`);
        assert.ok(out.notes.some((n) => n.includes(label.toLowerCase().replace(/^./, (x) => x.toUpperCase())) || n.toUpperCase().includes(label)), `no note for ${label}`);
    }
});

// ---------------------------------------------------------------- G2G post

test("G2G post matches the real post, with replays pointed to the Space page instead of linked", { skip: needsExamples("g2g-post-challenge-12.txt") }, () => {
    const c = { ...challenge12(), kickoffReplayId: "uTk9_sj9UKM" };
    const trimmed = (text) => text.split("\n").map((l) => l.trimEnd()).join("\n").trimEnd();
    // The real post's last line, "WikiTree profile: ...", is a separate field on the G2G form, so the body ends before it.
    // Since 1.6.0 the post keeps the kick-off Zoom line (no replay swap) and ends with a line pointing to the Space page.
    const realBody = trimmed(example("g2g-post-challenge-12.txt"))
        .replace(/\n+WikiTree profile: .*$/, "")
        .replace("with details on how to get involved.", "with details on how to get involved. You can still sign up here after the week has started.")
        .replace(/^\* \[Kick-off replay\]\(.*\)$/m, "* [3 Dec Noon ET/5pm UTC Kick-off](https://wikitree.zoom.us/j/83430757286)")
        .concat("\n* Replays of the Zoom sessions go on the [challenge's Space page](https://www.wikitree.com/wiki/Space:WikiTree_Challenge_2026_Challenge_12#Event_Schedule_and_Links) after each session.");
    assert.equal(trimmed(g2gBody(c, derive(c)).text), realBody);
    assert.ok(!g2gBody(c, derive(c)).text.includes("WikiTree profile:"));
});

test("G2G post before the kick-off lists the kick-off Zoom, and leaves out the reveal until its video exists", () => {
    const c = { ...challenge12(), revealYoutubeId: "" };
    const out = g2gBody(c, derive(c));
    assert.ok(out.text.includes("* [3 Dec Noon ET/5pm UTC Kick-off](https://wikitree.zoom.us/j/83430757286) \n"));
    assert.ok(!out.text.includes("Reveal]"));
    assert.ok(out.notes.some((n) => n.includes("reveal line is left out")));
});

test("G2G post uses the guest's pronoun, and 'their' when none is chosen", () => {
    const c = { ...challenge12(), guest: { ...challenge12().guest, pronoun: "they" } };
    assert.match(g2gBody(c, derive(c)).text, /\nTheir connections so far reach into Germany and the United States\. Take a look through \[their CC7\]/);
    const he = { ...challenge12(), guest: { ...challenge12().guest, pronoun: "he" } };
    assert.match(g2gBody(he, derive(he)).text, /\nHis connections so far/);
});

test("G2G title follows Azure's pattern: YYYY WikiTree Challenge NN: Help research for NAME", () => {
    const c = challenge12();
    assert.equal(g2gTitle(c, derive(c)).text, "2026 WikiTree Challenge 12: Help research for Andrea Bentschneider");
});

test("G2G answers are the eight names as links, with no number (Azure types the 1. herself)", async () => {
    const answers = g2gAnswers(await slotsForAndrea()).map((a) => a.text);
    assert.deepEqual(answers, [
        "[Ernst Carl Friedrich Bentschneider (1884-1946)](https://www.wikitree.com/wiki/Bentschneider-8)",
        "[Anna Margaretha (Schmidt) Bentschneider (1886-1963)](https://www.wikitree.com/wiki/Schmidt-25188)",
        "[Johann Friedrich Bock (1878-1943)](https://www.wikitree.com/wiki/Bock-2954)",
        "[Minna Maria Catharina Eggers (1873-1935)](https://www.wikitree.com/wiki/Eggers-1693)",
        "[Louis Hermann Rex (1890-1950)](https://www.wikitree.com/wiki/Rex-1270)",
        "[Elise Marie Emma (Meyer) Preine (1890-1965)](https://www.wikitree.com/wiki/Meyer-30249)",
        "[Theodor Hans Berthold Wolter (1894-1958)](https://www.wikitree.com/wiki/Wolter-299)",
        "[Minna Wernicke (1894-1975)](https://www.wikitree.com/wiki/Wernicke-39)",
    ]);
});

// ---------------------------------------------------------------- emails

function andreaWithEmailDetails() {
    const email = example("guest-email-challenge-12.txt");
    const c = challenge12();
    const rows = Object.fromEntries(
        email.split("\n").filter((l) => l.split("\t").length === 3).map((l) => l.split("\t")).map(([channel, , you]) => [channel, you])
    );
    c.guest.handles = {
        facebook: rows["Facebook"], x: rows["X/Twitter"], instagram: rows["Instagram"], threads: rows["Threads"],
        bluesky: rows["Bluesky"], linkedin: rows["LinkedIn"], youtube: rows["YouTube"],
    };
    c.guest.thanks = "the profiles you've already added and for sending along your GEDCOM";
    c.guest.alreadyNoted = "I've already noted that your maternal line is where you'd most like to see progress.";
    c.greenRoomUrl = /https:\/\/streamyard\.com\/\S+/.exec(email)[0];
    return c;
}

test("guest email matches the real email (apart from the header lines the kit adds)", { skip: needsExamples("guest-email-challenge-12.txt") }, () => {
    const c = andreaWithEmailDetails();
    const out = guestEmail(c, derive(c)).text;
    const body = out.slice(out.indexOf("Hello Andrea,"));
    const clean = (t) => t.split("\n").map((l) => l.trimEnd()).join("\n").trimEnd();
    assert.equal(clean(body), clean(example("guest-email-challenge-12.txt")));
    assert.ok(out.startsWith("To: [GUEST EMAIL]\nSubject: Your WikiTree Challenge: links and details\n\nHello Andrea,"));
});

test("guest email shows local times that follow the real dates (Hamburg is 6 hours ahead in December, 5 in some weeks of March)", () => {
    const c = challenge12();
    assert.match(guestEmail(c, derive(c)).text, /Kick-off\tThursday, 3 Dec\tNoon ET \/ 6pm Hamburg\tZoom/);
    const march = { ...challenge12(), start: "2027-03-18", revealDate: "2027-04-01" };
    assert.match(guestEmail(march, derive(march)).text, /Kick-off\tThursday, 18 Mar\tNoon ET \/ 5pm Hamburg\tZoom/);
});

test("guest email without a city and zone shows ET only and says so", () => {
    const c = { ...challenge12(), guest: { ...challenge12().guest, city: "", tz: "" } };
    const out = guestEmail(c, derive(c));
    assert.match(out.text, /Kick-off\tThursday, 3 Dec\tNoon ET\tZoom/);
    assert.ok(out.notes.some((n) => n.includes("No guest city and time zone")));
});

test("captain request matches the real Challenge 9 email, with em dashes replaced", { skip: needsExamples("captain-request-challenge-9.txt") }, () => {
    const sample = example("captain-request-challenge-9.txt");
    const c = emptyChallenge();
    Object.assign(c, { year: "2026", number: "9", start: "2026-09-10", revealDate: "2026-09-24", g2gId: "2068539" });
    c.guest.id = "York-1";
    c.guest.name = "Justin York";
    c.guest.intro = /Our guest star is Justin York — (.*)\n/.exec(sample)[1];
    c.cc7Summary = sample.split("\n\n")[2];
    const out = captainRequestEmail(c, derive(c)).text;
    const body = out.slice(out.indexOf("Challenge 9 is coming up"));
    const expected = sample
        .replace("Justin York — an award", "Justin York, an award")
        .replace(/ET — /g, "ET: ")
        .replace("explain — another", "explain: another");
    assert.equal(body, expected.trimEnd());
    assert.ok(!out.includes("—"), "no em dashes");
});

test("date span uses an en dash and handles two months", () => {
    assert.equal(dateSpan("2026-09-10", "2026-09-17"), "10–17 September");
    assert.equal(dateSpan("2026-12-31", "2027-01-07"), "31 December–7 January");
});

// ---------------------------------------------------------------- privacy

test("living and private great-grandparents never appear in any block", async () => {
    const slots = (await slotsForAndrea()).map((s, i) => (i === 2 ? { ...s, status: "living", wtid: "", name: "", full: "" } : i === 5 ? { ...s, status: "private", wtid: "", name: "", full: "" } : s));
    const c = challenge12();
    const d = derive(c);
    const everything = [spacePage(c, d, slots).text, ...g2gAnswers(slots).map((a) => a.text)].join("\n");
    assert.ok(!everything.includes("Bock-2954"));
    assert.ok(!everything.includes("Meyer-30249"));
    assert.ok(everything.includes("Rex-1270"));
    assert.equal(g2gAnswers(slots)[2].text, "");
    assert.match(g2gAnswers(slots)[2].notes[0], /living/);
});

// ---------------------------------------------------------------- rich text (G2G and Gmail are WYSIWYG)

test("rich text: links, bullets, and nested bullets become HTML, and escape what needs escaping", () => {
    const html = toHtml("Hi [a & b](https://x.y/?q=1&r=2)\n\n* one\n   * nested <b>\n* two");
    assert.equal(html, '<p>Hi <a href="https://x.y/?q=1&amp;r=2">a &amp; b</a></p>\n<ul><li>one<ul><li>nested &lt;b&gt;</li></ul></li><li>two</li></ul>');
});

test("rich text: plain fallback shows links as text (address)", () => {
    assert.equal(toPlain("See [here](https://x.y)\n* [a](https://a.b)"), "See here (https://x.y)\n\n* a (https://a.b)");
});

test("rich text: the G2G post becomes paragraphs and a list, with every link kept", () => {
    const c = challenge12();
    const blocks = parse(g2gBody(c, derive(c)).text);
    assert.equal(blocks.filter((b) => b.type === "ul").length, 1);
    assert.ok(blocks.filter((b) => b.type === "p").length >= 6);
    const html = toHtml(g2gBody(c, derive(c)).text);
    assert.ok(html.includes('<a href="https://www.wikitree.com/wiki/Help:WikiTree_Challenge">WikiTree Challenge</a>'));
    assert.ok(!html.includes("]("), "no Markdown link symbols left");
});

// ---------------------------------------------------------------- the after-reveal resources email

test("after-reveal email matches the real Challenge 11 email (the guest-specific lines come from the Extra resources box)", { skip: needsExamples("post-reveal-email-challenge-11.txt") }, () => {
    const real = example("post-reveal-email-challenge-11.txt").split("\n").slice(3).join("\n").trimEnd();
    const lines = real.split("\n");
    const find = (start) => lines.findIndex((l) => l.startsWith(start));
    const extras = [find("* [Your connection to Queen"), find("* [Alan Greenspan]"), find("* Surname genealogy hubs"), find("* Parallel Lines")].map((i) => lines[i].slice(2));
    const c = emptyChallenge();
    Object.assign(c, {
        year: "2026", number: "11", start: "2026-11-12", revealDate: "2026-11-26", g2gId: "2095643", collabG2gId: "2095643", discordChannelId: "1562136131133382799",
        revealImagesUrl: "https://drive.google.com/file/d/1Nilu7VOYkRdZo7tXibpAJzLwkw1ueVve/view?usp=drive_link", resourcesExtra: extras.join("\n"),
    });
    Object.assign(c.guest, { id: "Greenspan-100", name: "Gideon Greenspan" });
    const out = postRevealEmail(c, derive(c));
    const mine = out.text.split("\n");
    // The kit writes the plain Interesting Finds line; the real one adds "including ..." after it.
    const normalized = lines.map((l) => (l.startsWith("* [Interesting Finds]") ? l.replace(/ on your challenge space page,.*$/, " on your challenge space page") : l));
    assert.deepEqual([...mine].sort(), [...normalized].sort());
    // The standard lines keep the real order.
    const standard = (arr) => arr.filter((l) => !extras.includes(l.slice(2)));
    assert.deepEqual(standard(mine), standard(normalized));
    assert.deepEqual(out.headers.map((h) => h[0]), ["To", "Cc", "Subject"]);
    assert.equal(out.headers[2][1], "WikiTree Challenge Week 11 Resources");
});

test("after-reveal email: missing pieces become placeholders, and no personal address is built in", () => {
    const c = { ...challenge12(), discordChannelId: "", revealImagesUrl: "" };
    const out = postRevealEmail(c, derive(c));
    assert.match(out.text, /\[REVEAL IMAGES LINK\]/);
    assert.match(out.text, /\[DISCORD CHANNEL ID\]/);
    assert.equal(out.headers[1][1], "[Greg Clarke, Celia Marsh, Eowyn Langholf]");
    assert.ok(!/@/.test(JSON.stringify(out.headers)), "the Cc line holds names, not addresses, until Azure types them");
    c.standing.revealCc = "a@example.org, b@example.org";
    assert.equal(postRevealEmail(c, derive(c)).headers[1][1], "a@example.org, b@example.org");
});

test("the YouTube playlist comes from the year, and a box can override it", () => {
    const c = challenge12();
    assert.equal(derive(c).playlistId, "PLEqK4ICkQWXT4Ko23lB2MKMx7AqZVU-d0");
    const next = { ...challenge12(), year: "2027", revealYoutubeId: "abc" };
    assert.equal(derive(next).playlistId, "PLPnOe6e5b-Qg");
    assert.equal(derive(next).revealWatchPlaylist, "https://www.youtube.com/watch?v=abc&list=PLPnOe6e5b-Qg");
    next.playlistId = "PLother";
    assert.equal(derive(next).playlistId, "PLother");
    const none = { ...challenge12(), year: "2031", revealYoutubeId: "abc" };
    assert.equal(derive(none).revealWatchPlaylist, "https://www.youtube.com/watch?v=abc");
    assert.match(g2gBody({ ...none, g2gId: "1" }, derive(none)).notes.join(" "), /No YouTube playlist is known for 2031/);
});

test("the after-reveal links are built the way the real email builds them", () => {
    const c = emptyChallenge();
    Object.assign(c, { year: "2026", number: "11", start: "2026-11-12", revealDate: "2026-11-26" });
    Object.assign(c.guest, { id: "Greenspan-100", name: "Gideon Greenspan" });
    const d = derive(c);
    assert.equal(d.discordChannelName, "ch-11-gideon-greenspan");
    assert.equal(d.distancesUrl, "https://plus.wikitree.com/Challenges/WikiTreeChallenge/20261112/Distances.htm");
    assert.equal(d.plusProfileListUrl, "https://plus.wikitree.com/default.htm?report=srch1&Query=ProfileList%3D%22WikiTreeChallenge%5C20261112%22&MaxProfiles=50000&Format=&PageSize=50");
    assert.equal(d.plusCc7Url, "https://plus.wikitree.com/default.htm?report=srch1&Query=CC7%3DGreenspan-100&MaxProfiles=50000&Format=&PageSize=50");
});

test("G2G form fields: the WikiTree ID/URL field is the Space page name, and the tags start with the three standing ones", () => {
    const c = challenge12();
    const f = g2gFields(c, derive(c));
    assert.equal(f.profile.text, "Space:WikiTree_Challenge_2026_Challenge_12");
    assert.equal(f.tags.text, "challenges wikitree_challenge announcements");
    const more = g2gFields({ ...c, g2gTags: "australia, wikitree_challenge" }, derive(c));
    assert.equal(more.tags.text, "challenges wikitree_challenge announcements australia");
});

// ---------------------------------------------------------------- Discord

import { discordStart, discordTeamThread, discordExtractCommand } from "../js/blocks/discord.js";

const challenge12Discord = () => {
    const c = { ...challenge12(), kickoffReplayId: "uTk9_sj9UKM", cc7Count: "41", discordRegions: ":flag_de: :flag_us:\n@Germany" };
    c.captain = { ...c.captain, discord: "@sidaba" };
    return c;
};

test("Discord starting message matches the real Challenge 12 message", { skip: needsExamples("discord-start-challenge-12.txt") }, () => {
    const c = challenge12Discord();
    const trim = (t) => t.split("\n").map((l) => l.trimEnd()).join("\n").trimEnd();
    // In the real message the Chat and Wrap-up lines carry an empty link and the word "replay" (edited after the events). The kit
    // writes them as plain lines: the WikiTree Zoom link at the top of the list covers every session.
    const real = trim(example("discord-start-challenge-12.txt"))
        .replace(/\]\(https:\/\/discord\.com\/channels\/\d+\/\d+\)/g, "]()") // the threads are left empty: Azure pastes their links in
        .replace("- [Chat]() replay", "- Chat")
        .replace("- [Wrap-up]()", "- Wrap-up")
        .replace("[G2G post](https://www.wikitree.com/g2g/2103482)", "[G2G sign-up post](https://www.wikitree.com/g2g/2103482)")
        // Since 1.6.0 replays are linked on the Space page only: the message points there and the kick-off line stays plain.
        .replace("[**Zoom/YouTube links**](https://www.wikitree.com/wiki/Space:WikiTree_Challenge_2026_Challenge_12#Event_Schedule_and_Links)  |", "[**Zoom links and replays**](https://www.wikitree.com/wiki/Space:WikiTree_Challenge_2026_Challenge_12#Event_Schedule_and_Links) (replays go on the Space page after each session) |")
        .replace(/^- \[Kick-off\]\(.*\) replay (<t:\d+:F>)$/m, "- Kick-off $1");
    assert.equal(trim(discordStart(c, derive(c)).text), real);
});

test("Discord starting message: timestamps are the real Unix times, and session lines have no link before a replay exists", () => {
    const c = { ...challenge12Discord(), kickoffReplayId: "", revealYoutubeId: "" };
    const text = discordStart(c, derive(c)).text;
    assert.match(text, /Coming up <t:1796317200:R>/);
    assert.match(text, /\[WikiTree Zoom\]\(https:\/\/wikitree\.zoom\.us\/j\/83430757286\)\n- Kick-off <t:1796317200:F>\n- Chat <t:1796490000:F>\n- Wrap-up <t:1796922000:F>/);
    assert.match(text, /- Reveal <t:1797530400:F>/);
});

test("Discord starting message: missing pieces become placeholders", () => {
    const c = challenge12();
    const out = discordStart(c, derive(c));
    for (const label of ["CAPTAIN DISCORD NAME", "CC7 COUNT"]) assert.ok(out.text.includes(`[${label}]`), label);
    assert.ok(out.text.includes("**Threads:** [Category Needed]() | [Profiles Needed]() | [WikiTree Team Assistance Needed]()"));
});

test("Discord Team Assistance thread message is Azure's wording", { skip: needsExamples("discord-team-thread.txt") }, () => {
    const trim = (t) => t.split("\n").map((l) => l.trimEnd()).join("\n").trimEnd();
    assert.equal(trim(discordTeamThread().text), trim(example("discord-team-thread.txt")));
});

test("ChatExtract command writes into the challenge pack folder (chat-extract), with the channel filled in", () => {
    const c = emptyChallenge();
    Object.assign(c, { year: "2026", number: "11", start: "2026-11-12", revealDate: "2026-11-26", discordChannelId: "1562136131133382799" });
    Object.assign(c.guest, { id: "Greenspan-100", name: "Gideon Greenspan" });
    assert.equal(
        discordExtractCommand(c, derive(c)).text,
        'cd ~/code/discord-extract && .venv/bin/dce export 1562136131133382799 --store discord-archive --out "$HOME/Claude Tasks/challenge-packs/2026-11-gideon-greenspan/chat-extract" --format all --threads --attachments --resync-days 7'
    );
});

// ---------------------------------------------------------------- 0.3.1: formatted emails, tables, links

test("rich text: tab-separated lines become one table, with a header row", () => {
    const blocks = parse("Intro\nEvent\tDate\nKick-off\tThursday\nWrap-up\tWednesday\n\nAfter");
    assert.deepEqual(blocks.map((b) => b.type), ["p", "table", "p"]);
    assert.equal(blocks[1].rows.length, 3);
    const html = toHtml("Event\tDate\nKick-off\tThursday");
    assert.match(html, /<table [^>]*border="1"/);
    assert.match(html, /<th [^>]*>Event<\/th><th [^>]*>Date<\/th>/);
    assert.match(html, /<td [^>]*>Kick-off<\/td><td [^>]*>Thursday<\/td>/);
    assert.equal(toPlain("Event\tDate\nKick-off\tThursday"), "Event\tDate\nKick-off\tThursday");
});

test("rich text: a bare web address becomes a link, without the full stop after it", () => {
    const html = toHtml("See https://www.wikitree.com/g2g/123. Also [this](https://x.y/z) and https://youtu.be/abc");
    assert.match(html, /<a href="https:\/\/www\.wikitree\.com\/g2g\/123">https:\/\/www\.wikitree\.com\/g2g\/123<\/a>\./);
    assert.match(html, /<a href="https:\/\/x\.y\/z">this<\/a>/);
    assert.match(html, /<a href="https:\/\/youtu\.be\/abc">/);
});

test("the guest and captain emails carry headers and a body the kit can copy formatted", () => {
    const c = challenge12();
    c.guest.intro = "a genealogist.";
    c.cc7Summary = "A summary.";
    const guest = guestEmail(c, derive(c));
    assert.deepEqual(guest.headers.map((h) => h[0]), ["To", "Subject"]);
    assert.ok(guest.body.startsWith("Hello "));
    assert.ok(!guest.body.includes("Subject:"));
    assert.match(toHtml(guest.body), /<table /);
    assert.ok(toHtml(guest.body).includes('<a href="https://www.wikitree.com/g2g/'), "the G2G address is a link");
    const captain = captainRequestEmail(c, derive(c));
    assert.deepEqual(captain.headers.map((h) => h[0]), ["Bcc", "Subject"]);
    assert.ok(captain.body.startsWith(`Challenge ${derive(c).number} is coming up`));
    assert.match(toHtml(captain.body), /<ul>/);
    assert.ok(!guest.text.includes("From:") && !captain.text.includes("From:"));
});

// ---------------------------------------------------------------- the project leaders email

const ANDREA_LOCATIONS = "#🇩🇪 '''Germany'''\n##Hamburg\n##Mecklenburg-Vorpommern\n##Niedersachsen\n##Sachsen-Anhalt\n##Schleswig-Holstein\n#🇺🇸 '''United States'''\n##Michigan";

test("locations list from the Space page becomes country and place lines", () => {
    assert.deepEqual(locationLines(ANDREA_LOCATIONS), ["Germany: Hamburg, Mecklenburg-Vorpommern, Niedersachsen, Sachsen-Anhalt, Schleswig-Holstein", "United States: Michigan"]);
    assert.deepEqual(locationLines("#"), []);
    assert.deepEqual(locationLines("#🇵🇱 '''Poland'''"), ["Poland"]);
});

test("project leaders email follows the real Challenge 12 email", () => {
    const c = { ...challenge12(), locations: ANDREA_LOCATIONS };
    const out = leadersEmail(c, derive(c));
    assert.deepEqual(out.headers, [
        ["To", "WikiTree's Project Leaders"],
        ["Cc", "The WikiTree Team, the WikiTree Ambassadors group"],
        ["Subject", "Help spread the word: next WikiTree Challenge (3-10 Dec) needs your projects!"],
    ]);
    const lines = out.text.split("\n");
    assert.equal(lines[0], "Our next WikiTree Challenge is almost here, and we'd love your help getting the word out to your project members.");
    assert.ok(lines[2].startsWith("This round (week 12, running 3-10 December) features [Andrea Bentschneider](https://www.wikitree.com/wiki/Bentschneider-5), "));
    assert.ok(lines[2].includes(" As with every challenge, we start out in a small handful of countries"));
    assert.ok(lines.includes("Here's where Andrea's cc7 stands so far:"));
    assert.ok(lines.includes("* Germany: Hamburg, Mecklenburg-Vorpommern, Niedersachsen, Sachsen-Anhalt, Schleswig-Holstein"));
    assert.ok(lines.includes("* United States: Michigan"));
    assert.ok(lines.includes("👉 https://www.wikitree.com/g2g/2103482"));
    assert.ok(lines.includes("Second, when members dig in with solid research and genuine collaboration, the Challenge becomes a living showcase of what we do best: a great example of #CollaborativeGenealogy and exactly why WikiTree is #WhereGenealogistsCollaborate."));
    assert.equal(lines.at(-1), "Azure and the WikiTree Challenge team");
    assert.ok(!out.text.includes("—") && !/@[a-z]+\.com|googlegroups/i.test(JSON.stringify(out)), "no em dashes, no group addresses");
    const html = toHtml(out.text);
    assert.match(html, /<a href="https:\/\/www\.wikitree\.com\/g2g\/2103482">/);
    assert.match(html, /<ul><li>Germany: Hamburg/);
});

test("project leaders email: a two-month week and a missing country list", () => {
    const c = { ...challenge12(), start: "2026-12-31", revealDate: "2027-01-14" };
    const out = leadersEmail(c, derive(c));
    assert.equal(out.headers[2][1], "Help spread the word: next WikiTree Challenge (31 Dec-7 Jan) needs your projects!");
    assert.ok(out.text.includes("running 31 December-7 January"));
    assert.ok(out.notes.some((n) => n.includes("country list is empty")));
});

// ---------------------------------------------------------------- badges

test("badges: IDs and comments follow Azure's wording, with the year from the form", () => {
    const c = challenge12();
    const list = Object.fromEntries(badgeList(c, derive(c)).map((b) => [b.key, b]));
    // Written for Special:EditBadges, which keeps an HTML link in the comment (Azure, 7 December 2026).
    const link = '<a href="/wiki/Help:WikiTree_Challenge">WikiTree Challenge</a>';
    assert.equal(list.captain.id, "challenge_captain_26");
    assert.equal(list.captain.comment, `Leader of a team in the ${link} in 2026.`);
    assert.equal(list.participants.id, "challenge_26");
    assert.equal(list.participants.comment, `Collaborated with one or more week-long ${link} teams in 2026.`);
    assert.equal(list.bounty.id, "challenge_bounty_26");
    assert.equal(list.bounty.comment, `Claimed a special point bounty in the ${link} in 2026.`);
    assert.match(list.bounty.who, /Every researcher ID in column A of tab 12 of the WTC Bounty sheet: the Connection, Brick Wall, and Discovery sections/);
    // The names are what the Award/Remove User Badges page lists (Azure's screenshots, 10 December 2026).
    assert.deepEqual(Object.values(list).map((x) => x.name), ["WikiTree Challenge 2026 Team Captain", "WikiTree Challenge 2026", "WikiTree Challenge 2026 Bounty Hunter", "WikiTree Challenge 2026 Winner", "WikiTree Challenge 2026 MVP"]);
    assert.equal(list.winners.id, "challenge_winner_26");
    assert.equal(list.winners.comment, `A highest-scoring member of a team in the ${link} in 2026.`);
    assert.match(list.winners.who, /top five scorers/);
    assert.equal(list.mvp.id, "challenge_mvp_26");
    assert.equal(list.mvp.comment, `Most Valuable Player from the team for a week the ${link} in 2026.`);
    // The MVP is typed in the form and kept with the kit file.
    assert.deepEqual(list.mvp.ids, []);
    const withMvp = { ...challenge12(), mvp: { id: "Smith-42", name: "Jo Smith" } };
    const mvp = badgeList(withMvp, derive(withMvp)).find((x) => x.key === "mvp");
    assert.deepEqual(mvp.ids, ["Smith-42"]);
    assert.match(mvp.who, /^Jo Smith, Smith-42: the MVP you picked/);
    assert.equal(emptyChallenge().mvp.id, "");
    const next = { ...challenge12(), year: "2027", number: "1", start: "2027-01-21", revealDate: "2027-02-04" };
    assert.equal(badgeList(next, derive(next))[0].comment, `Leader of a team in the ${link} in 2027.`);
    assert.equal(badgeList(next, derive(next))[0].id, "challenge_captain_27");
});

test("replays: each Space page Zoom line becomes its replay when its video ID is in; G2G and Discord never change", () => {
    const before = challenge12();
    const after = { ...challenge12(), kickoffReplayId: "kick1", chatReplayId: "chat2", wrapReplayId: " wrap3 " };
    const space = spacePage(after, derive(after)).text;
    assert.ok(space.includes("*{{YouTube|kick1|Kick-off replay|playlist=WTC2026}}\n*{{YouTube|chat2|Weekend Chat replay|playlist=WTC2026}}\n*{{YouTube|wrap3|Wrap-up replay|playlist=WTC2026}}"));
    const half = { ...challenge12(), chatReplayId: "chat2" };
    assert.match(spacePage(half, derive(half)).text, /\*\{\{Zoom\|\d+\|3 Dec Noon ET\/5pm UTC Kick-off\}\}\n\*\{\{YouTube\|chat2\|Weekend Chat replay\|playlist=WTC2026\}\}\n\*\{\{Zoom\|\d+\|10 Dec Noon ET\/5pm UTC Wrapup\}\}/);
    assert.equal(g2gBody(after, derive(after)).text, g2gBody(before, derive(before)).text);
    assert.equal(discordStart(after, derive(after)).text, discordStart(before, derive(before)).text);
    assert.match(g2gBody(before, derive(before)).text, /Event_Schedule_and_Links\) after each session\.$/);
});

import { collabTitle, collabBody } from "../js/blocks/g2g.js";
import { buildChecklist } from "../js/checklist.js";
import { postRevealEmail as revealEmail2 } from "../js/blocks/reveal-email.js";

test("two G2G posts: registration collects sign-ups; the collaboration post links back to it and holds the eight", () => {
    const c = { ...challenge12(), collabG2gId: "2200001" };
    const d = derive(c);
    assert.equal(collabTitle(c, d).text, "2026 WikiTree Challenge 12: Research for Andrea Bentschneider happening now");
    const collab = collabBody(c, d).text;
    assert.match(collab, /\[registration post\]\(https:\/\/www\.wikitree\.com\/g2g\/2103482\) so we can count you in/);
    assert.match(collab, /The answers below are her eight great-grandparents/);
    assert.ok(!/post an answer below/.test(collab), "sign-ups go on the registration post, not here");
    const reg = g2gBody(c, d).text;
    assert.match(reg, /post an answer below.*You can still sign up here after the week has started\./);
    assert.ok(!/great-grandparents/.test(reg));
});

test("two G2G posts: Space page, Discord, and the after-reveal email use the collaboration post once it exists", () => {
    const before = challenge12();
    const space0 = spacePage(before, derive(before)).text;
    assert.ok(space0.includes("*'''Sign up''': {{G2GLink|2103482}}"));
    assert.match(space0, /\*'''Collaborate''': \{\{Discord\|\d+\|\d+\}\} \(the G2G collaboration post opens the morning of kick-off\)/);
    assert.match(discordStart(before, derive(before)).text, /^\[G2G sign-up post\]\(https:\/\/www\.wikitree\.com\/g2g\/2103482\) \| \[Free space page\]/m);
    const after = { ...challenge12(), collabG2gId: "2200001" };
    const space1 = spacePage(after, derive(after)).text;
    assert.match(space1, /\*'''Collaborate''': \{\{G2GLink\|2200001\}\} '''\|''' \{\{Discord/);
    assert.match(space1, /brick wall bounties in the G2G collaboration post \{\{G2GLink\|2200001\}\}!/);
    assert.match(discordStart(after, derive(after)).text, /^\[G2G collaboration post\]\(https:\/\/www\.wikitree\.com\/g2g\/2200001\) \| \[Sign-up post\]\(https:\/\/www\.wikitree\.com\/g2g\/2103482\)/m);
    assert.ok(revealEmail2(after, derive(after)).text.includes("[G2G challenge post](https://www.wikitree.com/g2g/2200001)"));
});

test("two G2G posts: checklist opens the collaboration post on kick-off morning, hides nothing, and closes both after the Highlights", () => {
    const c = challenge12();
    const items = buildChecklist(c, derive(c)).flatMap((s) => s.items);
    const byId = Object.fromEntries(items.map((i) => [i.id, i]));
    assert.equal(byId["g-g2g"], undefined, "no hiding step");
    assert.ok(!items.some((i) => /\bhid(e|ing)\b/i.test(i.text)));
    assert.equal(byId["h-collab"].due, c.start);
    assert.match(byId["h-collab"].text, /morning, before the Zoom: G2G collaboration post with the eight great-grandparents/);
    const order = items.map((i) => i.id);
    assert.ok(order.indexOf("h-collab") < order.indexOf("h-kickoff"));
    assert.ok(order.indexOf("j-highlights") < order.indexOf("j-close-posts"));
    assert.equal(byId["j-close-posts"].due, byId["j-highlights"].due);
    assert.match(byId["j-close-posts"].text, /registration post and the collaboration post/);
});

test("checklist: daily late sign-ups and bounty steps name the WikiTree+ Team page buttons", () => {
    const c = challenge12();
    const byId = Object.fromEntries(buildChecklist(c, derive(c)).flatMap((s) => s.items).map((i) => [i.id, i]));
    const team = "https://plus.wikitree.com/team.htm";
    assert.match(byId["h-daily-signups"].text, /registration post.*Profiles tab of the Scoreboard.*participant badge.*then press Import users/);
    assert.match(byId["h-daily-bounties"].text, /press Update results/);
    assert.match(byId["i-scoreboard"].text, /press Update results/);
    assert.match(byId["h-last-signups"].text, /Profiles tab.*then press Import users/);
    for (const id of ["h-daily-signups", "h-last-signups", "h-daily-bounties", "i-scoreboard"]) assert.equal(byId[id].href, team, id);
    assert.equal(byId["h-daily-signups"].dueLabel, "daily, 3 Dec to 10 Dec");
});
