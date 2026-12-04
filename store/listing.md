# Chrome Web Store listing

Copy these into the Developer Dashboard. Limits are noted where they apply.

## Store listing tab

**Name** (max 75 characters; taken from `manifest.json`)

    Scoreboard for HotCRP

**Summary** (max 132 characters; taken from the manifest `description`)

    Unofficial. Shows your papers, their outcomes, and each conference's acceptance rate on the hotcrp.com conference list.

**Description**

    Scoreboard for HotCRP adds your track record to the conference list on
    hotcrp.com.

    When you are signed in and open hotcrp.com, the extension adds:

    • My papers — one chip per paper you authored at each conference,
      coloured by outcome: accepted, rejected, no decision visible, or
      withdrawn/draft. Hover for the title and decision; click to open the
      paper.
    • Accepted / submitted — the conference's own published numbers and
      acceptance rate, when the conference makes them public.
    • A summary line — papers submitted, accepted, rejected, undecided, and
      your personal acceptance rate.

    Click the toolbar icon to switch the scoreboard on or off at any time.

    Privacy: the extension only talks to the hotcrp.com conference sites
    already in your list, using your existing sign-in. Results are cached in
    your browser and never sent anywhere else. No analytics, no tracking.

    Notes:
    • Acceptance numbers appear only for conferences that publish them.
    • The first visit takes a little while, because conferences are checked
      a few at a time to stay gentle on the servers.

    This is an unofficial tool. It is not affiliated with or endorsed by
    HotCRP.com.

**Category**: Workflow & Planning (or Tools)

**Language**: English

**Store icon**: `extension/icons/icon128.png`

The icon is derived from the HotCRP logo. HotCRP's license requires permission
to use its names and trademarks in publicity, and the store rejects listings
that appear to impersonate another product, so obtain the author's permission
before submitting with it (see `tools/assets/NOTICE.md`). Without permission,
run `python3 tools/make_icons.py paper` and rebuild the zip.

**Screenshots**: upload `store/screenshot-1280x800.png`. It is rendered by
`tools/screenshot.sh` from `store/screenshot.html`, a demo page with
fictional conferences and papers that runs the real content script, so it
shows the extension's actual output without exposing anyone's submissions.

## Privacy tab

**Single purpose**

    Annotate the user's conference list on hotcrp.com with their own
    submission outcomes and each conference's published acceptance rate.

**Permission justification: storage**

    Caches each conference's results locally so the extension does not
    refetch them on every visit, and remembers whether the user has switched
    the extension on or off.

**Permission justification: host permission (https://*.hotcrp.com/*)**

    Each conference runs on its own hotcrp.com subdomain. The extension
    injects two columns into the conference list on hotcrp.com and requests,
    from each listed conference's subdomain, the user's own submissions and
    the conference's public home page. It contacts no other sites.

**Remote code**: No, the extension does not use remote code.

**Data usage** -- tick:

- "Website content" (it reads the user's own submission titles and decisions
  from hotcrp.com sites).

Leave the rest unticked, then certify all three statements:

- data is not sold or transferred to third parties;
- data is not used or transferred for purposes unrelated to the single purpose;
- data is not used or transferred to determine creditworthiness or for lending.

**Privacy policy URL**: the public URL of `PRIVACY.md` (for example its page
on GitHub once the repository is public).

## Distribution tab

- **Visibility**: "Unlisted" if only you and colleagues will use it;
  "Public" to appear in search.
- **Regions**: all.
- **Pricing**: free.
