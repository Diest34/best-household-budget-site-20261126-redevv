// Hearth Ledger — every page, built from the household's data. Each route
// is [page title, render function]. The render functions read the shared
// state S (the selected month, any plan edits, transactions added in this
// visit, bills marked paid, contributions to goals) and return HTML.
// Nothing here fetches anything: the whole site runs from its own files.

var S = {
  month: "2026-11",
  planned: {},
  extraCategories: [],
  extraTxns: [],
  billPaid: {},
  subActive: {},
  goalSaved: {},
  extraGoals: [],
};
CATEGORIES.forEach(function (c) { S.planned[c.key] = c.planned; });

function allCategories() {
  return CATEGORIES.concat(S.extraCategories);
}

function catByKey(key) {
  return allCategories().find(function (c) { return c.key === key; }) ||
    { key: key, name: key === "income" ? "Income" : key, color: "#777777", group: "wants" };
}

function monthData(key) { return MONTHS[key] || MONTHS[HOUSE.currentMonth]; }

function monthSpent(key) {
  const actual = monthData(key).actual;
  return Object.keys(actual).reduce(function (s, k) { return s + actual[k]; }, 0);
}

function monthLeft(key) {
  return monthData(key).income.total - monthSpent(key);
}

function savingsRate(key) {
  return (monthData(key).actual.savings / monthData(key).income.total) * 100;
}

function plannedTotal() {
  return allCategories().reduce(function (s, c) { return s + (S.planned[c.key] || 0); }, 0);
}

function actualTotal(key) {
  return allCategories().reduce(function (s, c) {
    return s + ((monthData(key).actual[c.key] || 0));
  }, 0);
}

function groupSplit(key, usePlanned) {
  const groups = { needs: 0, wants: 0, savings: 0 };
  allCategories().forEach(function (c) {
    groups[c.group] += usePlanned ? (S.planned[c.key] || 0) : (monthData(key).actual[c.key] || 0);
  });
  return groups;
}

function statCard(label, value, sub) {
  return '<div class="stat"><span class="stat-label">' + esc(label) + '</span><span class="stat-value">' + value + '</span><span class="stat-sub">' + sub + "</span></div>";
}

function monthSelect() {
  return '<label class="month-pick">Month <select id="month-select">' +
    MONTH_ORDER.map(function (k) {
      return '<option value="' + k + '"' + (k === S.month ? " selected" : "") + ">" + esc(MONTHS[k].label) + "</option>";
    }).join("") + "</select></label>";
}

// --- Dashboard ------------------------------------------------------------
function viewHome() {
  const m = monthData(S.month);
  const spent = monthSpent(S.month);
  const left = monthLeft(S.month);
  const top = allCategories()
    .map(function (c) { return { name: c.name, value: m.actual[c.key] || 0, color: c.color }; })
    .filter(function (d) { return d.value > 0; })
    .sort(function (a, b) { return b.value - a.value; })
    .slice(0, 8);
  const split = groupSplit(S.month, false);
  const recent = TRANSACTIONS.slice(-6).reverse();
  const unpaid = BILLS.filter(function (b, i) { return !(S.billPaid[i] == null ? b.paid : S.billPaid[i]); });
  const nextBills = BILLS.filter(function (b, i) {
    const paid = S.billPaid[i] == null ? b.paid : S.billPaid[i];
    return !paid;
  });
  const billRows = BILLS.slice(0, 4).map(function (b, i) {
    const paid = S.billPaid[i] == null ? b.paid : S.billPaid[i];
    return '<li><span>' + esc(b.name) + '</span><span>' + money(b.amount) + " · due " + esc(b.due.slice(5)) + ' · <b class="' + (paid ? "ok" : "warn") + '">' + (paid ? "Paid" : "Due") + "</b></span></li>";
  }).join("");
  return '<section class="hero"><p class="eyebrow">The Alvarez household · ' + esc(HOUSE.place) + '</p>' +
    '<h1>Every dollar has a job.</h1>' +
    '<p class="lede">Hearth Ledger is the Alvarez family&rsquo;s household budget: one plan for the month, a ledger of everything that moved, the bills before they are due, and the goals the savings are building towards. The figures below are the real numbers for ' + esc(m.label) + '.</p>' +
    '<div class="hero-actions"><a class="btn" href="#/budget">See the November plan</a><a class="btn btn-ghost" href="#/calculator">Plan my own month</a></div></section>' +
    '<div class="month-row">' + monthSelect() + '<p class="hint">Switch months to see how the household did from June to November 2026.</p></div>' +
    '<div class="stats">' +
    statCard("Income in " + m.label, money(m.income.total), "Maya " + money(m.income.maya) + " · Jordan " + money(m.income.jordan) + " · tutoring " + money(m.income.side)) +
    statCard("Spent", money(spent), "of " + money(plannedTotal()) + " planned") +
    statCard("Left over", money(left), left >= 0 ? "Unallocated at month end" : "Over income — see Reports") +
    statCard("Saved", money(m.actual.savings), savingsRate(S.month).toFixed(1) + "% of income · target 20%") +
    "</div>" +
    '<div class="grid-2">' +
    '<section class="card"><h2>Where ' + esc(m.label) + '&rsquo;s money went</h2>' + hbarChart(top, { label: "Spending by category, " + m.label }) + '<p class="card-link"><a href="#/budget">Open the full budget &rarr;</a></p></section>' +
    '<section class="card"><h2>Needs, wants &amp; savings</h2>' +
    donutChart([
      { name: "Needs", value: split.needs, color: "#2f5d3a" },
      { name: "Wants", value: split.wants, color: "#c96f2e" },
      { name: "Savings", value: split.savings, color: "#4a7a8c" },
    ], { centre: money(spent), centreLabel: "Spent in " + m.label.split(" ")[0] }) +
    '<p class="note">Needs run at ' + Math.round((split.needs / spent) * 100) + '% of spending — above the 50% the 50/30/20 rule aims for, because the mortgage is the biggest envelope. Savings hold at ' + Math.round((split.savings / spent) * 100) + '%.</p></section>' +
    "</div>" +
    '<div class="grid-2">' +
    '<section class="card"><h2>Latest from the ledger</h2><ul class="mini-list">' +
    recent.map(function (t) {
      return '<li><span>' + esc(t.merchant) + '</span><span class="' + (t.type === "in" ? "ok" : "") + '">' + (t.type === "in" ? "+" : "−") + money(t.amount) + "</span></li>";
    }).join("") + '</ul><p class="card-link"><a href="#/transactions">Open the full ledger &rarr;</a></p></section>' +
    '<section class="card"><h2>Bills on the radar</h2><ul class="mini-list">' + billRows + '</ul>' +
    '<p class="note">' + (unpaid.length === 0 ? "Every November bill is paid. The next one due is the December mortgage on the 1st." : unpaid.length + " bill" + (unpaid.length === 1 ? "" : "s") + " still to pay in November: " + unpaid.map(function (b) { return esc(b.name) + " " + money(b.amount); }).join(", ") + ".") + '</p><p class="card-link"><a href="#/bills">Open bills &amp; subscriptions &rarr;</a></p></section>' +
    "</div>";
}

// --- Budget planner -------------------------------------------------------
function viewBudget() {
  const m = monthData(S.month);
  const rows = allCategories().map(function (c) {
    const planned = S.planned[c.key] || 0;
    const actual = m.actual[c.key] || 0;
    const left = planned - actual;
    const pct = planned > 0 ? Math.min(100, Math.round((actual / planned) * 100)) : 0;
    const status = actual > planned ? '<span class="badge badge-over">Over by ' + money(actual - planned) + "</span>"
      : actual >= planned * 0.9 ? '<span class="badge badge-warn">Nearly there</span>'
      : '<span class="badge badge-ok">Under plan</span>';
    return '<tr><td><span class="dot" style="background:' + esc(c.color) + '"></span> ' + esc(c.name) +
      '<br><small>' + esc(c.note || "") + '</small></td>' +
      '<td><label class="sr-only" for="plan-' + esc(c.key) + '">Planned for ' + esc(c.name) + '</label><input id="plan-' + esc(c.key) + '" class="plan-input" type="number" min="0" step="1" value="' + planned + '" data-cat="' + esc(c.key) + '"></td>' +
      "<td>" + money(actual) + "</td>" +
      '<td class="' + (left < 0 ? "neg" : "") + '">' + (left < 0 ? "−" : "") + money(Math.abs(left)) + "</td>" +
      '<td><div class="bar"><div class="bar-fill' + (actual > planned ? " over" : "") + '" style="width:' + pct + "%;background:" + esc(c.color) + '"></div></div><small>' + pct + "% of plan</small></td>" +
      "<td>" + status + "</td></tr>";
  }).join("");
  const planned = plannedTotal();
  const actual = actualTotal(S.month);
  const split = groupSplit(S.month, true);
  return '<h1>The monthly plan</h1>' +
    '<p class="lede">Twelve envelopes, one for each part of the household&rsquo;s life. The plan is set on payday and the &ldquo;planned&rdquo; column is editable — change a number and the totals below move with it. Actual spending is what really left the account in ' + esc(m.label) + '.</p>' +
    '<div class="stats">' +
    statCard("Planned", money(planned), "Twelve envelopes") +
    statCard("Actually spent", money(actual), "in " + esc(m.label)) +
    statCard(actual <= planned ? "Under plan" : "Over plan", money(Math.abs(planned - actual)), actual <= planned ? "Kept inside the plan" : "More than the plan allowed") +
    statCard("Savings rate", savingsRate(S.month).toFixed(1) + "%", "of income moved to savings") +
    "</div>" +
    '<section class="card"><h2>Envelopes for ' + esc(m.label) + '</h2><div class="table-wrap"><table class="budget-table"><thead><tr><th>Envelope</th><th>Planned</th><th>Spent</th><th>Left</th><th>Progress</th><th>Status</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
    '<p class="note">Tip: type a new planned amount, then press Tab — the totals above update at once. Add an envelope of your own below.</p></section>' +
    '<div class="grid-2">' +
    '<section class="card"><h2>Add an envelope</h2><form id="add-cat-form"><label>Envelope name <input id="new-cat-name" type="text" required maxlength="40" placeholder="e.g. Holiday fund"></label><label>Planned each month ($) <input id="new-cat-amount" type="number" min="1" step="1" required placeholder="100"></label><label>Kind <select id="new-cat-group"><option value="needs">Need</option><option value="wants" selected>Want</option><option value="savings">Saving</option></select></label><button class="btn" type="submit">Add envelope</button></form><p class="note" id="add-cat-msg"></p></section>' +
    '<section class="card"><h2>The 50/30/20 shape of this plan</h2>' +
    donutChart([
      { name: "Needs", value: split.needs, color: "#2f5d3a" },
      { name: "Wants", value: split.wants, color: "#c96f2e" },
      { name: "Savings", value: split.savings, color: "#4a7a8c" },
    ], { centre: money(planned), centreLabel: "Planned" }) +
    '<p class="note">Needs are ' + Math.round((split.needs / planned) * 100) + '% of the plan, wants ' + Math.round((split.wants / planned) * 100) + '%, savings ' + Math.round((split.savings / planned) * 100) + '%. The rule of thumb is 50 / 30 / 20; this household&rsquo;s mortgage pushes needs higher, so wants stay lean instead. <a href="#/guide">How the rule works &rarr;</a></p></section>' +
    "</div>";
}

// --- Transactions ledger --------------------------------------------------
function txnRows(list) {
  if (list.length === 0) return '<tr><td colspan="5">No transactions match. Try clearing the search or the filters.</td></tr>';
  return list.map(function (t) {
    return "<tr><td>" + esc(t.date) + "</td><td>" + esc(t.merchant) + (t.note ? "<br><small>" + esc(t.note) + "</small>" : "") + "</td><td>" + esc(catByKey(t.category).name) + "</td><td class=\"" + (t.type === "in" ? "ok" : "neg") + "\">" + (t.type === "in" ? "+" : "−") + money(t.amount) + "</td></tr>";
  }).join("");
}

function viewTransactions() {
  const all = TRANSACTIONS.concat(S.extraTxns);
  const moneyIn = all.filter(function (t) { return t.type === "in"; }).reduce(function (s, t) { return s + t.amount; }, 0);
  const moneyOut = all.filter(function (t) { return t.type === "out"; }).reduce(function (s, t) { return s + t.amount; }, 0);
  const options = '<option value="">All categories</option>' + allCategories().map(function (c) {
    return '<option value="' + esc(c.key) + '">' + esc(c.name) + "</option>";
  }).join("") + '<option value="income">Income</option>';
  return '<h1>The ledger</h1>' +
    '<p class="lede">Every movement in November 2026, newest first — ' + all.length + ' entries. Search for a shop, filter by envelope, sort by amount, or add a movement of your own. The totals move with whatever you add.</p>' +
    '<div class="stats">' +
    statCard("Money in", money(moneyIn), "Paydays and tutoring") +
    statCard("Money out", money(moneyOut), "Everything the household spent") +
    statCard("Net for November", money(moneyIn - moneyOut), "In minus out") +
    statCard("Entries", String(all.length), "In the November ledger") +
    "</div>" +
    '<section class="card"><h2>Find a movement</h2><div class="filters">' +
    '<label>Search <input id="txn-search" type="search" placeholder="e.g. market, dentist, pizza"></label>' +
    '<label>Envelope <select id="txn-cat">' + options + "</select></label>" +
    '<label>Type <select id="txn-type"><option value="">All</option><option value="out">Spending</option><option value="in">Income</option></select></label>' +
    '<label>Sort <select id="txn-sort"><option value="new">Newest first</option><option value="old">Oldest first</option><option value="high">Largest first</option><option value="low">Smallest first</option></select></label>' +
    '</div><p class="note" id="txn-count"></p>' +
    '<div class="table-wrap"><table class="ledger-table"><thead><tr><th>Date</th><th>Where</th><th>Envelope</th><th>Amount</th></tr></thead><tbody id="txn-rows">' + txnRows(all.slice().reverse()) + "</tbody></table></div>" +
    '<p><button class="btn btn-ghost" id="txn-csv" type="button">Download this ledger as CSV</button></p></section>' +
    '<section class="card"><h2>Add a movement</h2><form id="add-txn-form"><div class="form-grid">' +
    '<label>Date <input id="new-txn-date" type="date" value="2026-11-27" required></label>' +
    '<label>Where <input id="new-txn-merchant" type="text" required maxlength="60" placeholder="e.g. Maple Street Market"></label>' +
    '<label>Envelope <select id="new-txn-cat">' + allCategories().map(function (c) { return '<option value="' + esc(c.key) + '">' + esc(c.name) + "</option>"; }).join("") + "</select></label>" +
    '<label>Amount ($) <input id="new-txn-amount" type="number" min="0.01" step="0.01" required placeholder="25.00"></label>' +
    '<label>Type <select id="new-txn-type"><option value="out">Spending</option><option value="in">Income</option></select></label>' +
    '<label>Note <input id="new-txn-note" type="text" maxlength="80" placeholder="Optional note"></label>' +
    '</div><button class="btn" type="submit">Add to the ledger</button></form><p class="note" id="add-txn-msg"></p></section>';
}

// --- Bills & subscriptions ------------------------------------------------
function billPaid(i) { return S.billPaid[i] == null ? BILLS[i].paid : S.billPaid[i]; }
function subActive(i) { return S.subActive[i] == null ? SUBSCRIPTIONS[i].active : SUBSCRIPTIONS[i].active; }

function viewBills() {
  const total = BILLS.reduce(function (s, b) { return s + b.amount; }, 0);
  const paidSum = BILLS.reduce(function (s, b, i) { return s + (billPaid(i) ? b.amount : 0); }, 0);
  const stillDue = total - paidSum;
  const subTotal = SUBSCRIPTIONS.reduce(function (s, b, i) { return s + (subActive(i) ? b.amount : 0); }, 0);
  const rows = BILLS.map(function (b, i) {
    const paid = billPaid(i);
    return "<tr><td>" + esc(b.name) + "<br><small>" + esc(b.kind) + (b.autopay ? " · autopay" : " · pay by hand") + "</small></td><td>" + money(b.amount) + "</td><td>" + esc(b.due) + "</td><td>" +
      (paid ? '<span class="badge badge-ok">Paid</span>' : '<span class="badge badge-over">Due</span>') + "</td><td>" +
      '<button class="btn btn-small" type="button" data-bill="' + i + '">' + (paid ? "Mark unpaid" : "Mark paid") + "</button></td></tr>";
  }).join("");
  const subRows = SUBSCRIPTIONS.map(function (s, i) {
    const active = subActive(i);
    return "<tr><td>" + esc(s.name) + "<br><small>" + esc(s.what) + "</small></td><td>" + money(s.amount) + "</td><td>" + esc(s.next) + "</td><td>" +
      (active ? '<span class="badge badge-ok">Active</span>' : '<span class="badge badge-warn">Paused</span>') + "</td><td>" +
      '<button class="btn btn-small" type="button" data-sub="' + i + '">' + (active ? "Pause" : "Resume") + "</button></td></tr>";
  }).join("");
  return '<h1>Bills &amp; subscriptions</h1>' +
    '<p class="lede">Everything the household owes in November, and the subscriptions that renew quietly every month. Mark a bill paid and the &ldquo;still to pay&rdquo; total falls at once; pause a subscription and the monthly total follows.</p>' +
    '<div class="stats">' +
    statCard("Bills this month", money(total), BILLS.length + " bills") +
    statCard("Already paid", money(paidSum), "as of 27 November") +
    statCard("Still to pay", money(stillDue), stillDue === 0 ? "All settled" : "Due before month end") +
    statCard("Subscriptions", money(subTotal) + "/mo", SUBSCRIPTIONS.filter(function (s, i) { return subActive(i); }).length + " of " + SUBSCRIPTIONS.length + " active") +
    "</div>" +
    '<section class="card"><h2>November bills</h2><div class="table-wrap"><table><thead><tr><th>Bill</th><th>Amount</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
    '<p class="note">The household pays the mortgage, gym, internet, car insurance, mobile and home insurance by autopay, and the electricity, water and trash bills by hand when they arrive. Nothing is overdue.</p></section>' +
    '<section class="card"><h2>Subscriptions — ' + money(subTotal) + ' a month</h2><div class="table-wrap"><table><thead><tr><th>Service</th><th>Per month</th><th>Renews</th><th>Status</th><th></th></tr></thead><tbody>' + subRows + "</tbody></table></div>" +
    '<p class="note">Five subscriptions cost ' + money(56.45) + ' a month together — ' + money(56.45 * 12) + ' a year. Pausing GamePass alone would save ' + money(12.99 * 12) + ' a year. Review this list every January: anything nobody used in a month gets paused.</p></section>';
}

// --- Savings goals --------------------------------------------------------
function goalSaved(i) {
  if (S.goalSaved[i] != null) return S.goalSaved[i];
  if (i < GOALS.length) return GOALS[i].saved;
  const extra = S.extraGoals[i - GOALS.length];
  return extra ? (extra.saved || 0) : 0;
}

function viewGoals() {
  const all = GOALS.concat(S.extraGoals);
  const totalSaved = all.reduce(function (s, g, i) { return s + goalSaved(i); }, 0);
  const totalTarget = all.reduce(function (s, g) { return s + g.target; }, 0);
  const cards = all.map(function (g, i) {
    const saved = goalSaved(i);
    const pct = Math.min(100, Math.round((saved / g.target) * 100));
    const left = Math.max(0, g.target - saved);
    return '<article class="goal-card"><h3>' + esc(g.name) + "</h3><p>" + esc(g.note) + "</p>" +
      '<div class="bar big"><div class="bar-fill" style="width:' + pct + '%"></div></div>' +
      '<p class="goal-nums"><b>' + money(saved) + "</b> of " + money(g.target) + " · " + pct + "%</p>" +
      '<p class="note">' + (left === 0 ? "Goal reached — well done." : money(left) + " to go. At $300 a month, about " + Math.ceil(left / 300) + " more month" + (Math.ceil(left / 300) === 1 ? "" : "s") + ".") + "</p>" +
      '<p><button class="btn btn-small" type="button" data-goal="' + i + '" data-amount="50">Add $50</button> <button class="btn btn-small" type="button" data-goal="' + i + '" data-amount="100">Add $100</button></p></article>';
  }).join("");
  return '<h1>Savings goals</h1>' +
    '<p class="lede">The savings envelope of $1,200 a month is split between four goals. Press &ldquo;Add&rdquo; and the bar moves — this is how the household watches a goal creep towards its target.</p>' +
    '<div class="stats">' +
    statCard("Saved across goals", money(totalSaved), "of " + money(totalTarget) + " targeted") +
    statCard("Overall progress", Math.round((totalSaved / totalTarget) * 100) + "%", "All four goals together") +
    statCard("Emergency fund", money(goalSaved(0)) + " of " + money(12000), Math.round((goalSaved(0) / 12000) * 100) + "% — the first priority") +
    statCard("Monthly saving", money(1200), "$300 a month to each goal, roughly") +
    "</div>" +
    '<div class="goal-grid">' + cards + "</div>" +
    '<section class="card"><h2>Start a new goal</h2><form id="add-goal-form"><div class="form-grid">' +
    '<label>Goal name <input id="new-goal-name" type="text" required maxlength="40" placeholder="e.g. New bikes"></label>' +
    '<label>Target ($) <input id="new-goal-target" type="number" min="1" step="1" required placeholder="800"></label>' +
    '<label>Why this goal? <input id="new-goal-note" type="text" maxlength="90" placeholder="One line about what it is for"></label>' +
    '</div><button class="btn" type="submit">Add goal</button></form><p class="note" id="add-goal-msg"></p></section>';
}

// --- Reports --------------------------------------------------------------
function viewReports() {
  const spentSeries = MONTH_ORDER.map(function (k) { return monthSpent(k); });
  const incomeSeries = MONTH_ORDER.map(function (k) { return MONTHS[k].income.total; });
  const labels = MONTH_ORDER.map(function (k) { return MONTHS[k].label.split(" ")[0].slice(0, 3); });
  const m = monthData(S.month);
  const topCats = allCategories()
    .map(function (c) { return { name: c.name, value: m.actual[c.key] || 0, color: c.color }; })
    .filter(function (d) { return d.value > 0; })
    .sort(function (a, b) { return b.value - a.value; });
  const avgSpent = spentSeries.reduce(function (s, v) { return s + v; }, 0) / spentSeries.length;
  const dearestIdx = spentSeries.indexOf(Math.max.apply(null, spentSeries));
  const cheapestIdx = spentSeries.indexOf(Math.min.apply(null, spentSeries));
  const rows = MONTH_ORDER.map(function (k) {
    const mo = MONTHS[k];
    return "<tr><td>" + esc(mo.label) + "</td><td>" + money(mo.income.total) + "</td><td>" + money(monthSpent(k)) + "</td><td>" + money(mo.actual.savings) + "</td><td>" + money(monthLeft(k)) + "</td></tr>";
  }).join("");
  return '<h1>Reports</h1>' +
    '<p class="lede">Six months of the household&rsquo;s money, June to November 2026. The trend lines show whether spending is drifting up or down; the table underneath has every month&rsquo;s figures.</p>' +
    '<div class="stats">' +
    statCard("Average monthly spend", money(avgSpent), "June – November 2026") +
    statCard("Dearest month", money(spentSeries[dearestIdx]), MONTHS[MONTH_ORDER[dearestIdx]].label) +
    statCard("Cheapest month", money(spentSeries[cheapestIdx]), MONTHS[MONTH_ORDER[cheapestIdx]].label) +
    statCard("Total saved", money(MONTH_ORDER.reduce(function (s, k) { return s + MONTHS[k].actual.savings; }, 0)), "Six months of saving") +
    "</div>" +
    '<div class="grid-2">' +
    '<section class="card"><h2>Spending by month</h2>' + barChart(labels, spentSeries, { label: "Total spending per month, June to November 2026", highlight: 5 }) + '<p class="note">November is highlighted. ' + esc(MONTHS[MONTH_ORDER[dearestIdx]].label) + ' was the dearest month at ' + money(spentSeries[dearestIdx]) + '.</p></section>' +
    '<section class="card"><h2>Income vs spending</h2>' + lineChart(labels, incomeSeries, { label: "Monthly income, June to November 2026", showValues: true }) + '<p class="note">Income holds steady around ' + money(8300) + ' a month; the gap to spending is what is left over or saved.</p></section>' +
    "</div>" +
    '<section class="card"><h2>November spending by envelope</h2>' + donutChart(topCats, { centre: money(monthSpent(S.month)), centreLabel: "Spent in Nov" }) + "</section>" +
    '<section class="card"><h2>What the numbers say</h2><ul class="insights">' +
    INSIGHTS.map(function (x) { return "<li><h3>" + esc(x.title) + "</h3><p>" + esc(x.text) + "</p></li>"; }).join("") + "</ul></section>" +
    '<section class="card"><h2>Month by month</h2><div class="table-wrap"><table><thead><tr><th>Month</th><th>Income</th><th>Spent</th><th>Saved</th><th>Left over</th></tr></thead><tbody>' + rows + "</tbody></table></div></section>";
}

// --- Budget calculator ----------------------------------------------------
function viewCalculator() {
  return '<h1>Plan my month</h1>' +
    '<p class="lede">A what-if calculator built on the Alvarez household&rsquo;s own split. Move the sliders and the plan below rebuilds itself — the same envelopes, sized for your income.</p>' +
    '<section class="card"><h2>Your numbers</h2><div class="form-grid">' +
    '<label>Take-home pay each month ($)<span class="range-val" id="calc-pay-val">$8,370</span><input id="calc-pay" type="range" min="2000" max="15000" step="50" value="8370"></label>' +
    '<label>Housing each month ($)<span class="range-val" id="calc-rent-val">$1,850</span><input id="calc-rent" type="range" min="0" max="6000" step="25" value="1850"></label>' +
    '<label>Savings target (%)<span class="range-val" id="calc-save-val">20%</span><input id="calc-save" type="range" min="0" max="40" step="1" value="20"></label>' +
    '</div><div class="stats" id="calc-results"></div>' +
    '<div class="table-wrap"><table><thead><tr><th>Envelope</th><th>Suggested</th><th>Why</th></tr></thead><tbody id="calc-table"></tbody></table></div>' +
    '<p class="note" id="calc-note"></p></section>' +
    '<section class="card"><h2>How the suggestions are built</h2><ul class="insights">' +
    "<li><h3>Housing comes first</h3><p>Your housing number is taken as given — rent or a mortgage does not shrink because a rule says so. Everything else is sized from what is left.</p></li>" +
    "<li><h3>Savings is taken off the top</h3><p>The savings target is set aside before any spending envelope is sized, the way this household moves $1,200 on payday. What is left is split between needs and wants.</p></li>" +
    "<li><h3>Needs and wants follow the household&rsquo;s own split</h3><p>After housing and savings, the remaining money is divided the way the Alvarez envelopes divide it: about 62% needs and 38% wants, scaled to your income.</p></li>" +
    "</ul></section>";
}

// --- Guide ----------------------------------------------------------------
function viewGuide() {
  return '<h1>The household budget method</h1>' +
    '<p class="lede">This site runs on a simple method, written down so anyone in the house can follow it. No account, no bank connection, no data leaving the browser — just a plan, a ledger and a weekly look at both.</p>' +
    '<section class="card"><h2>The 50/30/20 rule, in plain words</h2>' +
    '<p>Take the money that lands in the account each month and split it three ways: about <b>50% for needs</b> — the things the household cannot do without — about <b>30% for wants</b> — the things that make life good — and <b>20% for savings</b> and paying down debt. This household&rsquo;s November plan is ' + money(4010) + ' needs, ' + money(790) + ' wants and ' + money(1200) + ' savings out of ' + money(6000) + ' planned — needs run high because of the mortgage, so wants stay lean. The percentages are a compass, not a law: a household with a big mortgage will lean the other way, and that is fine as long as savings still happens.</p>' +
    '<h3>What counts as what</h3><ul class="bullets">' +
    "<li><b>Needs:</b> housing, groceries, utilities, transport to work and school, health, the children's essentials, pet food.</li>" +
    "<li><b>Wants:</b> eating out, films and books, new clothes beyond replacements, holidays, the &ldquo;everything else&rdquo; envelope.</li>" +
    "<li><b>Savings:</b> the emergency fund first, then the goals on the <a href=\"#/goals\">Goals page</a>, then any extra debt payments.</li>" +
    "</ul></section>" +
    '<section class="card"><h2>The weekly routine</h2><ol class="steps">' +
    "<li><b>Sunday, fifteen minutes.</b> Open the ledger, check the week's spending against the envelopes, and move anything that landed in the wrong one.</li>" +
    "<li><b>Payday, five minutes.</b> Move the savings first — this household moves $1,200 before anything else is spent — then check the bills due before the next payday.</li>" +
    "<li><b>First of the month, half an hour.</b> Set the plan for the month ahead on the <a href=\"#/budget\">Budget page</a>: any birthday, school trip or car service coming up gets its own envelope.</li>" +
    "<li><b>January, one evening.</b> Read the <a href=\"#/reports\">Reports page</a>, cancel any subscription nobody used, and reset the goals.</li>" +
    "</ol></section>" +
    '<section class="card"><h2>Five habits that keep it working</h2><ul class="bullets">' +
    "<li><b>One weekly shop.</b> A list, one trip, no top-ups: the grocery envelope has stayed between $659.75 and $712.40 for six months.</li>" +
    "<li><b>Pizza Friday has a cap.</b> Dining out gets $260 a month and no more — when it runs out, dinner is cooked at home.</li>" +
    "<li><b>Every envelope has a number.</b> &ldquo;About $200&rdquo; is not a plan; $200 written down is.</li>" +
    "<li><b>Over is a signal, not a failure.</b> Three envelopes ran over in November by $61.75 between them. The plan bends; the household looks at why, and moves on.</li>" +
    "<li><b>The leftovers have a job too.</b> Unallocated money at month end goes to the goal furthest behind, not to the next shiny thing.</li>" +
    "</ul></section>" +
    '<section class="card"><h2>About this site</h2>' +
    "<p>Hearth Ledger is a working example built for a make.fun bounty: a household budget site that runs entirely from its own files, on a desktop and on a phone, with no network requests, no account and no tracking. The Alvarez household is fictional and the figures are an example — use the <a href=\"#/calculator\">calculator</a> to size the same envelopes for your own income. The site's source is plain HTML, CSS and JavaScript in the app/ folder of its repository.</p></section>";
}

const VIEWS = {
  "/": ["Hearth Ledger — Household Budget", viewHome],
  "/budget": ["The Monthly Plan — Hearth Ledger", viewBudget],
  "/transactions": ["The Ledger — Hearth Ledger", viewTransactions],
  "/bills": ["Bills & Subscriptions — Hearth Ledger", viewBills],
  "/goals": ["Savings Goals — Hearth Ledger", viewGoals],
  "/reports": ["Reports — Hearth Ledger", viewReports],
  "/calculator": ["Plan My Month — Hearth Ledger", viewCalculator],
  "/guide": ["The Budget Method — Hearth Ledger", viewGuide],
};

if (typeof module !== "undefined") {
  module.exports = {
    VIEWS, S, allCategories, catByKey, monthData, monthSpent, monthLeft,
    savingsRate, plannedTotal, actualTotal, groupSplit, billPaid, subActive, goalSaved,
  };
}
