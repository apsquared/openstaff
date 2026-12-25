# Contribute

Keep it small. openstaff is a layer on top of tools people already have, so the best change is often fewer steps or clearer words.

**Add an agent or a role** by adding one line to `app/catalog.mjs`. For an agent, say how it connects to Crosswalk and where its setup text goes, and say in your change whether you tried it. For a role, say what it does and the one thing it must never do without its owner.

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

**Use made-up data only.** No real names, boards, messages, screenshots or keys in code, tests or documents. There are no dependencies, and adding one needs a good reason.
