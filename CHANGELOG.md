# Changelog

Versions before 1.0.0 were the app being tried (0.3.0 was the first one uploaded to the Apps server). The current version is shown in the page footer. To release: change `VERSION`
and `RELEASED` in `js/config.js`, `version` in `package.json`, and add an entry here (a test checks that they agree).
Documentation-only changes (README) do not get a new version.

## 1.0.0 (Released 5 December 2026)
The first release. The footer now says "Released 5 December 2026".
- **Unlock code.** The page asks for the team's unlock code before it opens, so it is only reachable by team members. Only a
  salted, slow hash of the code is stored in `js/config.js`; the code itself is in no file. A computer remembers the code until you
  choose **Lock this page** (footer). Changing the code locks every browser again. This is a soft gate: the page is static files, so
  someone who reads the source could get around it. The page holds nothing private (the guest details are public WikiTree
  information, and what you type stays in your own browser).
- Nothing else in the kit changed from 0.3.2. The Claude skill `challenge-guest-prep` (outside the kit) now matches the bounty
  sheet, whose 12 tabs and Template are all identical (Connection rows 4 to 15, Brick Wall 20 to 28, Discovery 33 to 49, a Grand
  Total, and the points formulas 15, 25, and 10 in every row, shown only when a researcher ID is in column A).

## 0.3.2 (before the first release)
Changes after you tried the calendar file from 0.3.1.
- **Calendar file:** the Location is the bare Zoom link again (what the live events have), and the three Zoom sessions now also
  have the Zoom link in the description, on a second line after the G2G link. Google Calendar moves a Zoom link out of Location
  into its own "Join Zoom Meeting" button either way (0.3.1's "WikiTree Zoom:" text before the link did not stop that), so the
  description keeps the link as plain text. The Calendar file tab says that ChronicleBot (the Discord reminders) could not be
  tested here: check the first reminder it posts.
- **New email: project leaders and groups** (Emails tab, after the guest email), from your real Challenge 12 email. To is the
  project leaders, Cc is the WikiTree Team and the Ambassadors groups, with the subject `Help spread the word: next WikiTree
  Challenge (3-10 Dec) needs your projects!`. The country bullets come from the Locations list in the form (the same one the
  Space page uses). Formatted copy, with the G2G link and the guest's name as links. The group addresses are not in the files
  (they are uploaded to a public server): the To and Cc lines use the names Gmail already knows.
- The checklist step "Project leaders email to the Google group" now opens the Emails tab.

## 0.3.1 (before the first release)
Changes after you tried 0.3.0 on the Apps server.
- **Removed Copy HTML code.** Only **Copy formatted** is left (it worked for you; the HTML one did not).
- **All three emails now copy formatted**, the same way as the after-reveal email: the guest links and details, the after-reveal
  resources, and the past captains request. The To (or Bcc) and Subject lines are shown above each one and are not copied with it.
  The two small tables in the guest email (key dates schedule and social handles) are real tables, and web addresses are links.
  The emails no longer start with a From line (Gmail sends from your open account).
- **Past captains email moved to the bottom** of the Emails tab, since you do not send it every challenge.
- **Discord starting message:** the three thread links are left empty (`[Category Needed]() | [Profiles Needed]() | ...`) so you can
  paste each thread's link in the day before kick-off. The three thread ID boxes are gone from the form.
- **Calendar file:** the three Zoom sessions now have the location `WikiTree Zoom: <the Zoom link>`. Google Calendar was turning a
  location that was only a Zoom link into a "Join Zoom Meeting" button and leaving the Location field empty. This is my best guess
  at a fix and could not be tested against Google Calendar here: please import the new file and tell me what the event shows.

## 0.3.0 (uploaded 4 December 2026, before the first release)
- **Discord tab (new).** The `#current-challenge` starting message (Discord timestamps, threads, links, the CC7 line, the Zoom and
  YouTube list), the WikiTree Team Assistance Needed thread message, and the ChatExtract terminal command with the channel ID and
  folder name filled in. The message matches your Challenge 12 message, including the real Unix times. The session lines have no link of their own: the WikiTree Zoom link at the top of the list covers every session.
- **New Discord fields:** the captain's Discord name, the starting CC7 count, the three thread IDs, and the flags and region line.
- **CC7 CSV:** the Great-grandparents tab has a button that opens the guest in the CC7 Views app (its CSV button gives the file), and
  the checklist has a "Get the CC7 CSV file" step with the same link. The kit cannot download the CSV for you: the CC7 Views app makes it.
- **Bounty sheet:** the Great-grandparents tab has a copy box with the eight IDs for the Connection column (the Profile column fills
  itself in the sheet), and a checklist step with a link if you type the sheet link under Standing details (kept in your browser only,
  not in the uploaded files).
- Checklist: the ChatExtract steps and the Discord steps open the Discord tab; a checklist item can now carry a link.
- A new Claude skill, `challenge-guest-prep` (outside the kit), writes the guest bio, intro, and where the connections reach from the
  CC7 CSV, saves a file the kit opens with **Open a saved file**, runs the chat extract, and loads the great-grandparent IDs and the point formulas (15, 25, 10, only when a participant ID is there) into the bounty tab.

## 0.2.0 (before the first release)
Changes after you tried 0.1.0 on the Apps server.
- **G2G is now formatted text, not Markdown.** The post and each answer are shown formatted. **Copy formatted** puts formatted text on
  the clipboard for the G2G editor; **Copy HTML code** is there in case the editor has a source view. Answers are the name as a link,
  with no number (you add the "1." yourself).
- **G2G form fields.** The last line of the post ("WikiTree profile: ...") is its own field on the G2G form, so it is out of the post text. The G2G tab now has a copy box for the WikiTree ID/URL field (the Space page name) and one for Surnames/Tags (`challenges wikitree_challenge announcements`, plus an **Extra G2G tags** box for guest-specific ones).
- **G2G title** is now `YYYY WikiTree Challenge NN: Help research for NAME`.
- **New: after-reveal Resources email** (Emails tab), built from your real Challenge 11 email: Discord channel, WikiTree Plus
  profile list and CC7 links, Distances, Guest Stars category, G2G post, Space page, fan chart, and the reveal images link. The
  guest-specific lines (a famous connection, a namesake, surname hubs, a book) go in a new **Extra resources** box. It copies as
  formatted text for Gmail. Subject: `WikiTree Challenge Week NN Resources`.
- **New fields:** reveal images link (Google Drive), extra resources, and Cc addresses for the after-reveal email (Standing details,
  kept in your browser only: team members' personal addresses are not in the uploaded files).
- **YouTube playlist by year** (2026 and 2027 built in; a box overrides it). The 2027 ID `PLPnOe6e5b-Qg` is used as you gave it.
- **Checklist:** Halfway post on the Sunday and Winding Down on the Tuesday; the midweek brick-wall step goes with the Halfway post;
  ChatExtract wording; a Drive-link step and the after-reveal email step; the G2G post is labelled as the Monday a month before.
- Space page: removed the "check the Resources lines" note (you confirmed them) and the kick-off line note is shorter.

## 0.1.0 (before the first release)
First version. One page, one guest at a time. Nothing is written to WikiTree, nothing is posted, sent, or put on a calendar:
the kit only produces text and one `.ics` file.
- **Great-grandparents.** Reads the guest's three generations up (read-only WikiTree API) and lists the eight great-grandparents in
  the same order as the G2G post. A private, missing, or living great-grandparent is named in a note and left out of every block.
- **Hold template and research note** for each great-grandparent, matching the real Challenge 12 profiles.
- **Space page** markup built from the real Challenge 12 page, **Calendar section** (Week N, times in UTC as in the real section),
  **G2G post** with the eight answers, **guest email**, and the **captain request email**.
- **Calendar file (`.ics`)** for the Kick-off, Weekend Chat, Wrap-up, and Reveal, matching the events already on the WikiTree Events calendar.
- **Checklist** from Azure's working checklist, with dates counted from kick-off, Export and Import (JSON), and a copy for Google Sheets.
- **Save to file / Open a saved file / Start over**, and the form is remembered in the browser.
- Apps login button ("Logged out" or "Logged in as ..."), so private profiles you are allowed to see can be read.
