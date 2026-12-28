# Contribute

Keep it small. openstaff is a layer on top of tools people already have, so the best change is often fewer steps or clearer words.

**Add an agent or a role** by adding one line to `app/catalog.mjs`. For an agent, say how it connects to Crosswalk and where its setup text goes. If it can keep a separate chat for each role, add `space` with its word for one, such as `channel`. If it needs its own words for checking the board by itself, add them as `alone`, and anything to know first as `heads`. Say in your change whether you tried it. For a role, say what it does and the one thing it must never do without its owner, and answer the other questions about it in `app/jobs.mjs`. Most people will keep those answers, so make them safe and useful as they are.

**Change a screen** and check it at phone and desktop size, with the keyboard only.

**Before you send it**, run these. The last one needs Chrome or Chromium.

```bash
npm test
```

```bash
npm run check
```

```bash
npm run test:browser
```

## Two folders

Keep the copy you use apart from the one you change:

| Folder | For | Run | Address |
|---|---|---|---|
| `openstaff` | Changing the project | `npm run demo` | port 8766 |
| `my-openstaff` | Your real team and key | `npm start` | port 8765 |

Make the second one once, from the folder above `openstaff`:

```bash
git clone openstaff my-openstaff
```

After you commit a change in `openstaff`, run `npm run update` in `my-openstaff`. It takes committed work only, and stops if you changed files there by hand.

## Data

**Use made-up data only.** No real names, boards, messages, screenshots or keys in code, tests or documents. There are no dependencies, and adding one needs a good reason.
