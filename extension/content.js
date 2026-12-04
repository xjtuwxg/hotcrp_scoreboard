// Content script for the hotcrp.com front page. Adds two columns to the
// "your conferences" table (your papers with their outcomes, and the
// conference's published acceptance numbers) plus a summary line above it.

(() => {
  "use strict";

  const list = document.getElementById("yourlist");
  // The page rebuilds the whole table when you re-sort it, so always look
  // the table up again instead of holding on to one element.
  const getTable = () => list && list.querySelector("table");
  if (!getTable()) {
    return; // not signed in, or the page layout changed
  }

  // status -> [css class, symbol, label]; statuses come from HotCRP's paper API.
  const STATUS = {
    accept: ["hcp-acc", "✔", "accepted"],
    reject: ["hcp-rej", "✘", "rejected"],
    desk_reject: ["hcp-rej", "✘", "desk-rejected"],
    submitted: ["hcp-pend", "…", "no decision visible"],
    withdrawn: ["hcp-other", "W", "withdrawn"],
    draft: ["hcp-other", "D", "draft"],
  };

  const results = new Map(); // host -> {state: "loading"|"done"|"error", result?, error?}
  let observer = null;
  let summaryBox = null; // kept across table rebuilds
  let enabled = false;   // set from storage below; toggled by the toolbar button

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  function rowInfo(tr) {
    const a = tr.querySelector("a[href]");
    if (!a) return null;
    let host;
    try {
      host = new URL(a.href).host;
    } catch (e) {
      return null;
    }
    if (!/\.hotcrp\.com$/.test(host)) return null;
    // The second column holds a check mark when you are an author there.
    const isAuthor = !!(tr.cells[1] && tr.cells[1].textContent.trim());
    return { host, isAuthor };
  }

  function rows() {
    const table = getTable();
    return table ? [...table.querySelectorAll("tbody tr")].filter((tr) => rowInfo(tr)) : [];
  }

  function renderMine(td, info, entry) {
    td.replaceChildren();
    if (!info.isAuthor) return;
    if (!entry || entry.state === "loading") {
      td.append(el("span", "hcp-muted", "…"));
      return;
    }
    if (entry.state === "error") {
      const s = el("span", "hcp-muted", "error");
      s.title = entry.error;
      td.append(s);
      return;
    }
    const r = entry.result;
    if (!r.signedIn) {
      const a = el("a", "hcp-muted", "sign in");
      a.href = `https://${info.host}/`;
      td.append(a);
      return;
    }
    if (!r.papers.length) {
      td.append(el("span", "hcp-muted", "none"));
      return;
    }
    for (const p of r.papers) {
      const [cls, sym, label] = STATUS[p.status] || ["hcp-other", "?", p.status];
      const chip = el("a", `hcp-chip ${cls}`, `${sym} #${p.pid}`);
      chip.href = `https://${info.host}/paper/${p.pid}`;
      chip.title = `${p.title}\n${p.decision || label}`;
      td.append(chip);
    }
  }

  function renderRate(td, entry) {
    td.replaceChildren();
    if (!entry || entry.state !== "done") return;
    const c = entry.result.conf;
    if (!c) {
      const s = el("span", "hcp-muted", "—");
      s.title = "This conference does not publish its numbers (yet).";
      td.append(s);
      return;
    }
    const pct = c.submitted ? ((100 * c.accepted) / c.submitted).toFixed(1) : "?";
    td.append(`${c.accepted} / ${c.submitted} `, el("span", "hcp-muted", `(${pct}%)`));
  }

  function renderSummary() {
    let box = summaryBox;
    if (!box) {
      // A <caption> wraps to the table's width; a separate block above the
      // table would stretch the container and the table along with it.
      box = summaryBox = el("caption");
      box.id = "hcp-summary";
    }
    if (box.parentElement !== getTable()) {
      getTable().prepend(box);
    }
    const n = { confs: 0, acc: 0, rej: 0, pend: 0, other: 0, loading: 0, accConfs: 0 };
    for (const tr of rows()) {
      const info = rowInfo(tr);
      const entry = results.get(info.host);
      if (!entry || entry.state === "loading") n.loading++;
      if (!entry || entry.state !== "done") continue;
      const papers = entry.result.papers;
      if (papers.length) n.confs++;
      if (papers.some((p) => p.status === "accept")) n.accConfs++;
      for (const p of papers) {
        if (p.status === "accept") n.acc++;
        else if (p.status === "reject" || p.status === "desk_reject") n.rej++;
        else if (p.status === "submitted") n.pend++;
        else n.other++;
      }
    }
    const decided = n.acc + n.rej;
    const parts = [
      el("strong", null, "Your record: "),
      `${n.acc + n.rej + n.pend} papers submitted to ${n.confs} conferences · `,
      el("span", "hcp-chip hcp-acc", `✔ ${n.acc} accepted`),
      el("span", "hcp-chip hcp-rej", `✘ ${n.rej} rejected`),
      el("span", "hcp-chip hcp-pend", `… ${n.pend} undecided`),
    ];
    if (n.other) parts.push(el("span", "hcp-chip hcp-other", `${n.other} withdrawn/draft`));
    if (decided) {
      parts.push(` · personal acceptance rate ${((100 * n.acc) / decided).toFixed(0)}%`,
                 ` · accepted at ${n.accConfs} conferences`);
    }
    if (n.loading) parts.push(el("span", "hcp-muted", ` · loading ${n.loading} more…`));
    const refresh = el("a", "hcp-refresh", "refresh");
    refresh.href = "#";
    refresh.title = "Discard cached results and fetch everything again";
    refresh.addEventListener("click", (e) => {
      e.preventDefault();
      results.clear();
      loadAll(true);
    });
    parts.push(" ", refresh);
    box.replaceChildren(...parts);
  }

  // (Re)build our header cells and row cells; safe to run repeatedly.
  function decorate() {
    const table = getTable();
    if (!table || !enabled) return;
    if (observer) observer.disconnect();
    const head = table.tHead && table.tHead.rows[0];
    if (head && !head.querySelector(".hcp-th")) {
      const mine = el("th", "pl hcp-th", "My papers");
      const rate = el("th", "pl hcp-th", "Accepted / submitted");
      rate.title = "Published by the conference once decisions are released";
      head.append(mine, rate);
    }
    for (const tr of rows()) {
      const info = rowInfo(tr);
      let mine = tr.querySelector("td.hcp-mine");
      let rate = tr.querySelector("td.hcp-rate");
      if (!mine) {
        mine = el("td", "pl hcp-mine");
        // Width-capped wrapper: chips wrap onto more lines instead of one
        // prolific conference stretching the whole column.
        mine.append(el("div", "hcp-wrap"));
        rate = el("td", "pl hcp-rate");
        tr.append(mine, rate);
      }
      const entry = results.get(info.host);
      renderMine(mine.firstChild, info, entry);
      renderRate(rate, entry);
    }
    renderSummary();
    if (observer) observer.observe(list, { childList: true, subtree: true });
  }

  // Remove everything we added (used when the extension is switched off).
  function teardown() {
    if (observer) observer.disconnect();
    for (const e of list.querySelectorAll(".hcp-th, td.hcp-mine, td.hcp-rate, #hcp-summary")) {
      e.remove();
    }
  }

  async function load(info, force) {
    results.set(info.host, { state: "loading" });
    let entry;
    try {
      const resp = await chrome.runtime.sendMessage({
        type: "probe", host: info.host, wantPapers: info.isAuthor, force,
      });
      entry = resp && resp.ok
        ? { state: "done", result: resp.result }
        : { state: "error", error: (resp && resp.error) || "no response" };
    } catch (e) {
      entry = { state: "error", error: String(e) };
    }
    results.set(info.host, entry);
    decorate();
  }

  function loadAll(force) {
    const seen = new Set();
    for (const tr of rows()) {
      const info = rowInfo(tr);
      if (!seen.has(info.host) && !results.has(info.host)) {
        seen.add(info.host);
        load(info, force);
      }
    }
    decorate();
  }

  let pending = false;
  observer = new MutationObserver(() => {
    if (pending || !enabled) return;
    pending = true;
    // setTimeout rather than requestAnimationFrame: works in background tabs.
    setTimeout(() => {
      pending = false;
      if (enabled) loadAll(false); // picks up rows added later, then redraws
    }, 0);
  });

  // The toolbar button flips "enabled" in storage; follow it live.
  function setEnabled(on) {
    enabled = on;
    if (on) {
      loadAll(false);
    } else {
      teardown();
    }
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.enabled) {
      setEnabled(changes.enabled.newValue !== false);
    }
  });
  chrome.storage.local.get("enabled").then((v) => setEnabled(v.enabled !== false));
})();
