# Changelog

Versions before 1.0.0 were the app being tried (0.3.0 was the first one uploaded to the Apps server). The current version is shown in the page footer. To release: change `VERSION`
and `RELEASED` in `js/config.js`, `version` in `package.json`, and add an entry here (a test checks that they agree).
Documentation-only changes (README) do not get a new version.

## 1.14.0 (Released 10 December 2026)
- **New "Social posts" tab.** It makes the file the Social Scheduler's new **Import a challenge** button reads, so all of the
  challenge's posts go into the Scheduler in one go. The tab shows each post (stage, date, time), the values the Scheduler's
  `WTC_` templates will use (week, guest, dates, date, time, his/her/their, YouTube id, G2G post numbers), and a Download button.
  The file is named `social-import-YYYY-NN.json` and the challenge is named `WTC YYYY NN` (for example `WTC 2027 01`). The file
  holds values and times only; the wording stays in your Scheduler templates. It never holds an email address or a link.
- **Times:** every post is set for 5:30am Pacific (the kit works out UTC for you, winter or summer). The Scheduler lets you change
  each time before scheduling, for a challenge that starts at a different hour or day.
- **G2G numbers by stage:** Registration Open through Two Days use the registration post; Kick-Off through Wrap-Up use the
  collaboration post; Highlights uses the new "G2G Highlights post number" box. A stage whose post number is not known yet is left
  out of the ticked rows with a note, so you can import it later.
- **The Short** carries a stand-in YouTube id. After you publish the Short, put the real link into the queued posts with the
  Scheduler's **Replace text in queued posts**.
- **Checklist:** the Registration Open step now says to import the file into the Scheduler, and the "6am" social post steps say
  5:30am PT. A note appears when the start is not a Thursday.

## 1.13.0 (Released 10 December 2026)
- **One bounty sheet for every year.** From 2027 the bounty tabs are named by year and challenge number (2027-1 to 2027-12), so
  the kit says "tab 2027-1" in the checklist, the Badges tab, and the Connection IDs note, and reads that tab. Before 2027 (the
  December 2026 challenge) it still uses the plain tab number on that year's own sheet. The Template tab keeps the totals in
  columns G and H, so the Discovery section can have as many rows as it needs.
- **Checklist:** the yearly bounty step now says to make the year's twelve tabs from the Template.

## 1.12.0 (Released 10 December 2026)
- **Badges tab: each card shows the badge's name** (for example "WikiTree Challenge 2026 Bounty Hunter"), as the Award/Remove
  User Badges page lists it, with **Copy badge name** and **Copy badge ID** buttons. The ID is in the notes under the comment.
- **Bounty hunters now include all three sections** (Connection, Brick Wall, and Discovery). The kit reads the whole of column A
  of the tab and keeps only the WikiTree IDs, so it does not matter where each section starts or how long Discovery grows. The
  helper script (`bounty-sheet-helper.gs`, outside the kit) is version 2: paste it over the old one and deploy a new version.
  It also finds a tab named "2027-1" if the bounty sheet ever holds every year.
- **New: Challenge week results** box with the MVP's WikiTree ID and name. They are saved with the kit file and shown on the
  MVP badge card, with a button to copy the ID.
- **Badge timing:** the last late sign-ups check (badge, row and X, Import users) is now the first thing on Wrap-up day, before
  the Wrap-up, because the Scoreboard stops counting new participants when the challenge ends (the old step after the Highlights
  post is gone). Winners and bounty hunters are badged after the Wrap-up and the last bounty points (bounty points still count
  after the challenge ends).
- **New step after the Wrap-up:** say on `Help:WikiTree_Challenge` and on the G2G posts that the challenge has ended.
- **Checklist letters:** the sections are lettered in order every month, so the list starts at A (before, a month without the
  yearly setup started at B).
- **Checklist: graphics.** The two graphics steps are now one: ask Claude to make the challenge graphics (the saved kit file and a
  headshot go in the challenge pack folder). A new step after the reveal asks Claude for the Highlights images with the final numbers.

## 1.11.0 (Released 10 December 2026)
- **Emails tab: the mass email to previous participants.** It is written from the form, and **Copy for the script** copies the
  whole message (the subject, the plain text, and the formatted text) ready to paste over the Message file of the Mass Mail
  sheet's script. Nothing has to be edited by hand for a new challenge. The list and the sending stay in the Mass Mail sheet.
- **Checklist:** the previous participants step opens the Emails tab.

## 1.10.0 (Released 10 December 2026, as part of 1.11.0)
- **New tab: Zoom videos.** The YouTube title, description, and tags for the Kick-off, Weekend Chat, and Wrap-up replays, all
  written from the form before kick-off. Each has its own Copy buttons, and a note saying whether the video is public or
  unlisted and when to tag the guest. The G2G link changes from the sign-up post to the collaboration post by itself.
- **Checklist:** a step on the Wednesday before to read through the text, and each "Upload the video" step opens the new tab.
- **Checklist:** the mass email steps match the new Mass Mail sheet. There is no `PROP` name to change for each challenge.

## 1.9.1 (Released 9 December 2026)
- **ChatExtract command now writes into the challenge pack folder.** The command on the Discord tab saves to
  `~/Claude Tasks/challenge-packs/<year>-<number>-<guest>/chat-extract` (it was `Discord Archive/WTC/ch-<number>-<guest>`).
  The Challenge pack tab and checklist already name that folder.

## 1.9.0 (Released 9 December 2026)
- **New tab: Challenge pack.** One folder per challenge on your Mac (`~/Claude Tasks/challenge-packs/<year>-<number>-<guest>`)
  holds everything Claude needs to pick the MVP and write the Highlights post. The tab names the folder, lists what goes in it
  and where each piece comes from, and has a **Save the Scoreboard pages** button: it reads the Scoreboard, Distances,
  Profiles, and Connections tabs on WikiTree+ and saves them as one text file ("WTC 2027-1 scoreboard 20270128-0905.txt").
- **Checklist:** a folder step on the Wednesday before (with the kit's saved file in it), "Fill the challenge pack for the MVP"
  before the Wrap-up, and "Fill the challenge pack again" after the reveal. The "give Claude" lists for the MVP and the
  Highlights post now point to the pack folder.
- **"Challenge capture" bookmark** (kept outside the kit, with its install steps): on the G2G collaboration post it saves every
  answer and comment (names, WikiTree IDs, dates, links) from all pages; on the Space page it saves the list of every change
  (who, when, the edit note, and the G2G answers) and the page's wiki text. Files are named "WTC <year>-<number> <what> <date-time>.txt".

## 1.8.2 (Released 8 December 2026)
- "Check the Profiles tab" has a paste box for when the browser cannot read WikiTree+ ("Failed to fetch"): open the
  Profiles tab, select everything, copy, paste, and check. The button then uses what was pasted and reads nothing from
  WikiTree+. Tested with a copy of the real Challenge 12 report (all 281 rows read).

## 1.8.1 (Released 8 December 2026)
- "Check the Profiles tab": when WikiTree+ cannot be reached, the message now gives the browser's reason and says to try
  again, instead of wrongly saying the kit is not on apps.wikitree.com.

## 1.8.0 (Released 8 December 2026)
- **New on the Badges tab: "Check the Profiles tab".** It reads the Profiles tab of this challenge's WikiTree+ Scoreboard
  and lists everyone making new profiles, with how many each has made. Two lists to copy: people WikiTree+ does not count as
  participants yet (badge them, then Import users on the Team page), and people not ticked on the Tracker (a new row, or an
  X). If the Tracker helper cannot be read, the WikiTree+ part still shows. The kit only reads; you make the changes.
  It works on apps.wikitree.com (WikiTree+ allows the kit there); a copy opened anywhere else cannot read the report.

## 1.7.1 (Released 8 December 2026)
- **Checklist: the WikiTree+ Team page steps.** A daily step from Kick-off to Wrap-up checks for late sign-ups on the G2G
  registration post and on the Profiles tab of the Scoreboard. For each newcomer it lists the Tracker row and X, then the
  participant badge (they only count once badged), then **Import users** on the WikiTree+ Team page. A second daily step and
  the "Scoreboard and bounty points" step say to press **Update results** after giving bounty points, so the Scoreboard
  picks them up. The last late sign-ups check, after the Highlights post, now covers the Profiles tab and Import users too.
  Each of these steps links the Team page.

## 1.7.0 (Released 8 December 2026)
- **Two G2G posts per challenge, so nothing is hidden any more** (your new procedure, 8 December 2026):
  - **Registration post**, the Monday about a month before kick-off. People sign up by answering it, all through the week
    (the post now says they can still sign up after the week has started). It no longer holds the eight answers.
  - **Collaboration post**, the morning of kick-off before the Zoom, titled "Research for ... happening now". It holds the
    eight great-grandparents as answers, is where finds and bounty claims go, and sends anyone not signed up to the
    registration post.
  - Both close after the Highlights post.
- **New box: G2G collaboration post number.** Once it is in, the Space page's Collaborate line and bounty claim lines, the
  Discord message's G2G links, and the after-reveal email link to the collaboration post. The Space page also has a new
  "Sign up" line for the registration post.
- **Checklist:** the hide and unhide step is gone; a kick-off morning step posts the collaboration post; after the
  Highlights post, a late sign-ups step (bookmark again, Tracker, badges) and then "Close both G2G posts". The key dates
  list the collaboration post and the closing.
- The G2G tab is now "G2G posts", with both posts and the eight answers under the collaboration post.

## 1.6.0 (Released 8 December 2026)
- **Replays are linked in one place: the Space page.** The G2G post ends with a line pointing to the Space page's Event
  Schedule and Links section, and the Discord starting message's link reads "Zoom links and replays" (replays go on the Space
  page after each session). Neither needs editing after the Zooms any more.
- **New boxes: Weekend Chat and Wrap-up replay video IDs** (beside the Kick-off one). Each turns its Zoom line on the Space
  page into the replay.
- **Checklist:** after each Zoom, one step instead of three places: put the replay's video ID in the form and paste the updated
  Event Schedule and Links section on the Space page.

## 1.5.0 (Released 7 December 2026)
- **Sign-ups from the G2G post** (top of the Badges tab). Paste the list from the new "Challenge sign-ups" bookmark and press
  "Check against the Challenge Tracker": the kit sorts everyone who answered the registration post into new (add a row), on the
  tab but not yet ticked (add an X in the challenge's column), and already ticked, each ready to copy. It only reads the
  Tracker; you make the changes. Emails for new rows are still added by hand.
- **The Challenge sign-ups bookmark** (kept outside the kit, in `~/code/docs/challenge-kit/`): on the G2G registration post it
  lists the WikiTree ID of everyone who answered, leaving out your own answers, with a Copy button.
- **Tracker helper version 2** adds the list of every WikiTree ID on the Participants tab (IDs only), which the check needs.
  Paste the new script and deploy a new version; the link stays the same.
- **New checklist step** on the Wednesday before: sign-ups into the Tracker, before hiding the participant answers.

## 1.4.0 (Released 7 December 2026)
- **The Challenge Tracker can be shared with the team only.** A small Apps Script on the Tracker (the "Tracker helper") hands
  the kit only what it uses: the WikiTree IDs ticked for the challenge (no names or emails), the guest's Calendar row (email,
  handles, and captain), and a team captain's name and email (only for someone on the WTC Captains tab or in the Calendar
  tab's Captain column). "Fill from the Challenge Tracker" and the Participants "Get the list" read through it.
- **New Standing details box: Challenge Tracker helper link.** Set up once; one link serves every year. The old Challenge
  Tracker link box is used only while the helper link is empty (and only while the Tracker is shared by link).
- **Checklist wording for participants** (Wednesday before, and the Participants badge card): the participants are the rows with
  an X in the column headed with the challenge number on the year's Participants tab (columns G to R are headed 12 down to 1), the
  same way "Get the list" reads them since 1.3.0.

## 1.3.0 (Released 7 December 2026)
- **Participants list fixed.** It now takes everyone with an X in the challenge's column of the year's Participants tab
  (columns G to R are headed 12 down to 1), not the count in column B. Challenge 12 gives 37, as on the sheet. The kit checks
  that the column is headed with the challenge number before it trusts the ticks.
- **Bounty hunters through an Apps Script.** A small script on the bounty sheet (the "bounty sheet helper") hands the kit only
  the Brick Wall IDs of one tab, so the sheet stays private. Set it up once a year and paste its link into Standing details.
- **Fill from the Challenge Tracker** (button under the guest's WikiTree ID). Fills the empty boxes only:
  - the guest's email and social handles, from the year's Calendar tab;
  - the team captain's WikiTree ID (when empty), name, and email, from the WTC Captains tab (or the Participants tab for a
    first-time captain);
  - the after-reveal Cc addresses, from the bounty sheet helper.
- **New boxes:** guest's email, team captain's email, and team captain's social handles. The guest's email fills the To line of
  the guest email and the after-reveal email. All of these stay in your browser and your saved file, never in the uploaded files.

## 1.2.1 (Released 7 December 2026, not uploaded)
- **One copy button for the badge lists:** "Copy IDs, one per line", the form the Edit Badges page takes (you checked it on
  7 December 2026). The "with commas" button is gone.

## 1.2.0 (Released 7 December 2026)
- **Badge lists, ready to copy.** The Participants, Bounty hunters, and Winners cards on the Badges tab each have a "Get the list"
  button that reads the WikiTree IDs, shows how many people there are, and copies them one per line or with commas:
  - Participants: column A of the year's Participants tab of the Challenge Tracker, for the rows of this challenge.
  - Bounty hunters: the Researcher's ID cells of the Brick Wall Bounties section (rows 20 to 28) of the challenge's tab of the
    bounty sheet.
  - Winners: places 1 to 5 on the WikiTree+ Scoreboard, with names and points to check (a tie for fifth keeps everyone in it).
- **Paste box for each list.** When a sheet cannot be read (the bounty sheet is private), paste the cells instead: the kit keeps
  only the WikiTree IDs, once each.
- **New Standing details box: Challenge Tracker link.** Saved in this browser only and never in the uploaded files, because anyone
  with the link can see participants' email addresses. The kit asks Google only for column A of this challenge's rows.

## 1.1.1 (Released 7 December 2026)
- **MVP before the Wrap-up.** The chat extract, "Pick the MVP with Claude" (with the Kick-off and Weekend Chat transcripts), and
  the MVP badge now come before the Wrap-up Zoom, where the MVP is announced.
- **Highlights draft after the reveal.** "Draft the Highlights post with Claude" moved from I to J, due the Friday after the reveal,
  just before the Highlights posts (with all three Zoom transcripts).
- **Badges use the Edit Badges page** (sysops only): no 15-person limit, and the comment keeps its link. Every badge comment is now
  written with the link as HTML, the way that page shows it (`<a href="/wiki/Help:WikiTree_Challenge">WikiTree Challenge</a>`),
  and every badge step links to `Special:EditBadges`.
- **MVP badge comment** added: your wording.
- **Last step in J** now reads "Update the Challenge Tracker with the final stats from the Scoreboard" (was "Update the Tracker
  and the project overview").

## 1.1.0 (Released 7 December 2026)
Checklist changes from your review of 7 December 2026.
- **New Badges tab.** The five badges with their IDs (`challenge_captain_26`, `challenge_26`, `challenge_bounty_26`,
  `challenge_winner_26`, `challenge_mvp_26`, with the year from the form), your comment for each ready to copy, where the list of
  people comes from, and a link to the Award Badge page. The MVP comment is a placeholder until you send the wording.
- **Section C is split into sub-sections:** G2G post, CC7, Space page, Calendars and the Help page, Great-grandparents, Graphics and
  headshot, Reveal broadcast, Guest and captain, and Social media.
- **Challenge week (H):** each Zoom (Kick-off, Weekend Chat, Wrap-up) has four follow-up steps: the transcript into the Zoom
  archive for the week, download and edit the recording, upload the video, and link the replay from the G2G post, the Space page,
  and Discord. The "Pick the MVP with Claude" step moved here from I, with the Zoom transcripts added to what you give Claude.
- **Before the reveal (I):** a new step gives Claude the same set again, brought up to date, to help draft the Highlights post.
  The MVP, Winners, and Bounty Hunters badges are three steps, each saying where the list comes from. The reveal outline step
  links to `Space:WikiTree_Challenge_Reveal`.
- **After the reveal (J):** "Reveal link added" is gone (adding it is part of setup, in the Help page row). A new step changes the
  reveal link text on `Help:WikiTree_Challenge` from the date and time to "Challenge #N".
- Badge steps: "Badge team captain", "Badge participants" (column A of the Challenge Tracker), and the participant email list
  (column F of the year's Participants tab).
- Wording: every "Post:" now says "Social media post:"; the last item in C is "Registration Open Short"; "2nd-great-grandparents"
  is now "great-grandparents"; the graphics step names the Challenge Participant Graphic (-1) and Interesting Finds Graphic (-2);
  the Celia brick-wall steps and the "keep the misspelling" note are gone.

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
