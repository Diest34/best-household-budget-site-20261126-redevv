// Hearth Ledger — router and control wiring. Classic scripts, no modules:
// index.html loads data.js, charts.js, views.js, then this file. Every
// control on every page is wired here; editing a plan, adding a movement,
// marking a bill paid or contributing to a goal re-renders the page at
// once, in this visit only — nothing is stored anywhere.

function currentRoute() {
  const hash = window.location.hash || "#/";
  const path = hash.slice(1).split("?")[0] || "/";
  return VIEWS[path] ? path : "/";
}

function csvCell(v) {
  const s = String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function render() {
  const route = currentRoute();
  const entry = VIEWS[route];
  document.title = entry[0];
  const view = document.getElementById("view");
  view.innerHTML = entry[1]();
  document.querySelectorAll(".nav-link").forEach(function (a) {
    a.classList.toggle("active", a.getAttribute("href") === "#" + route);
  });
  window.scrollTo(0, 0);
  wirePage(route);
}

function wirePage(route) {
  // Dashboard: the month switcher.
  const monthSelect = document.getElementById("month-select");
  if (monthSelect) {
    monthSelect.addEventListener("change", function () {
      S.month = monthSelect.value;
      render();
    });
  }

  // Budget page: editable planned amounts.
  document.querySelectorAll(".plan-input").forEach(function (input) {
    input.addEventListener("change", function () {
      const v = Math.max(0, Math.round(Number(input.value) || 0));
      S.planned[input.getAttribute("data-cat")] = v;
      render();
    });
  });

  // Budget page: add an envelope.
  const addCat = document.getElementById("add-cat-form");
  if (addCat) {
    addCat.addEventListener("submit", function (e) {
      e.preventDefault();
      const name = document.getElementById("new-cat-name").value.trim();
      const amount = Math.max(1, Math.round(Number(document.getElementById("new-cat-amount").value) || 0));
      const group = document.getElementById("new-cat-group").value;
      const msg = document.getElementById("add-cat-msg");
      if (!name || !amount) { msg.textContent = "Give the envelope a name and a monthly amount."; return; }
      const key = "custom-" + S.extraCategories.length + "-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const colors = ["#2f5d3a", "#c96f2e", "#4a7a8c", "#a65b7a", "#6b5b9e"];
      S.extraCategories.push({
        key: key, name: name, group: group, planned: amount,
        color: colors[S.extraCategories.length % colors.length],
        note: "Added by the household",
      });
      S.planned[key] = amount;
      render();
      const after = document.getElementById("add-cat-msg");
      if (after) after.textContent = "Added “" + name + "” at " + money(amount) + " a month. It is in the table above.";
    });
  }

  // Ledger page: search, filter, sort.
  const txnSearch = document.getElementById("txn-search");
  if (txnSearch) {
    const all = TRANSACTIONS.concat(S.extraTxns);
    const rowsEl = document.getElementById("txn-rows");
    const countEl = document.getElementById("txn-count");
    function applyTxnFilter() {
      const q = txnSearch.value.trim().toLowerCase();
      const cat = document.getElementById("txn-cat").value;
      const type = document.getElementById("txn-type").value;
      const sort = document.getElementById("txn-sort").value;
      let list = all.filter(function (t) {
        if (q && (t.merchant + " " + (t.note || "")).toLowerCase().indexOf(q) === -1) return false;
        if (cat && t.category !== cat) return false;
        if (type && t.type !== type) return false;
        return true;
      });
      if (sort === "old") list.sort(function (a, b) { return a.date.localeCompare(b.date); });
      else if (sort === "high") list.sort(function (a, b) { return b.amount - a.amount; });
      else if (sort === "low") list.sort(function (a, b) { return a.amount - b.amount; });
      else list.sort(function (a, b) { return b.date.localeCompare(a.date); });
      rowsEl.innerHTML = txnRows(list);
      const outSum = list.filter(function (t) { return t.type === "out"; }).reduce(function (s, t) { return s + t.amount; }, 0);
      countEl.textContent = list.length + " of " + all.length + " movements shown · " + money(outSum) + " spent in this view.";
    }
    ["input", "change"].forEach(function (ev) {
      txnSearch.addEventListener(ev, applyTxnFilter);
      document.getElementById("txn-cat").addEventListener(ev, applyTxnFilter);
      document.getElementById("txn-type").addEventListener(ev, applyTxnFilter);
      document.getElementById("txn-sort").addEventListener(ev, applyTxnFilter);
    });
    applyTxnFilter();
  }

  // Ledger page: CSV download.
  const csvBtn = document.getElementById("txn-csv");
  if (csvBtn) {
    csvBtn.addEventListener("click", function () {
      const all = TRANSACTIONS.concat(S.extraTxns).slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
      let csv = "date,merchant,category,type,amount_usd,note\n";
      all.forEach(function (t) {
        csv += [t.date, csvCell(t.merchant), t.category, t.type, t.amount.toFixed(2), csvCell(t.note || "")].join(",") + "\n";
      });
      csv += "Source,Hearth Ledger — November 2026 example ledger\n";
      const blob = new Blob([csv], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "hearth-ledger-november-2026.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
  }

  // Ledger page: add a movement.
  const addTxn = document.getElementById("add-txn-form");
  if (addTxn) {
    addTxn.addEventListener("submit", function (e) {
      e.preventDefault();
      const merchant = document.getElementById("new-txn-merchant").value.trim();
      const amount = Number(document.getElementById("new-txn-amount").value);
      const msg = document.getElementById("add-txn-msg");
      if (!merchant || !(amount > 0)) { msg.textContent = "Give the movement a place and an amount above $0."; return; }
      S.extraTxns.push({
        date: document.getElementById("new-txn-date").value || "2026-11-27",
        merchant: merchant,
        category: document.getElementById("new-txn-cat").value,
        amount: Math.round(amount * 100) / 100,
        type: document.getElementById("new-txn-type").value,
        note: document.getElementById("new-txn-note").value.trim(),
      });
      render();
      const after = document.getElementById("add-txn-msg");
      if (after) after.textContent = "Added “" + merchant + "” (" + money(amount) + ") to the ledger. The totals above include it.";
    });
  }

  // Bills page: mark paid / unpaid, pause / resume subscriptions.
  document.querySelectorAll("[data-bill]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const i = Number(btn.getAttribute("data-bill"));
      S.billPaid[i] = !billPaid(i);
      render();
    });
  });
  document.querySelectorAll("[data-sub]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const i = Number(btn.getAttribute("data-sub"));
      S.subActive[i] = !subActive(i);
      render();
    });
  });

  // Goals page: contribute, and add a goal.
  document.querySelectorAll("[data-goal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const i = Number(btn.getAttribute("data-goal"));
      const amount = Number(btn.getAttribute("data-amount"));
      const target = (GOALS[i] || S.extraGoals[i - GOALS.length] || {}).target || 0;
      S.goalSaved[i] = Math.min(target, goalSaved(i) + amount);
      render();
    });
  });
  const addGoal = document.getElementById("add-goal-form");
  if (addGoal) {
    addGoal.addEventListener("submit", function (e) {
      e.preventDefault();
      const name = document.getElementById("new-goal-name").value.trim();
      const target = Math.max(1, Math.round(Number(document.getElementById("new-goal-target").value) || 0));
      const note = document.getElementById("new-goal-note").value.trim() || "A new goal for the household";
      const msg = document.getElementById("add-goal-msg");
      if (!name || !target) { msg.textContent = "Give the goal a name and a target amount."; return; }
      S.extraGoals.push({ name: name, target: target, note: note });
      render();
      const after = document.getElementById("add-goal-msg");
      if (after) after.textContent = "Added the goal “" + name + "” — target " + money(target) + ". It is in the list above.";
    });
  }

  // Calculator page: live recompute.
  const calcPay = document.getElementById("calc-pay");
  if (calcPay) {
    const payVal = document.getElementById("calc-pay-val");
    const rentVal = document.getElementById("calc-rent-val");
    const saveVal = document.getElementById("calc-save-val");
    const results = document.getElementById("calc-results");
    const table = document.getElementById("calc-table");
    const note = document.getElementById("calc-note");
    function compute() {
      const pay = Number(calcPay.value);
      const rent = Number(document.getElementById("calc-rent").value);
      const savePct = Number(document.getElementById("calc-save").value);
      payVal.textContent = money(pay);
      rentVal.textContent = money(rent);
      saveVal.textContent = savePct + "%";
      const savings = Math.round((pay * savePct) / 100);
      const rest = Math.max(0, pay - rent - savings);
      // After housing and savings, the household's own split of the rest:
      // about 62% needs, 38% wants.
      const needs = Math.round(rest * 0.62);
      const wants = rest - needs;
      const groceries = Math.round(needs * 0.36);
      const utilities = Math.round(needs * 0.15);
      const transport = Math.round(needs * 0.21);
      const healthKids = needs - groceries - utilities - transport;
      const dining = Math.round(wants * 0.33);
      const fun = Math.round(wants * 0.23);
      const clothing = Math.round(wants * 0.19);
      const other = wants - dining - fun - clothing;
      results.innerHTML =
        statCard("Take-home pay", money(pay), "Each month") +
        statCard("Savings", money(savings), savePct + "% — taken off the top") +
        statCard("Left to live on", money(pay - savings), "After savings, before housing") +
        statCard("Unallocated", money(Math.max(0, pay - rent - savings - needs - wants)), "Keep a little slack");
      const rows = [
        ["Housing", rent, "Your number, taken as given"],
        ["Groceries", groceries, "About 36% of the needs share"],
        ["Utilities", utilities, "Electric, water, internet, phones"],
        ["Transport", transport, "Fuel, passes and upkeep"],
        ["Health & kids", healthKids, "Pharmacy, clinic, school"],
        ["Dining out", dining, "About a third of the wants share"],
        ["Entertainment", fun, "Films, books, games, days out"],
        ["Clothing", clothing, "Mostly the growing children"],
        ["Everything else", other, "Gifts, haircuts, the unexpected"],
        ["Savings", savings, savePct + "% of take-home pay"],
      ];
      table.innerHTML = rows.map(function (r) {
        return "<tr><td>" + esc(r[0]) + "</td><td>" + money(r[1]) + "</td><td>" + esc(r[2]) + "</td></tr>";
      }).join("");
      const total = rows.reduce(function (s, r) { return s + r[1]; }, 0);
      note.textContent = total <= pay
        ? "This plan spends " + money(total) + " of your " + money(pay) + " — it fits, with " + money(pay - total) + " to spare. Compare it with the Alvarez plan on the Budget page: same envelopes, sized for a different income."
        : "This plan spends " + money(total) + ", which is " + money(total - pay) + " more than your take-home pay. Lower the savings target or the housing number until it fits — the calculator will not pretend otherwise.";
    }
    [calcPay, document.getElementById("calc-rent"), document.getElementById("calc-save")].forEach(function (el) {
      el.addEventListener("input", compute);
    });
    compute();
  }
}

window.addEventListener("hashchange", render);
render();
