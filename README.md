# Challenge Kit

Ready-to-paste text for the monthly WikiTree Challenge. Type in the guest's WikiTree ID and a few details, and the kit
writes the hold templates, the Space page, the Calendar section, the G2G post and its eight answers, the guest email, the
captain request email, a calendar file, and a checklist with dates counted from kick-off.

**Version 1.2.0, released 7 December 2026.**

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

Post the G2G post first: its post number goes into the form, and the Space page, hold notes, calendar section, and calendar
file all use it.

### The tabs

| Tab | What you get |
|---|---|
| Great-grandparents | The eight, in the G2G order (paternal first), with their WikiTree IDs |
| Hold and notes | The Hold Request template and the Research Notes bullet, to paste on each of the eight profiles |
| Space page | Markup for the challenge's Space page |
| Calendar section | The "Week N" section for the year's Calendar page (times in UTC) |
| G2G post | The title, the post, the WikiTree ID/URL and Tags fields, and the eight answers to add and then hide. G2G is a formatted-text editor, so use **Copy formatted** (the answers have no number: you type the 1. to 8.) |
| Emails | The Links & Details email to the guest, the project leaders email (to the Google groups), the Resources email to the guest after the reveal, and (last) the captain request to past captains. Each one has **Copy formatted**; paste it into Gmail |
| Discord | The `#current-challenge` starting message, the Team Assistance thread message, and the ChatExtract command |
| Calendar file | A `.ics` file for the three Zooms and the reveal (import it yourself) |
| Badges | The five challenge badges: badge ID, the comment to copy (with its link written for the Edit Badges page), where the list of people comes from, and a link to Edit Badges. For the participants, bounty hunters, and winners, "Get the list" reads their WikiTree IDs (from the Challenge Tracker, the bounty sheet, and the WikiTree+ Scoreboard), ready to copy one per line or with commas, with a paste box when a sheet cannot be read. The Challenge Tracker and bounty sheet links are typed into Standing details and kept in the browser only |
| Checklist | Your working checklist, dated from kick-off and split into sub-sections, with a copy for Google Sheets |

### The unlock code

The page opens only after the team's unlock code is typed. Capitals, spaces, and hyphens do not matter. The code is not in any
file: `js/config.js` holds only a salted, slow hash of it. To change the code (for example if it gets out), ask Claude for a new
one: it replaces the three `GATE` values in `js/config.js`, you upload `js/config.js`, and every browser asks again. This is a
soft gate that keeps casual visitors out, not strong security, because the page is static files that anyone with the address
can read.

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
js/blocks/badge-lists.js
js/blocks/badges.js
js/blocks/calendar.js
js/blocks/discord.js
js/blocks/emails.js
js/blocks/g2g.js
js/blocks/hold.js
js/blocks/ics.js
js/blocks/leaders-email.js
js/blocks/reveal-email.js
js/blocks/space.js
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

104 tests (run on Node 26; no packages to install). They check each block against your real Challenge 12 examples. The private examples (the guest
email with the StreamYard link) are read from `~/code/docs/challenge-kit/examples/`; the tests that need them are skipped
if the files are missing.

To try the page on your computer:

```bash
npm run serve
```

then open `http://localhost:8000/`. Everything except the WikiTree lookup works there.

## Privacy

- The only network call is the read-only WikiTree lookup (the public API, and the Apps login if you press Apps).
- Team members' personal email addresses are not in the files; the Cc box for the after-reveal email keeps them in your browser only.
- Nothing you type leaves your browser. There is no analytics.
- Only the guest's eight great-grandparents are looked up, and only living-status, names, and dates already public on WikiTree are used.

## Credits

Created by Robinson-27225 with Claude. Uses `WikiTreeAPI.js` from the WikiTree Tree Apps, and the WikiTree Developers
Style Guide colors.
