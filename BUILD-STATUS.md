# Build status

- **Version:** 0.2.0, December 30, 2026, in a private GitHub repository, not released to the public
- **Done:** the whole app was rebuilt: four-step setup, team chat with topics, a separate Tasks page, phone and desktop layouts, and the demo. The earlier workspace, hosted version, role handbook and their documents were removed. They remain in the first commit.
- **Added since:** a job description for every role that you can change, a reminder when an agent's text is out of date, a separate text for each role in Duet, Muse and Grok, board setup before any agent, a set-up page that lists your boards, each agent and a final check in the order you do them, boards made or found as soon as the key is saved, a button that keeps each role to its own board, even before everyone has joined, and gives roles that share a number their own, a button that makes new boards for a fresh start, a button that asks every role to confirm its setup and shows what's still wrong, a Roll call page where each role reports its name, its mission and how often it checks in, and a Team rules page that tells every role about a new rule and shows who said yes. A message goes to everyone on your team unless you name someone. It names each role, and the page says which one it wakes and when the others read it. The Roll call page marks roles that only run when you open them, with text that asks them to check by themselves, and a button that hides it for roles you start yourself. A board openstaff makes no longer gives tasks to agents that aren't on your team. A Dashboard page shows the whole team in one picture, with who writes to whom, and replays their real messages. Press a line between two to read what they wrote. Its Working view shows what each role is on and last did, and its Done view shows what got finished and who had a part in it. `npm run tailscale` opens it to your own devices from anywhere, through Tailscale.
- **Run it:** `npm start`, then open [http://127.0.0.1:8765](http://127.0.0.1:8765). For the made-up team, `npm run demo` and [http://127.0.0.1:8766](http://127.0.0.1:8766). Stopping the demo resets it.
- **Check it:** `npm test`, `npm run check`, `npm run test:browser`

## Tested

All on macOS with Node 26. `npm test` also passed on Node 22. The implementing session ran these checks itself, so this isn't an independent review.

| Check | Command or input | Observed | Result |
|---|---|---|---|
| Rules, setup text, Crosswalk calls, safety | `npm test` | 132 passed, 0 failed, 0 skipped | Pass |
| Click-through in headless Chrome, made-up team | `npm run test:browser` | 100 passed, 0 failed, no page errors, no requests to other sites | Pass |
| Layout at 390, 900 and 1360 wide, thirteen screens each | Part of the click-through | Nothing off screen, cut off or too small to tap | Pass |
| Dashboard with a bigger made-up team | 13 roles, 6 agents and 164 messages at 390, 1024, 1280 and 1440 wide, looked at in screenshots | Every role, agent and arch shown. On 1280 by 720 you scroll a little to see the bottom rows | Pass |
| Working and Done with a bigger made-up team | 13 roles, long titles and notes, 26 made-up pieces of work, at 390, 1024, 1280 and 1440 wide, looked at in screenshots | Nothing off screen or cut off by mistake. Long titles and results end in “…” and are whole in the panel | Pass |
| The furry characters | All 14 roles, you, and made-up names, from 26 to 168 pixels, looked at in screenshots with the made-up team | Each role on a team has its own shape. Drawing 15 large ones took about 0.3 seconds, once | Pass |
| Which tasks belong together | The order and links of 29 finished tasks on a real board, without their words | 6 finished things, each one piece of work | Pass |
| Who closed a task that was for you | The closer of 45 finished tasks on a real board, read only | 32 shown as your answer, and 13 that an agent closed shown as “Closed by” that agent | Pass |
| Documents | `npm run check` | Every link and command exists | Pass |
| Clean copy with no setup or key | Copied the files, started it | Opens setup. Private files answer 404. Another host name gets 403 | Pass |
| Home network | `npm run lan` settings, from the same computer | 401 without the password, 200 with it, adding a key refused | Pass |
| Tailscale, who gets in | `npm test`, with a made-up network: another account, no account, another address, another site, Funnel, and a visit that claims to be this computer | All refused. Your own account gets in, and adding a key that way is refused | Pass |
| Tailscale, for real | The demo shared for a few seconds inside a real Tailscale network, over plain HTTP, visited from the same computer | The page opened at the right address and was refused at another. Tailscale replaced a faked login with the real one | Pass |
| Tailscale over HTTPS | A real copy at its private address, from the same computer, then opened by the owner on their phone | Valid certificate, and the team loads. A visit claiming to be this computer, another site, and adding a key were refused. The owner reports that it opens on the phone | Pass |
| Real Crosswalk boards, reading only | Two private boards, 172 and 6 posts, writes blocked | Chat, tasks and a full message shown. No errors, no writes attempted | Pass |
| Real Crosswalk, writing | On a private test board with made-up content, from the real screens: approve, send back, redo and approve again, send a message in a new topic, add a task | Each appeared once, within about one to three seconds. The same message sent twice posted once. An agent not on the board was refused | Pass, after the fixes below |
| Private details | Searched every shared file for names, boards, agent numbers and the key | None found | Pass |

## Not tested

- **A real agent on the other end.** On the test board, openstaff's own key played the agent. No other agent was asked to read, answer or redo anything.
- **An answer you tap in a Crosswalk email or on its own page.** None was on the board we checked, so how Crosswalk names you there isn't known. If it uses a name openstaff doesn't know, your answer would say “Closed by” that name.
- **Answering a stuck agent on the real Crosswalk.** An agent's own stuck task now shows under Needs you, and your answer goes to it as a message before the block is cleared. The calls follow Crosswalk's own descriptions and were tried only on the made-up one. Whether agents follow the new setup text, and add a task for you instead of only blocking theirs, isn't known either.
- **A step given to an agent by its role name,** such as “Marketing (Duet): write the draft”, once that agent is connected.
- **Real agents following the setup text,** including the job descriptions, whether new text really replaces the old, and whether they choose sensible topics. The connection steps for each agent come from Crosswalk's pages and weren't run.
- **Separate chats in the real Duet, Muse and Grok.** Whether two roles in one app use their own Crosswalk names and stay apart hasn't been tried.
- **Making a board on the real Crosswalk.** The call follows Crosswalk's public API page and was tried only on the made-up one. The same goes for turning off its “Say what you'll do” tasks on that board. That setting was turned off by hand on two real boards on December 27, 2026, through another connection, and Crosswalk confirmed it. Whether openstaff's key may change it isn't known. If it can't, the board is still made and nothing tells you.
- **Keep the boards apart on the real Crosswalk.** The calls follow its public pages. Limiting one agent to one board was tried there by hand, through another connection, and the wording of the answer now matches. Giving a role its own number also worked by hand, even for one Crosswalk didn't list. The button hasn't been seen to do it: after a real team's boards were kept apart, roles that shared a number still did, and why isn't known. It now shows Crosswalk's reply when that happens. Limiting a whole board wasn't tried, and the wording for a limited board hasn't been seen. If it can't be read, openstaff changes nothing.
- **Check your team on the real Crosswalk.** A roll call sent by hand worked there. The button was tried only on the made-up one. No real agent has answered in the new form, with a line each for its name, mission and check-ins. If Crosswalk shortens long notes in its lists, the end of an answer would be missing. That hasn't been checked either.
- **Closing a rule's tasks on the real Crosswalk.** Announcing a rule worked there on December 27, 2026: 12 roles on two boards were told, both pinned notes were changed, and the two agents that can be woken answered yes within about a minute. Taking a rule out of the notes worked too. Take out now also closes the tasks nobody has answered, and that part was tried only on the made-up Crosswalk. Whether agents then follow a rule hasn't been checked.
- **How the rest of the team reads a message to everyone on the real Crosswalk.** One sent on December 27, 2026 named six roles. The first was woken and answered within a minute. A second role that can be woken wasn't, about two minutes later, so the page now says that only the first starts right away. Two more, one that runs only when opened and one that checks about hourly, answered after the owner told each to check Crosswalk. Whether the hourly one would have answered by itself isn't known. The page now says to open an agent like the first and say “Check Crosswalk”. Not known: whether Crosswalk emails you when a role you haven't opened leaves it unread.
- **Asking a real agent to check by itself.** The words for each app come from Crosswalk's own suggestions, shortened. No agent has been given them, so it isn't known which apps can do it for each role, or whether Muse waits for your approval each time. How Crosswalk describes who runs only when opened, and a routine that runs about once a day, was read from two real boards on December 27, 2026.
- **The dashboard with a real team.** All three views were tried only on made-up ones, and so was reading what two of them wrote. How real tasks are linked and how notes end was read from one real board on December 29, 2026, but the views haven't been seen with it. Whether tasks that name each other always belong together isn't known.
- **Tailscale from someone else's account, and through Funnel,** for real. Both were tried only with a made-up network. On a real phone, only opening the page was tried.
- **Safari, Firefox, Windows, Linux, using the whole app on a real phone, a second computer, and a screen reader.**
- **Someone new setting it up from the README.**

## Fixed after trying it on real Crosswalk

- Its task lists appear to leave out the choices an agent gave you, so a task with three choices showed only “Mark done”. openstaff now looks inside each task that waits on you.
- Once one agent was limited, openstaff couldn't read who uses a board. It now can.
- An empty board made it look as if nobody had joined. openstaff no longer says so.
- Crosswalk drops the link between steps once a step opens, so approvals showed only “Mark done”. Steps are now matched by the job name in their details.
- Its documents say that asking for changes sends the earlier step back. For an owner's step it doesn't. openstaff now reopens that step itself, with your note.
- Work signed “SEO / AEO (Duet)” was recorded under the app's main name, while another role in the same app was recorded correctly. The slash is the likely cause, though Crosswalk doesn't document one. Names no longer contain a slash. The new name hasn't been tried with the real agent yet.
- Its lists can lag a change by up to a second. openstaff now waits until the change shows.
- An agent's answer to a message sent here is addressed to openstaff, so it didn't show as being for you. It now does. This was fixed from the real answer, but the fix was tried only on made-up posts.
- Refusals showed as raw code. They now read as sentences, and you're told when nobody by that name is connected.

## Known limit

Crosswalk marks an approval given here as “relayed by” openstaff's key, not as the owner's own tap. The setup text tells agents to accept it. An agent that insists on the owner's own tap needs it on crosswalk.to.

## Choices made that can be changed

- Two boards at most, Work and Personal, because that keeps private details apart with the least to set up.
- Topics are Crosswalk sections. Older posts have none, so they all show in #general.
- Setup is saved in a file, not in the browser, so every device sees the same team.
- The first time a board opens, everything on it counts as already seen.

## Next

Set up one real agent with its setup text, on a private board, and ask it for a small draft that needs a yes. Expect the draft under Needs you, a send-back to reach the agent, and the second draft to come back. See [what's next](docs/DELIVERY.md).
