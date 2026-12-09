// The challenge Space page, built from Azure's real Challenge 12 page. Only guest-specific and month-specific
// values change. Everything members add during the week (finds, military profiles, free-space pages,
// cemeteries, post links) starts empty, the way the page starts. Locations can be pasted in.
import { dayMon } from "../dates.js";
import { checker } from "../derive.js";

const AC = "WikiTreeChallenge\\ActiveChallenge"; // the backslash is part of the WikiTree+ ProfileList name

// Channel rows of the "WikiTree Posts" table: image file, link, label, comment tag, and the empty-link pattern.
const CHANNELS = [
    ["PFWC-1.png", "https://www.facebook.com/WikiTreeOfficial", "@WikiTreeOfficial", "facebook", "https://www.facebook.com/WikiTreeOfficial/posts//"],
    ["PFWC-23.png", "https://twitter.com/WTChallenge", "@WTChallenge", "twitter", "https://x.com/WTChallenge/status//"],
    ["PFWC-12.png", "https://genealysis.social/@wikitree", "@WikiTree", "mastodon", "https://genealysis.social/@wikitree//"],
    ["PFWC-30.png", "https://bsky.app/profile/wikitree.bsky.social", "@WikiTree", "bluesky", "https://bsky.app/profile/wikitree.bsky.social/post//"],
    ["PFWC-4.png", "https://www.linkedin.com/company/wikitree/", "@WikiTree", "linkedin", "https://www.linkedin.com/feed/update/urn:li:activity:/"],
    ["PFWC-2.png", "https://www.instagram.com/wikitreers/", "@WikiTreers", "instagram", "https://www.instagram.com/p//"],
    ["PFWC-31.png", "https://www.threads.net/@wikitreers", "@WikiTreers", "threads", "https://www.threads.net/@wikitreers/post//"],
    ["PFWC-6.png", "https://www.youtube.com/wikitreers/", "@WikiTreers", "youtube", "https://www.youtube.com/post//"],
    ["PFWC-39.png", "https://www.reddit.com/r/wikitree/", "r/wikitree", "reddit", "https://www.reddit.com/r/wikitree/comments//"],
];

function postsTable() {
    const rows = CHANNELS.map(([img, link, label, tag, empty], i) => {
        const cells = Array.from({ length: 10 }, () => `|[${empty} Link]`).join("\n");
        return `|-\n|align=center${i === 0 ? " width=65" : ""}|{{Image|file=${img}|size=50\n|link=${link}}}<!---${tag}--->${label}\n${cells}`;
    });
    return `{| border="1" \n!Channel!!Open!!Week<br>out!!Two<br>days!!Kick-Off!!Chat!!Halfway!!Winding<br>Down!!Wrap-Up!!Reveal!!Highlights\n${rows.join("\n")}\n|}`;
}

export function spacePage(c, d, slots = []) {
    const k = checker();
    const g = c.guest;
    const guestName = k.need(g.name, "Guest name");
    const bio = k.need(g.bio, "Guest bio");
    const captainName = k.need(c.captain.name, "Captain name");
    const captainId = k.need(c.captain.id, "Captain WikiTree ID");
    const g2g = k.need(c.g2gId, "G2G registration post number");
    const channel = k.need(c.discordChannelId, "Discord channel ID");
    // The collaboration post exists from kick-off morning; until then its lines say where it will be.
    const collab = String(c.collabG2gId || "").trim();
    const collaborate = collab
        ? `*'''Collaborate''': {{G2GLink|${collab}}} '''|''' {{Discord|${c.standing.discordServerId}|${channel}}}`
        : `*'''Collaborate''': {{Discord|${c.standing.discordServerId}|${channel}}} (the G2G collaboration post opens the morning of kick-off)`;
    const claimIn = collab ? `the G2G collaboration post {{G2GLink|${collab}}}` : "the G2G collaboration post";
    const revealId = k.need(c.revealYoutubeId, "Reveal YouTube video ID");
    const s = d.sessions;
    const zoom = c.standing.zoomId;
    const tag = d.playlistTag;
    const noteLines = (g.notes || "").split("\n").map((l) => l.trim()).filter(Boolean);
    const notes = (noteLines.length ? noteLines : [""]).map((l) => `*${l}`).join("\n");
    const locations = (c.locations || "").trim() || "#";
    // Each session line is its Zoom link until its replay video ID is in the form, then the replay. This is the one place
    // replays are linked: the G2G post and the Discord message point here.
    const sessionLine = (replayId, session, label, replayLabel) =>
        String(replayId || "").trim()
            ? `*{{YouTube|${String(replayId).trim()}|${replayLabel}|playlist=${tag}}}`
            : `*{{Zoom|${zoom}|${session.short} ${session.etLabel}/${session.utc} ${label}}}`;
    const kickoffLine = sessionLine(c.kickoffReplayId, s.kickoff, "Kick-off", "Kick-off replay");
    const chatLine = sessionLine(c.chatReplayId, s.chat, "Weekend Chat", "Weekend Chat replay");
    const wrapLine = sessionLine(c.wrapReplayId, s.wrap, "Wrapup", "Wrap-up replay");
    const bounty = slots.filter((s) => s.status === "ok").map((s) => `#[[${s.wtid}|${s.full}]]`).join("\n");

    const text = `[[Category:WikiTree Challenge ${c.year} Work Pages]]
== WikiTree Challenge ${d.number} ==
*[[Help:WikiTree Challenge]] '''|''' {{YouTube|TD_GuMIwjW4|Intro to the WikiTree Challenge}}
*[[Help:Discord]]: {{YouTube|u_JhDioK1aE|What is Discord?}}
*[[:Category:WikiTree Challenge Guest Stars]]
*[[#Guest_Star|Guest Star]]: '''[[${g.id}|${guestName}]]'''
*[${d.captainBadgeUrl} Team Captain]: [[${captainId}|${captainName}]]
*'''Sign up''': {{G2GLink|${g2g}}}
${collaborate}
*'''[${d.scoreUrl} Score sheet]''' - update once an hour, connections refresh twice an hour, though the score sheet won't reflect that
=== Guest Star ===

[[${g.id}|${guestName}]] ${bio}
----

Here is a video explaining how to find missing connections for our guest: {{YouTube|rJjmJdPMxNQ}}

==== Notes from Guest Star ====
${notes}

=== Ask For Help ===
==== Needs Work ====
While working, you can add maintenance categories to profiles as needed: Challenge Maintenance Categories.
If there are profiles that need extra work or are in countries you're not comfortable in, feel free to list them below.
[[:Category: WikiTree Challenge, Maintenance Categories|WikiTree Challenge, Maintenance Categories]]:
*'''Needs Work:''' [[:Category: WikiTree Challenge, Needs Biography|Biography]] | [[:Category:WikiTree Challenge, Needs Profiles Created|Profiles Created]] | [[:Category:WikiTree Challenge, Needs GEDCOM Cleanup|GEDCOM Cleanup]] | [[:Category: WikiTree Challenge, Needs Military Template|Military Template]]
*'''Needs Records:''' [[:Category:WikiTree Challenge, Needs Birth Record|Birth]] | [[:Category:WikiTree Challenge, Needs Marriage Record|Marriage]] | [[:Category:WikiTree Challenge, Needs Death Record|Death]] | [[:Category:WikiTree Challenge, Needs More Records|More]]

==== Photographs ====
: Note: Please check with [[Robinson-27225|Azure Robinson]] or [[Langholf-2|Eowyn Langholf]] , if there are any questions about the images being protected by copyright [[Help:Photos_FAQ#How_do_you_know_if_you_have_permission_to_upload_a_photo.3F|Help Section]] first, and you can also check the website's Terms of Service.
Please be sure to sign your entries with '''{{blue|<nowiki>~~~~</nowiki>}}''' so we know who submitted the help request.
#
==== FamilySearch Image Look-ups ====
FamilySearch is only licensed to share some images from their FamilySearch Centers and cannot make them available across the Internet. Post those requests here for someone to visit one of their [https://www.familysearch.org/centers/locations/ 5,000 centers or 1,500 affiliate libraries] to download the image.
Please be sure to sign your entries with {{blue|'''<nowiki>~~~~</nowiki>'''}} so we know who submitted the help request.
#
=== Share Discoveries===
====Locations====
List any countries you find within ${d.pn.poss.toLowerCase()} '''[${d.cc7Url} CC7]''' here:
${locations}

==== Interesting Finds ====
Share any interesting stories that you find here! Please be sure to end with 4 tildes ({{blue|'''<nowiki>~~~~</nowiki>'''}}) so we know who submitted the find!

#

====Notables====
#[https://plus.wikitree.com/default.htm?report=srch1&Query=cc7%3D${g.id}+notables&MaxProfiles=5000&Format= Within CC7]:
##
#[https://plus.wikitree.com/default.htm?report=srch1&Query=ancestors%3D${g.id}+notables&MaxProfiles=5000&Format= Ancestors]:
##


==== [[Project:Military_and_War|Military Profiles]] ====
Share profiles for any military individuals here!
#[[Project:Roll of Honor|Roll of Honor]] (KIA, WIA, MIA, POW, DWP, DOW, DOD, DMS) See [[Template:Roll of Honor|<nowiki>{{Roll of Honor}}</nowiki>]] Sticker
#'''1700-1799'''
###
##[[Project:French and Indian War|French & Indian War]] (1754-1763) See [[Template:French and Indian War|<nowiki>{{French and Indian War}}</nowiki>]] Sticker
##[[Project:1776|Revolutionary War]] (1773-1789) See [[Template:1776_Sticker|<nowiki>{{1776 Sticker}}</nowiki>]]
###
#'''1800-1899'''
##[[Project:War of 1812|War of 1812]] (1812-1815) See [[Template:War_of_1812|<nowiki>{{War of 1812}}</nowiki>]] Sticker
###
##[[Project:Mexican American War|Mexican American War]] (1846-1848) See [[Template:Mexican-American War|<nowiki>{{Mexican-American War}}</nowiki>]] Sticker
###
##[[Project:US Civil War: War Between the States|US Civil War]] (1861-1865) See [[Template:US Civil War|<nowiki>{{US Civil War}}</nowiki>]] Sticker
###
##[[Project:Spanish-American War|Spanish-American War]] (1898-1899) See [[Template:Spanish-American War|<nowiki>{{Spanish-American War}}</nowiki>]]
#'''1900-1999'''
##[[Project:The Great War 1914-1918|World War I]] (1914-1918) See [[Template:The Great War|<nowiki>{{The Great War}}</nowiki>]] Sticker
###
## [[Project:World War II|World War II]] (1939-1945)
###
##[[Project:Korean Conflict|Korean War]] (1950-1953) See [[Template:Korean War|<nowiki>{{Korean War}}</nowiki>]] Sticker
###
##[[Project:Vietnam War|Vietnam War]] (1955-1975) See [[Template:Vietnam War|<nowiki>{{Vietnam War}}</nowiki>]] Sticker
##[[Project:War in Afghanistan|War in Afghanistan]] See [[Template:War in Afghanistan|<nowiki>{{War in Afghanistan}}</nowiki>]] Sticker
###
##[[Project:Iraq War|Iraq War]] See [[Template:Iraq_War|<nowiki>{{Iraq War}}</nowiki>]] Sticker
###

==== Free Space Pages ====
[[Help:Free-Space Profile|Free-space profiles]] are wiki pages for supplementing family history. They're "anything pages" — free space for genealogy.
#


===== [[Project:Cemeterist|Cemeteries]] =====
#

===== [[Project:ONS|Name Studies]] =====
#
===== [[Project:OPS|Place Studies]] =====
#

=== Bounty Opportunities ===
==== Connections ====
: These links are added at the beginning of the week by [[Robinson-27225|Azure]] or [[Langholf-2|Eowyn]]. The first person who makes a unique connection for an individual wins the bounty points for that person. Remember to claim any connection bounties in ${claimIn}
${bounty}

==== Brick Walls ====
:These links were added by [[Marsh-9608|Celia Marsh]]. Remember to claim any brick wall bounties in ${claimIn}!
#

=== Event Schedule and Links ===
${kickoffLine}
${chatLine}
${wrapLine}
*{{YouTube|${revealId}|${s.reveal.short} ${s.reveal.etLabel} Reveal|playlist=${tag}}}

=== Outreach ===
{{YouTube|Ou0f-yYmhx0|Share WikiTree on your social media}}


<center>Hashtags: '''{{green|#WTChallenge}}''' '''{{green|#CollaborativeGenealogy}}''' </center>
==== WikiTree Posts ====
${postsTable()}

==== Participant Posts ====
Use the following images or contact [[Robinson-27225|Azure]] if you would like to have an image created.
{|
|[[Image:WikiTree_Challenge_${c.year}_Challenge_${d.number}-1.png|150px]]
|[[Image:WikiTree_Challenge_${c.year}_Challenge_${d.number}-2.png|150px]]
|}
The [[Space:WBE_Share_Page|WBE Share Page]] builds a shareable summary of what you have contributed, ready to post.
<!---
{| border="1"
!Member!!Date!!Posts
|-
|[[Robinson-27225]]|| ||
|}
--->

${RESOURCES(AC)}`;

    k.note("Set in the page settings, not in this markup: the guest's photo as the primary image, WikiTree_Media-4.jpg as the background, the project account as profile manager, and the trusted list (see the checklist).");
    if (!collab) k.note("The Collaborate line and the bounty claim lines name the G2G collaboration post without a link until its number is in the form. After posting it on kick-off morning, add the number and update those lines on the page.");
    k.note("Each Zoom line is the Zoom link until its replay video ID is in the form (Kick-off, Weekend Chat, and Wrap-up boxes), then it becomes the replay. This page is the only place replays are linked: the G2G post and the Discord message point to its Event Schedule and Links section.");
    k.note("Brick Walls is left for Celia. Locations, Interesting Finds, Military, Free Space, Cemeteries, and the post links start empty, as the page does.");
    if (!bounty) k.note("The Bounty Connections list is empty until the great-grandparents are loaded.");
    return { text, notes: k.notes };
}

function RESOURCES(AC) {
    return `=== Resources ===
: Please list any resources that you have. We all gain knowledge from each other!
==== General WT Resources ====
* [https://www.wikitree.com/wiki/Help:Editing_Tips Editing Tips] ''This page shows basic markup that can be used on WikiTree profiles and Space pages. Please remember not to use tables on Challenge profiles.
* [[Space:WikiTree_Challenge_Example_Profiles|Example Challenge Profiles]] ''This is a guideline on how the profiles can look.''
* [https://www.wikitree.com/wiki/Space:WikiTree_Browser_Extension WikiTree Browser Extension] ''This addon is great for a lot of things, but the main help for the Challenge is the "auto-bio" button that it puts on the profiles. This will give you basic narrative you can add to. It is also great for adding stickers and cleaning up
*[[Space:WikiTree Sourcer|WikiTree Sourcer]] WikiTree Sourcer is a Browser Extension developed by Rob Pavey and other contributors that helps the user to search for sources and cite them, thus saving a lot of time and manual typing.
*[[Space:WikiTree_Browser_Extension#Automatic_GEDCOM_Cleanup_.28AGC.29|GEDCOM clutter]]. Let your team captain know if you need help learning one of these features!
* The [https://www.wikitree.com/wiki/Category:Background_Images Background Images Category] contains pages that you can find a large variety of background images on. Most of them are tiled (repeatable) images.
* [https://www.wikitree.com/wiki/Help:WikiTree_Plus WikiTree+] is valuable for so many things! Here are a few of the search features you can use for challenge profiles: (Go to [https://plus.wikitree.com/default.htm?report=srch1&Query=ProfileList%3D%22WikiTreeChallenge%5CActiveChallenge%22+noparents&MaxProfiles=50000&Format=&PageSize=50 WikiTree+ query for Active Challenge profiles with '''noparents''']. In the "Search" section, look at the "Text search" box and then "Text:" underneath that. Leave the ProfileList parameter and change the text at the end to search for different things. You can copy the text below and paste it in the text box. Click "Get profiles.") Thank you Aleš!!
*# '''Look for Pending merges:''' ProfileList="${AC}" pendingmerge
*# '''Profiles missing the country in a location field:''' ProfileList="${AC}" UnknownCountry
*# '''Not connected to the global tree:''' ProfileList="${AC}" unconnected
*# '''No parents:''' ProfileList="${AC}" noparents
*# '''No spouse:''' ProfileList="${AC}" nospouses
*# '''Notable profiles:''' ProfileList="${AC}" TemplateFull=Notables_Sticker
*# '''Has GEDCOM clutter:''' ProfileList="${AC}" GEDCOMJunk
* [https://www.wikitree.com/index.php?title=Special:MyConnections&c=WikiTree_Challenge_Guest_Stars Connection Finder] If you're not sure where you are working on the tree, this will show you anyone (connected)'s connection to the starting profiles. Just enter the profile you're working on in the box at the top of the page.


==== African-American Resources ====
* Please add the [[Project:US_Black_Heritage#Project_Stickers|<nowiki>{{African-American Sticker}}</nowiki>]] right below the biography heading on all African-American profiles except for notables - notables should have the project box and sticker described here.
* [[Space:US_Black_Heritage:_Preferred_Terminology|US Black Heritage: Preferred Terminology]]
* [[Space:Black_Genealogy_Basics|Black Genealogy Basics]]
* [[Space:Documenting_Enslaved_People_in_WikiTree|Documenting Enslaved People in WikiTree]]
* [[Space:USBH_Heritage_Exchange%2C_How_to_Find_Enslaved_Ancestors|How to Find Enslaved Ancestors]]
* [[Space:African-American_Genealogy_Resources|African-American Genealogy Resources]]
* [[Space:US_Black_Heritage_Resources_by_State|US Black Heritage Resources by State]]

==== Specific Country Resources ====
[[Space:Category-Source|WikiTree Source Library]]`;
}
