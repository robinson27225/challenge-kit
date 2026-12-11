# Challenge Kit

Ready-to-paste text for the monthly WikiTree Challenge. Type in the guest's WikiTree ID and a few details, and the kit
writes the hold templates, the Space page, the Calendar section, the two G2G posts (registration, and collaboration with the eight answers), the guest email, the
captain request email, a calendar file, and a checklist with dates counted from kick-off.

**Version 1.11.0, released 10 December 2026.**

The kit only reads from WikiTree. It never writes to WikiTree, and it never posts, sends, or schedules anything. You paste,
post, send, and import everything yourself.

## How to use it

1. Open the page (bookmark it) and type the team **unlock code** (the computer remembers it; **Lock this page** in the footer forgets it). The footer shows the version.
2. Enter the **guest's WikiTree ID** and press **Look up**. The eight great-grandparents appear on the first tab, with a note
   on any that are private, missing, or living. Those are left out of every block, and the note says why.
3. Pick the **kick-off Thursday**. The year, challenge number, and reveal date fill in (change them if they are wrong). Choose the
   reveal as Thursday at 1pm or Wednesday at 8pm ET, or set another date.
4. Fill in the guest's details, the captain, and the other boxes as you get them. Every tab says what is still missing, and
   shows a **Check before pasting** list under each block.
5. Use each tab's **Copy** button, paste into WikiTree, G2G, or Gmail, and tick the **Checklist** as you go.

Post the G2G registration post first: its post number goes into the form, and the Space page, hold notes, calendar section, and calendar
file all use it.

### The tabs

| Tab | What you get |
|---|---|
| Great-grandparents | The eight, in the G2G order (paternal first), with their WikiTree IDs |
| Hold and notes | The Hold Request template and the Research Notes bullet, to paste on each of the eight profiles |
| Space page | Markup for the challenge's Space page |
| Calendar section | The "Week N" section for the year's Calendar page (times in UTC) |
| G2G posts | Two posts, each with its title, text, and WikiTree ID/URL and Tags fields: the registration post (the Monday about a month before; people sign up by answering) and the collaboration post (kick-off morning, before the Zoom, with the eight answers to add). Both close after the Highlights post. Nothing is hidden any more. G2G is a formatted-text editor, so use **Copy formatted** (the answers have no number: you type the 1. to 8.) |
| Emails | The Links & Details email to the guest, the mass email to previous participants (see below), the project leaders email (to the Google groups), the Resources email to the guest after the reveal, and (last) the captain request to past captains. Each one has **Copy formatted**; paste it into Gmail |
| Discord | The `#current-challenge` starting message, the Team Assistance thread message, and the ChatExtract command |
| Calendar file | A `.ics` file for the three Zooms and the reveal (import it yourself) |
| Badges | The five challenge badges: badge ID, the comment to copy (with its link written for the Edit Badges page), where the list of people comes from, and a link to Edit Badges. For the participants, bounty hunters, and winners, "Get the list" reads their WikiTree IDs (the ticks in the challenge's column of the Challenge Tracker's Participants tab, the bounty sheet helper, and the WikiTree+ Scoreboard), ready to copy one per line (the form Edit Badges takes), with a paste box when a sheet cannot be read. The Challenge Tracker helper and bounty sheet helper links are typed into Standing details and kept in the browser only |
| Checklist | Your working checklist, dated from kick-off and split into sub-sections, with a copy for Google Sheets |

### The unlock code

The page opens only after the team's unlock code is typed. Capitals, spaces, and hyphens do not matter. The code is not in any
file: `js/config.js` holds only a salted, slow hash of it. To change the code (for example if it gets out), ask Claude for a new
one: it replaces the three `GATE` values in `js/config.js`, you upload `js/config.js`, and every browser asks again. This is a
soft gate that keeps casual visitors out, not strong security, because the page is static files that anyone with the address
can read.

### Filling from the Challenge Tracker

**Fill from the Challenge Tracker** (under the guest's WikiTree ID) fills the boxes that are still empty: the guest's email and
social handles (from the year's Calendar tab, the row with the guest's Profile ID), the team captain's WikiTree ID, name, and
email (the Captain column, then the WTC Captains tab, or the year's Participants tab for a first-time captain), and the
after-reveal Cc addresses (from the bounty sheet helper). Anything you already typed is kept, and the page says when the Tracker
has something different. Captains' social handles are not in the Tracker: type them under "Team captain's social handles".

It needs two links in Standing details, both saved in this browser only (never in the uploaded files):
- **Challenge Tracker helper link**: see below.
- **Bounty sheet helper link**: see below.

The old **Challenge Tracker link** box (the sheet's own address) is used only while the helper link is empty, and only works
while the Tracker is shared as "anyone with the link". Clear it once the helper works.

### The Challenge Tracker helper (set up once)

The Challenge Tracker holds participants' email addresses, so it is shared with the team only. A small Apps Script on it hands
the kit only three things: the WikiTree IDs ticked for one challenge on the year's Participants tab (no names or emails), the
guest's row of the year's Calendar tab (email, social handles, and captain), and a team captain's name and email. It gives a
captain's email only for someone on the WTC Captains tab or named in the Captain column of the year's Calendar tab, so a
first-time captain has to be in the Calendar tab's Captain column first. The script is kept outside this repository, in
`~/code/docs/challenge-kit/tracker-helper.gs` (its tests are beside it); its first lines give the steps: open the Tracker,
Extensions, Apps Script, paste the script, Save, Deploy as a Web app (Execute as: Me, Who has access: Anyone), allow it, and
paste the web app link (it ends in `/exec`) into **Challenge Tracker helper link**. One link serves every year, because the kit
asks for the year each time. Version 2 of the script (with the kit's 1.5.0) also hands out every WikiTree ID on the
Participants tab (IDs only), for checking sign-ups. To update: paste the new script, Save, then Deploy, Manage deployments,
edit, Version: New version, Deploy. The link stays the same.

### Sign-ups from the G2G post

People sign up by answering the G2G registration post, all through the week. Open the post and click the
**Challenge sign-ups** bookmark (kept outside this repository, in `~/code/docs/challenge-kit/challenge-signups-bookmarklet.txt`,
with the steps to install it). It lists the WikiTree ID of everyone who answered, leaving out the post's author, with a Copy
button. Paste the list into **Sign-ups from the G2G post** at the top of the Badges tab and press **Check against the
Challenge Tracker**. The kit sorts them into new (add a row), on the tab but not yet ticked (add an X in the challenge's
column), and already ticked. It only reads the Tracker: you add the rows, the emails, and the X's.

### Challenge pack

The **Challenge pack** tab names one folder per challenge, `~/Claude Tasks/challenge-packs/<year>-<number>-<guest>`, for what
Claude needs to pick the MVP (before the Wrap-up) and write the Highlights post. **Save the Scoreboard pages** reads the
Scoreboard, Distances, Profiles, and Connections tabs on WikiTree+ and saves them as one text file in Downloads. The G2G
collaboration post and the Space page (with its change list) are saved by the "Challenge capture" bookmark, kept outside this
repository with its install steps. The chat extract, Zoom transcripts, and the kit's own saved file are added by hand. Files
land in Downloads first; move them to the folder.

### Zoom videos

The **Zoom videos** tab writes the YouTube title, description, and tags for the three Zoom replays from the form, so the text
is done before kick-off. Upload each video right after its Zoom and paste. The notes under each one say whether it is public or
unlisted.

### Mass email to previous participants

The **Emails** tab writes the whole message for the Mass Mail sheet's script. **Copy for the script**, then in the sheet choose
Extensions, Apps Script, paste it over everything in the **Message** file, save, and run `previewMassEmail`, `sendTestEmail`,
and `sendMassEmail` (or use the sheet's Mass mail menu). The script will not send to everyone if the message still has a
[PLACEHOLDER] in it or its kick-off date has passed. The sheet and the sending part of the script are kept outside this
repository, because the sheet holds email addresses.

### Profiles tab check

During the week, **Check the Profiles tab** (Badges tab) reads the Profiles tab of the challenge's WikiTree+ Scoreboard and
lists everyone making new profiles. It shows who WikiTree+ does not count as a participant yet (badge them, then press
Import users on the WikiTree+ Team page) and who is not ticked on the Tracker. It only reads. It works on apps.wikitree.com,
where WikiTree+ lets the kit read the report. If a browser still cannot read it, open the Profiles tab, select everything,
copy, and paste it into the box above the button.

### The bounty sheet helper (set up once a year)

The bounty sheet stays private. A small Apps Script on it hands the kit only column A of one tab (every researcher ID in the Connection, Brick Wall, and Discovery sections) and the
after-reveal Cc addresses. The script is kept outside this repository, in `~/code/docs/challenge-kit/bounty-sheet-helper.gs`,
because it holds the Cc addresses; its first lines give the steps: open the bounty sheet, Extensions, Apps Script, paste the
script, Save, Deploy as a Web app (Execute as: Me, Who has access: Anyone), allow it, and paste the web app link (it ends in
`/exec`) into **Bounty sheet helper link**. From 2027 the bounty sheet holds every year (tabs 2027-1, 2027-2, and so on), so the helper and its link stay the same from year to year. A year before 2027 has its own sheet, its own copy of the script, and its own link (version 2 of the script, from 10 December 2026, reads the whole column and also finds a tab named "2027-1" on a sheet that holds every year). For a challenge in an older year, paste that year's helper link while you work on it. To change the Cc
addresses, edit them in the script and deploy a new version (the link stays the same).

### Saving your work

- The boxes and ticks are remembered **in this browser only** (the guest's name, bio, and so on stay on your computer).
- **Save to file** writes a `.json` copy to keep or move to another computer. **Open a saved file** reads it back.
- **Start over** clears the boxes (a saved file is not touched).
- **Copy for Google Sheet** (on the Checklist tab) copies tab-separated rows: `challenge, phase, id, item, due, status`.
  Paste them into the Google Sheet tab the Morning Brief reads. This is a manual paste, not a live link. Items with no date in
  your checklist are left undated.

### Logging in

The **Apps** button (top right) logs you in the way the other Tree Apps do. Logged in, WikiTree also returns private
profiles you are allowed to see. Logged out works too: the eight great-grandparents are public. The guest's own profile is
semi-private, so WikiTree does not show its name when you are logged out. Type the guest's name in the form.

## Files to upload to the WikiTree Apps server

Upload these, keeping the folder layout:

```
index.html
WikiTreeAPI.js
README.md
CHANGELOG.md
css/app.css
js/app.js
js/ancestors.js
js/checklist.js
js/config.js
js/dates.js
js/derive.js
js/gate.js
js/login.js
js/richtext.js
js/state.js
js/tracker.js
js/blocks/badge-lists.js
js/blocks/badges.js
js/blocks/calendar.js
js/blocks/discord.js
js/blocks/emails.js
js/blocks/g2g.js
js/blocks/hold.js
js/blocks/ics.js
js/blocks/leaders-email.js
js/blocks/mass-email.js
js/blocks/pack.js
js/blocks/reveal-email.js
js/blocks/social-import.js
js/blocks/space.js
js/blocks/zoom-videos.js
```

Do **not** upload `tests/`, `package.json`, or anything from `~/code/docs/challenge-kit/` (those hold your real example
emails and pages).

The page loads Bootstrap and the Roboto fonts from public CDNs. It has no build step. It must be served over http(s): ES
modules do not load from a `file://` address.

Opening the page from `localhost` cannot look up guests: `api.wikitree.com` only answers pages on WikiTree's own domains.
The lookup works once the files are on the Apps server.

## Running the tests

```bash
npm test
```

112 tests (run on Node 26; no packages to install). They check each block against your real Challenge 12 examples. The private examples (the guest
email with the StreamYard link) are read from `~/code/docs/challenge-kit/examples/`; the tests that need them are skipped
if the files are missing.

To try the page on your computer:

```bash
npm run serve
```

then open `http://localhost:8000/`. Everything except the WikiTree lookup works there.

## Privacy

- Network calls are all read-only and happen only when you press a button: the WikiTree lookup (and the Apps login if you press
  Apps), "Fill from the Challenge Tracker", and "Get the list" on the Badges tab (the Challenge Tracker helper, the bounty
  sheet helper, and the WikiTree+ Scoreboard).
- No email address and no private sheet or script link is in the uploaded files (a test checks this). The guest's and
  captain's emails, the Cc addresses, and the sheet and helper links stay in your browser and in your saved file. The Cc
  addresses live in the bounty sheet helper in your Google account.
- The two helpers hand out only what the kit needs, so both sheets can stay private. Anyone who had a helper's link could ask
  it for the same small things (ticked IDs, a guest's or captain's email, the bounty hunters' IDs, the Cc addresses), so keep the
  links to yourself, as you would the sheets.
- Nothing you type is sent anywhere. There is no analytics.
- Only the guest's eight great-grandparents are looked up, and only living-status, names, and dates already public on WikiTree are used.

## Credits

Created by Robinson-27225 with Claude. Uses `WikiTreeAPI.js` from the WikiTree Tree Apps, and the WikiTree Developers
Style Guide colors.
