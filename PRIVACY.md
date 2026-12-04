# Privacy Policy -- Scoreboard for HotCRP

_Last updated: 2026-12-04_

Scoreboard for HotCRP is an unofficial browser extension. It is not
affiliated with or endorsed by HotCRP.com.

## What the extension reads

When you open <https://hotcrp.com/> while signed in, the extension asks each
conference site in your list (`https://<conference>.hotcrp.com`) for:

- the list of submissions on which you are an author, using your existing
  HotCRP session; and
- the conference's public home page, to read its published
  "N of M submissions accepted" line.

## What the extension stores

For each conference it keeps, in your browser's local extension storage
(`chrome.storage.local`):

- your papers' IDs, titles, status (for example accepted, rejected,
  submitted, withdrawn, draft) and decision name;
- the conference's published accepted and submitted counts;
- the time the data was fetched;
- whether you have switched the extension on or off.

Everything else returned by HotCRP (abstracts, author lists, and so on) is
discarded immediately.

## What the extension does not do

- It does not send any data to the developer or to any third party. The only
  network requests it makes go to the `*.hotcrp.com` sites listed on your own
  conference page.
- It has no analytics, advertising, or tracking.
- It does not read or store your password or session cookies.
- It does not sync data between devices.

## Removing your data

Uninstalling the extension deletes everything it stored. The **refresh** link
on the page discards cached results and fetches them again. Switching the
extension off with its toolbar button stops all requests.

## Contact

Questions or concerns: please open an issue on the project's repository.
