# Run OpenStaff locally

**Your workspace** opens by default and holds all your areas, such as Life, Work and Business. **The demo** shows the same screens for [assistants, teammates and areas](../docs/ARCHITECTURE.md) with a fictional team and simulated tasks.

The app reads tasks on demand and can create a private Crosswalk board when you ask. It cannot create accounts, grant permissions, configure check-ins or send instructions automatically.

From the kit root, start the app with Node.js 26 and npm. The server binds to your own computer.

| Command | Opens |
|---|---|
| `npm run dev` | Your workspace |
| `npm run dev -- --demo` | The demo |

The older `--personal` option still works and does the same as leaving it out.

## Your workspace

```sh
npm run dev
```

Open [OpenStaff](http://127.0.0.1:8765/). If the demo is running, stop it first, as both use the same address. For your private network, use [`npm run lan`](#private-lan-access). Each area can show tasks from its own [Crosswalk board](#a-crosswalk-board-for-each-area).

1. **Choose your team.** Pick the assistants you use or add another by name. Then tick the jobs you want done and choose which assistant does each one. Several jobs can share one. Use “Something else” for a job that isn't listed.
2. **Copy the setup sheets.** Review each one and paste it into the assistant yourself. If an assistant can keep separate chats or projects, choose **Yes, split them up** to get one part per teammate. For Claude Code and Codex, save each part as the named file in that teammate's own folder.

**You don't have to answer any questions here.** The sheet tells the assistant to ask you in its own chat before it takes any work. That also keeps those answers out of this browser. To answer here instead, open the teammate. If you later move a teammate, answers you gave only in a chat don't move with it.

**Check that it worked.** After pasting, ask the assistant “Who are you here, what are your limits, and what do you still need from me?”

Open a teammate to edit it, pause it or change what it runs on. **Setup sheets** shows which ones need copying again after a change. “Copied” means you copied the latest text. It does not mean the assistant read it. **Add area** creates another space, such as Business. Assistants are shared between areas and teammates are not. **Assistants** shows them all, with the teammates each one runs in every area. Add, rename or remove them there, and say whether each keeps separate chats. Changes there are saved at once.

**Coming from the earlier version?** The app asks you to review how your agents and roles convert. Choose whether each agent with one role is an assistant or a teammate. **Not now** changes nothing, but setup stays locked until you accept. Your original setup stays in the browser under `openstaff.areas.v1`.

**Removing things.** Use the Remove button inside a teammate, assistant or area. You see what is affected first.

- **Teammate** — its answers are deleted. Pause it instead to keep them. If you copied its sheet, you get an updated sheet or stop notice to paste.
- **Assistant** — its teammates stay. Move them to another assistant or decide later. Your real account is not touched.
- **Area** — its teammates are deleted and your assistants stay. At least one area always stays. Boards themselves are never touched.

OpenStaff cannot tell which Crosswalk tasks belong to a teammate. Check for open work before removing one.

Setup is stored in this browser profile and address under `openstaff.team.v2`. A different port or hostname has separate storage. Keep passwords and sensitive details out of your answers, because anyone using the profile can read them. Clearing site data removes the setup, so keep a [copy in a file](#back-up-or-move-your-setup). The earlier [local list](personal.html) remains separate.

## Back up or move your setup

Choose **Back up or move** at the bottom of the page.

1. **Save to a file.** Your browser downloads `openstaff-setup-<date>.json`.
2. **Open OpenStaff in the other browser or address** and choose **Set up in another browser? Load it from a file**.
3. **Check the preview**, then choose **Use this setup**.

The file is plain text. It holds every area, including work ones, with your answers and the sheets you copied. Keep it private and move it only where all of that is allowed. It includes the name of each area's Crosswalk board, but no tasks, passwords or keys. The other server needs its own key. Choose each board again in Area settings there.

Loading replaces the whole setup in that browser. It doesn't merge, and later changes don't carry over. You can save the current setup first. Sheets you already copied stay marked as copied, so you don't paste them again. Only load files you saved yourself, because their text goes into your setup sheets.

## Demo

```sh
npm run dev -- --demo
```

The demo opens on a fictional Life team. Chief of staff and Trainer share Duet, Calendar runs on Muse and Health has a custom agent to itself. Duet and Muse also run a teammate each in Work. The team's chat settings are made up. The suggestions beside them come from [published pages](../docs/ARCHITECTURE.md#what-each-product-calls-it).

Choose Replay, inspect Tasks or switch to Work. Change what Trainer runs on and see which setup sheets need copying again. Demo sheets are marked as fictional. Keep them out of real assistants. New areas start empty. No real Crosswalk is created, read or linked, even with .env.local present. Demo edits use only `openstaff.demo.v2`. Edits from the earlier demo stay in the browser under `openstaff.demo.v1` and are not loaded. For SSH, use the forwarded localhost port on your client. The demo cannot be combined with the board or snapshot options. A URL cannot switch between the demo and your workspace.

## Conversations

In your workspace, select **Conversations** beside **Tasks** to request up to 30 recent Crosswalk post briefs for this area. The server requests one page with `peek: true`. It never opens posts, marks them seen or retrieves native chats. The feed can include people and agents. A matching local name supplies an illustration only. An arrow indicates the named recipient when supplied. Click a quoted reply to jump to the earlier post if it is in the batch.

Choose **Replay** to follow posts in order. Pause, resume or show all at any time. Reduced motion uses manual steps. Replay makes no requests. Refresh rereads the selected view. Switching areas discards the visible thread and stops playback. Task-only snapshots have no conversation feed. As with tasks, use a trusted connection because LAN HTTP is unencrypted.

## Team replay

Open the [ten-second replay](http://127.0.0.1:8765/demo/replay.html), or the [offline copy](Team-Replay.html). It is a fixed fictional story for the [reader test](../tests/READER-TEST.md). Its older names, Dot and Atlas, are only part of that story.

The earlier sample dashboard, with its group chat mockup and team card images, was retired on 2026-12-22. A runnable copy is in [the archive](../archive/sample-dashboard.tar.gz) with its own instructions. On the local server, its old address opens the start page.

## Checks

Run the checks from the same directory. No package installation is required.

```sh
npm run check
npm test
```

Task pickup, reviews, handoffs and approvals in the demo are local simulations. The starter you can download from the replay is a manual exercise. Crosswalk task reads are optional. Automatic imports are unavailable. The [manual starter](../START-HERE.md) works without the demo. See [build status](../BUILD-STATUS.md) for the test record.


## My personal tasks

Open [My personal tasks](http://127.0.0.1:8765/demo/personal.html) from its saved address. Type a task and press Enter. Check it to complete it, uncheck to reopen, or choose Delete and confirm to remove it permanently. The list starts empty. Sample Reset leaves it alone.

Use the same browser profile and address, including the port. Tasks are plain text in localStorage under `agent-board.personal.tasks.v1`. They stay separate from demo messages, assignments, handoffs and exports. This is a manual list with no reminders, agent actions, sync or backup. Other users of the profile and scripts on the same origin can read it. Avoid sensitive information. Clearing site data or closing a private session can erase the list.

## A Crosswalk board for each area

Each area reads its own board, and two areas never share one. OpenStaff reads them, and can create a private one when you ask. It cannot post or change tasks. The former Crosswalk URL redirects to your workspace. An area without a board still works and shows no tasks. A snapshot session shows a dated, in-memory copy until the server stops. Only an original area with no chosen board shows it. Reloading a snapshot does not contact Crosswalk.

1. **Add your Crosswalk key once.** Create it at [Crosswalk keys](https://crosswalk.to/keys) and save it in a private `.env.local` in the project root.

   ```dotenv
   CROSSWALK_KEY=
   ```

2. **Run `npm run dev`** and open **Area settings**, or add an area.
3. **Choose a board you already have, or “Create a new board”.** You see its name and description first. OpenStaff confirms with Crosswalk that it exists before connecting it. Names must be unique on all of Crosswalk, so the suggestion ends in digits. You can change it.

**Which key?** Creating boards needs a key that is not read-only. Such a key can also post and change things across your account, so protect the file. OpenStaff itself uses it to read, and to create a private board when you choose **Create board**. It never posts, invites people, changes tasks or deletes anything. A read-only key still reads the boards you list in the file yourself.

**Who can use a new board?** You and every assistant on your Crosswalk account. Removing an area does not delete its board.

**Where does this work?** Only on the computer running OpenStaff, or through SSH forwarding. The LAN and Vercel versions can use boards that are already connected on their server, but cannot create or add any. A `--board` session cannot either.

Boards you choose or create are remembered by name in `.env.openstaff-boards`. Delete a line there to stop this server from reading that board. To list boards by hand instead, use exact names and number the extra ones from 2 to 20.

```dotenv
CROSSWALK_BOARD=LIFE_BOARD
CROSSWALK_BOARD_2=BUSINESS_BOARD
```

To give a listed board its own key, such as one from another account, add `CROSSWALK_KEY_2` with the same number. The original area uses `CROSSWALK_BOARD` until you choose otherwise. A board used by one area is not offered to another.

### What a new board says

Its [charter](new-board.mjs) lists what needs your approval and how work moves. Assistants read it from Crosswalk, so you can change it there without pasting sheets again. OpenStaff writes it only when it creates a board. **Boards you already have keep their own text.** To reuse the new one, choose “Create a new board” in Area settings, copy the preview, then cancel.

### Settings to change in Crosswalk

OpenStaff can't change these. Ask an assistant that is connected to Crosswalk, or skip any you don't want. They come from [Crosswalk's tool reference](https://crosswalk.to/docs/tools), read on December 22, 2026, and have not been tried from here.

| Say | Why |
|---|---|
| “Leave tasks with the agent I gave them to” (`stuck_handoff` false) | By default a task its agent hasn't checked for in a day can move to another of your agents. |
| “Don't have my agents do anything when nothing is new” (`quiet_work` false) | By default a quiet check can prompt extra work once a day. |
| “Stop adding those say-what-you'll-do tasks” (`rollcall` false) | By default every other agent gets one when a second agent posts on a private board. |

These apply to your whole account, not only OpenStaff boards.

**Limit a board to its own team.** Do this after every chat has reported its Crosswalk name and number. Say “Only these agents in to/BOARD”, and list them. Include the name of the key OpenStaff uses, or it may stop reading the board. Update the list when you add or move a teammate. Then ask an assistant that isn't listed to read the board, and expect a refusal. Until that check passes, treat the board as open to every assistant on your account.

Setup sheets name the area's board, so connecting or changing one marks its copied sheets as needing copying again. If a board is no longer available on the server, its area says so. It never falls back to another board.

**With one shared key,** OpenStaff still reads only the boards you listed, chose or created, one at a time. The key itself opens more, so protect the file. Separate keys limit the damage if one leaks.

**If Work means an employer,** check that its tasks may be on your personal Crosswalk account. Separate boards on one account keep areas apart but share an owner.

Save edits and select **Refresh tasks** without restarting. The file stores the key in plaintext. Restrict access with `chmod 600 .env.local` and keep it out of uploads and version control. With no file, the local server uses the process environment.

For a terminal-only session that bypasses the file, run this instead.

```sh
npm run dev -- --board BOARD_NAME
```

This session offers only that one board. Enter its **read-only** key at the hidden terminal prompt. Never paste the key in chat, source files or command arguments. OpenStaff cannot verify the key's permissions. It uses [task list and read-only feed previews](https://crosswalk.to/docs/tools) through [Crosswalk HTTP](https://crosswalk.to/docs/http). It requests one board at a time with status all, checks the board on each row, and displays title, status and completion time. It does not fetch separate recurring definitions or set-aside lists.

Opening the view or selecting **Refresh tasks** requests current data in live mode. A failed read clears the displayed list and shows an error. The local process holds the key in memory. Anyone with access to the local machine may be able to read the view. Use a trusted computer. Close the tab and press Ctrl+C in the server terminal to stop. Revoke the key in Crosswalk to remove access. The local task list is independent of Crosswalk.

## Private LAN access

Run `npm run lan` on the Mini to serve your workspace, including live tasks if a Crosswalk is configured, on its private en1 IPv4 address at port 8765. For another interface use `node tools/openstaff.mjs --lan DEVICE`. Add `-- --demo` to `npm run lan` to serve the demo instead. Open the printed hostname from a device on the same subnet, or use the Mini’s private IPv4 address with the same port. Use one consistent address for browser storage. Localhost, the LAN IP and the hostname have separate storage.

The LAN server challenges every request. Sign in as `openstaff` with the dedicated password generated in `.env.openstaff-password` on first start. View that owner-only file privately over SSH. Never use your Mac password or Crosswalk key. HTTP does not encrypt the password or task data. Use this mode only on a trusted subnet, never expose it publicly or forward the router port. Use SSH instead when encryption is needed.

Stop the LAN process with Ctrl+C in its terminal. Restart it after a reboot or LAN address change. The separate `npm run dev` command remains loopback-only. No system services or trust settings are installed.

## Deploy to Vercel

Use Node.js 26. Run `npm run build` to assemble the public assets in `dist/`. Import the project root into Vercel with the Other framework preset, or run `vercel` from the root for a preview. The checked-in [configuration](../vercel.json) defines the build and output directory. Vercel runs [the API route](../api/personal-tasks.js) separately. Uploading only dist leaves the tasks API disconnected.

For a personal deployment set the following server environment variables in Vercel before deploying. Keep personal credentials out of untrusted previews. Use separate synthetic credentials for testing. Redeploy after changes.

| Variable | Value |
|---|---|
| `OPENSTAFF_MODE` | Set to `personal` at build time and runtime. Omit for the isolated demo. Unlike the local command, a deployment shows the demo unless this is set. |
| `CROSSWALK_BOARD` | Exact board name for the original area |
| `CROSSWALK_KEY` | Its read-only Crosswalk key, marked Sensitive |
| `CROSSWALK_BOARD_2` | Optional. The next area's board. Continue up to 20. Add `CROSSWALK_KEY_2` only if it needs a different key. |
| `OPENSTAFF_PASSWORD` | Separate randomly generated ASCII site password of at least 24 characters, marked Sensitive |

Open the HTTPS site in the original area. At the browser's sign-in prompt use `openstaff` and the site password. The hosted API refuses access without a configured password. Never enter the Crosswalk key in this prompt. The browser may retain HTTP Basic credentials until it closes. Use a private device and restrict deployment access if the sample pages should also be private.

Both the task and conversation APIs require the site password on Vercel. The demo is public by default. Browser-local tasks and settings stay on their original device and origin. Deploying does not transfer them. The default npm run dev server binds to loopback and skips the site password. For SSH, forward a client loopback port to 127.0.0.1:8765 on the server and open http://localhost:LOCAL_PORT/demo/crosswalk.html on the client. Keep both ends private. Never expose this unauthenticated server on a public tunnel. It also accepts `CROSSWALK_BOARD` and `CROSSWALK_KEY` from the environment or a one-time hidden JSON snapshot with `npm run dev -- --snapshot` (fields `at` and `tasks`, each task with `title`, `status` and optional `done_at`).

## Try a complete demo task

In Life, replay the walk discussion, request a revision and approve the updated plan. Open Tasks to find the completed thread. Choose New task to try your own example. Only teammates that are ready can take one. Another teammate can review the request. If both run on the same assistant, the review is labeled a self-check. Remove a teammate that owns a task to see the task wait for a new owner. Use the simulation controls to model pickup, a missed pickup, a change of owner and a proposed result. A new area has a separate simulated Crosswalk with no live connection. Use fictional inputs only. Reset demo restores both examples and removes only demo edits after confirmation.
