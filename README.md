# Scoreboard for HotCRP

An unofficial Chrome extension (Manifest V3), not affiliated with or endorsed
by HotCRP.com. The code in [`extension/`](extension/) annotates
the conference list on <https://hotcrp.com/> while you are signed in:

- **My papers** column: one chip per paper you authored at that conference,
  coloured by outcome (accepted, rejected, no decision visible,
  withdrawn/draft). Hover for the title and decision; click to open the paper.
- **Accepted / submitted** column: the conference's own published numbers and
  acceptance rate, when it publishes them.
- A summary line above the table: papers submitted, accepted, rejected,
  undecided, and your personal acceptance rate.

## Install

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `extension/` folder.
3. Visit <https://hotcrp.com/> while signed in.

Works in any Chromium browser (Chrome, Edge, Brave, Arc).

After pulling changes, press the reload arrow on the extension's card in
`chrome://extensions`, then reload the hotcrp.com tab.

## Turning it on and off

Click the extension's toolbar icon (pin it from the puzzle-piece menu first).
The page updates immediately; the icon shows an `OFF` badge while disabled.
When off, the extension adds nothing to the page and makes no requests.

## How it works

For each conference in the list the background worker makes up to two requests
to that conference's site, using your existing HotCRP session cookies:

- `GET /api/papers?q=&t=a` -- your own papers, with status and decision
  (skipped when the "Author?" column is empty);
- `GET /` -- for the "N of M submissions accepted" line.

Only paper ID, title, status and decision are kept. Results are cached in
`chrome.storage.local`: 30 days once a conference is settled, 6 hours
otherwise. The **refresh** link discards the cache. At most two conferences
are probed at a time, so the first visit takes a little while to fill in.

Nothing is sent anywhere other than the `*.hotcrp.com` site being asked about.

## Limits

- The acceptance numbers only exist once a conference releases decisions to
  all authors, and some conferences never show them; those rows show a dash.
- "No decision visible" covers both papers still under review and
  conferences that never recorded a visible decision.
- If a row says *sign in*, your session does not cover that site; open it
  once and press **refresh**.

## Publishing to the Chrome Web Store

```bash
sh tools/package.sh
```

This writes `dist/scoreboard-for-hotcrp-<version>.zip`. Upload it in the
[Developer Dashboard](https://chrome.google.com/webstore/devconsole) and fill
in the forms from [`store/listing.md`](store/listing.md). The privacy policy
is [`PRIVACY.md`](PRIVACY.md). Icons are regenerated with
`python3 tools/make_icons.py` (needs Pillow). The store screenshot is rendered
from demo data with `sh tools/screenshot.sh` (needs Google Chrome). Bump `version` in
`extension/manifest.json` before every upload.

## Icon and third-party artwork

The icon is the HotCRP logo with a green check badge. The logo comes from the
[HotCRP repository](https://github.com/kohler/hotcrp) under its license; see
[`tools/assets/NOTICE.md`](tools/assets/NOTICE.md). That license asks for the
copyright holder's permission before its names and trademarks are used in
publicity, so get permission before publishing with this icon.
`python3 tools/make_icons.py paper` switches to an original icon that uses no
third-party artwork.
