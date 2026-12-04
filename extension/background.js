// Background service worker: fetches per-conference data on behalf of the
// content script. Requests go out with the browser's own HotCRP session
// cookies, so they see exactly what you would see when visiting each site.
// Nothing is sent anywhere except to the *.hotcrp.com site being asked about.

const CACHE_VERSION = 1;
const TTL_SETTLED = 30 * 24 * 3600 * 1000; // results are final; rarely refetch
const TTL_OPEN = 6 * 3600 * 1000;          // decisions may still arrive
const MAX_ACTIVE = 2;                      // concurrent conference probes
const GAP_MS = 300;                        // pause between probes

const HOST_RE = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.hotcrp\.com$/;
// Home page line shown once decisions are visible to all authors.
const ACCEPTED_RE = /<li>\s*(\d+) of (\d+) [^<]*?accepted\s*<\/li>/;

const queue = [];
const inflight = new Map(); // host -> Promise
let active = 0;

function pump() {
  while (active < MAX_ACTIVE && queue.length) {
    const job = queue.shift();
    active++;
    job.fn().then(job.resolve, job.reject).finally(() => {
      active--;
      setTimeout(pump, GAP_MS);
    });
  }
}

function enqueue(fn) {
  return new Promise((resolve, reject) => {
    queue.push({ fn, resolve, reject });
    pump();
  });
}

async function fetchPapers(host) {
  const r = await fetch(`https://${host}/api/papers?q=&t=a`, { credentials: "include" });
  if (r.status === 401 || r.status === 403) {
    return { signedIn: false, papers: [] };
  }
  const j = await r.json();
  if (!j || !j.ok || !Array.isArray(j.papers)) {
    throw new Error(`unexpected API response (HTTP ${r.status})`);
  }
  // Keep only what the scoreboard shows; drop abstracts, authors, etc.
  const papers = j.papers.map((p) => ({
    pid: p.pid,
    title: typeof p.title === "string" ? p.title : "",
    status: p.status || "unknown",
    decision: p.decision || null,
  }));
  return { signedIn: true, papers };
}

async function fetchConfCounts(host) {
  const r = await fetch(`https://${host}/`, { credentials: "include" });
  if (!r.ok) {
    return null;
  }
  const m = ACCEPTED_RE.exec(await r.text());
  return m ? { accepted: Number(m[1]), submitted: Number(m[2]) } : null;
}

async function probe(host, wantPapers) {
  const result = { host, signedIn: true, papers: [], conf: null, fetchedAt: Date.now() };
  if (wantPapers) {
    Object.assign(result, await fetchPapers(host));
  }
  result.conf = await fetchConfCounts(host);
  return result;
}

function isSettled(result) {
  const decided = (p) => p.status !== "submitted" && p.status !== "draft";
  return result.conf !== null && result.papers.every(decided);
}

async function getResult(host, wantPapers, force) {
  const key = `conf:${host}`;
  if (!force) {
    const cached = (await chrome.storage.local.get(key))[key];
    if (cached && cached.v === CACHE_VERSION && cached.wantPapers === wantPapers
        && Date.now() - cached.result.fetchedAt < (isSettled(cached.result) ? TTL_SETTLED : TTL_OPEN)) {
      return cached.result;
    }
  }
  if (!inflight.has(host)) {
    const p = enqueue(() => probe(host, wantPapers))
      .then(async (result) => {
        if (result.signedIn) {
          await chrome.storage.local.set({ [key]: { v: CACHE_VERSION, wantPapers, result } });
        }
        return result;
      })
      .finally(() => inflight.delete(host));
    inflight.set(host, p);
  }
  return inflight.get(host);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== "probe" || typeof msg.host !== "string" || !HOST_RE.test(msg.host)) {
    return false;
  }
  getResult(msg.host, !!msg.wantPapers, !!msg.force).then(
    (result) => sendResponse({ ok: true, result }),
    (err) => sendResponse({ ok: false, error: String(err && err.message || err) })
  );
  return true; // respond asynchronously
});

// ---- Toolbar button: click to switch the scoreboard on or off -------------

async function isEnabled() {
  return (await chrome.storage.local.get("enabled")).enabled !== false;
}

async function showState() {
  const on = await isEnabled();
  await chrome.action.setBadgeText({ text: on ? "" : "OFF" });
  await chrome.action.setBadgeBackgroundColor({ color: "#7b8794" });
  await chrome.action.setTitle({
    title: `Scoreboard for HotCRP: ${on ? "on" : "off"} (click to turn ${on ? "off" : "on"})`,
  });
}

chrome.action.onClicked.addListener(async () => {
  await chrome.storage.local.set({ enabled: !(await isEnabled()) });
  await showState();
});

chrome.runtime.onInstalled.addListener(showState);
chrome.runtime.onStartup.addListener(showState);
