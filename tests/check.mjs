// Hearth Ledger — local checks (Node 22, standard library only).
// Run: node tests/check.mjs
// Prints PASS n/n and exits non-zero on any failure. The browser checks
// start serve.ts on port 8091 and render every route in headless Chrome.

import { execFileSync, spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const appDir = join(root, "app");
const require = createRequire(import.meta.url);

const CHROME = join(process.env.HOME, ".cache/ms-playwright/chromium-1255/chrome-linux64/chrome");

let passed = 0;
let failed = 0;
function check(name, ok, detail) {
  if (ok) { passed++; console.log("PASS  " + name); }
  else { failed++; console.log("FAIL  " + name + (detail ? " — " + detail : "")); }
}
function near(a, b, eps) { return Math.abs(a - b) < (eps || 0.01); }

// --- load the app's own modules the way the browser does ------------------
const DATA = require(join(appDir, "data.js"));
Object.assign(global, DATA);
const charts = require(join(appDir, "charts.js"));
Object.assign(global, charts);
const views = require(join(appDir, "views.js"));
Object.assign(global, views);
const { HOUSE, CATEGORIES, MONTHS, MONTH_ORDER, TRANSACTIONS, BILLS, SUBSCRIPTIONS, GOALS, INSIGHTS } = DATA;

// --- data integrity -------------------------------------------------------
check("12 budget envelopes", CATEGORIES.length === 12, "got " + CATEGORIES.length);
check("planned total is 6000", views.plannedTotal() === 6000, "got " + views.plannedTotal());
const split = views.groupSplit("2026-11", true);
check("needs planned 4010", split.needs === 4010, "got " + split.needs);
check("wants planned 790", split.wants === 790, "got " + split.wants);
check("savings planned 1200", split.savings === 1200, "got " + split.savings);
check("category keys unique", new Set(CATEGORIES.map((c) => c.key)).size === 12);
check("planned amounts positive", CATEGORIES.every((c) => c.planned > 0));

for (const key of MONTH_ORDER) {
  const m = MONTHS[key];
  const spent = views.monthSpent(key);
  check("month " + key + " spent is a sum of actuals", spent > 5000 && spent < 6500, "spent " + spent);
  check("month " + key + " income exceeds spending", m.income.total > spent);
  check("month " + key + " income parts sum to total",
    near(m.income.maya + m.income.jordan + m.income.side, m.income.total));
}
check("November spent is 6007.55", near(views.monthSpent("2026-11"), 6007.55), "got " + views.monthSpent("2026-11"));
check("November left is 2362.45", near(views.monthLeft("2026-11"), 2362.45), "got " + views.monthLeft("2026-11"));
check("November savings rate 14.3%", near(views.savingsRate("2026-11"), 14.33, 0.05), "got " + views.savingsRate("2026-11"));
check("August is the dearest month",
  views.monthSpent("2026-08") === Math.max.apply(null, MONTH_ORDER.map(views.monthSpent)) && near(views.monthSpent("2026-08"), 6119.15));
check("September is the cheapest month",
  views.monthSpent("2026-09") === Math.min.apply(null, MONTH_ORDER.map(views.monthSpent)) && near(views.monthSpent("2026-09"), 5651.25));

// --- ledger agrees with the November category totals ----------------------
check("43 ledger entries", TRANSACTIONS.length === 43, "got " + TRANSACTIONS.length);
const inSum = TRANSACTIONS.filter((t) => t.type === "in").reduce((s, t) => s + t.amount, 0);
const outSum = TRANSACTIONS.filter((t) => t.type === "out").reduce((s, t) => s + t.amount, 0);
check("ledger money in is 8370", near(inSum, 8370), "got " + inSum);
check("ledger money out equals November spent", near(outSum, views.monthSpent("2026-11")), "got " + outSum);
for (const c of CATEGORIES) {
  const catSum = TRANSACTIONS.filter((t) => t.category === c.key).reduce((s, t) => s + t.amount, 0);
  check("ledger sums to November actual for " + c.key, near(catSum, MONTHS["2026-11"].actual[c.key]), "ledger " + catSum + " vs actual " + MONTHS["2026-11"].actual[c.key]);
}
check("ledger dates are all in November 2026", TRANSACTIONS.every((t) => t.date.startsWith("2026-11-")));
check("ledger amounts positive", TRANSACTIONS.every((t) => t.amount > 0));

// --- bills, subscriptions, goals ------------------------------------------
check("9 November bills", BILLS.length === 9, "got " + BILLS.length);
const billTotal = BILLS.reduce((s, b) => s + b.amount, 0);
check("bills total 2664.29", near(billTotal, 2664.29), "got " + billTotal);
check("8 of 9 bills paid", BILLS.filter((b) => b.paid).length === 8);
check("one bill still due: trash 32.10", BILLS.filter((b) => !b.paid).length === 1 && BILLS.find((b) => !b.paid).amount === 32.1);
check("5 subscriptions", SUBSCRIPTIONS.length === 5);
const subTotal = SUBSCRIPTIONS.reduce((s, b) => s + b.amount, 0);
check("subscriptions total 56.45/mo", near(subTotal, 56.45), "got " + subTotal);
check("4 savings goals", GOALS.length === 4);
const goalSavedTotal = GOALS.reduce((s, g) => s + g.saved, 0);
check("goals saved total 17950", goalSavedTotal === 17950, "got " + goalSavedTotal);
check("no goal over target", GOALS.every((g) => g.saved < g.target));
check("4 insights", INSIGHTS.length === 4);

// --- charts ---------------------------------------------------------------
const line = charts.lineChart(["Jun", "Jul"], [100, 120], { showValues: true });
check("line chart is svg with values", line.includes("<svg") && line.includes("120") && line.includes("Jun"));
const bars = charts.barChart(["Jun", "Jul"], [100, 120], {});
check("bar chart is svg with values", bars.includes("<svg") && bars.includes("120"));
const hbars = charts.hbarChart([{ name: "Housing", value: 1850, color: "#2f5d3a" }], {});
check("hbar chart lists category", hbars.includes("Housing") && hbars.includes("$1,850"));
const donut = charts.donutChart([{ name: "Needs", value: 4010, color: "#2f5d3a" }], { centre: "$6,000" });
check("donut has centre and legend", donut.includes("$6,000") && donut.includes("Needs"));

// --- views render ---------------------------------------------------------
const expected = {
  "/": ["Every dollar has a job", "$8,370", "$6,007.55", "Latest from the ledger"],
  "/budget": ["The monthly plan", "Envelopes for", "Add an envelope", "50/30/20"],
  "/transactions": ["The ledger", "Find a movement", "Add a movement", "Download this ledger as CSV"],
  "/bills": ["Bills &amp; subscriptions", "November bills", "Subscriptions", "Mark paid"],
  "/goals": ["Savings goals", "Emergency fund", "Add $50", "Start a new goal"],
  "/reports": ["Reports", "Spending by month", "What the numbers say", "Month by month"],
  "/calculator": ["Plan my month", "Take-home pay", "Your numbers", "How the suggestions are built"],
  "/guide": ["The household budget method", "50/30/20", "The weekly routine", "Five habits"],
};
for (const [route, words] of Object.entries(expected)) {
  const html = views.VIEWS[route][1]();
  check("view " + route + " renders", typeof html === "string" && html.length > 500);
  check("view " + route + " has content", words.every((w) => html.includes(w)), "missing: " + words.filter((w) => !html.includes(w)).join(", "));
  check("view " + route + " has no undefined", !html.includes("undefined"));
  check("view " + route + " has no placeholder text", !/lorem ipsum|TODO|XXX/i.test(html));
}
check("all 8 routes registered", Object.keys(views.VIEWS).length === 8, "got " + Object.keys(views.VIEWS).length);

// --- offline: no network references in app/ --------------------------------
const appFiles = readdirSync(appDir).filter((f) => /\.(html|js|css)$/.test(f));
for (const f of appFiles) {
  const text = readFileSync(join(appDir, f), "utf8");
  check("app/" + f + " has no absolute URL", !/https?:\/\/|wss?:\/\/|\/\/[a-z0-9-]+\.[a-z]{2,}/i.test(text), "found URL");
  check("app/" + f + " has no fetch/XHR", !/\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(text));
}
const indexHtml = readFileSync(join(appDir, "index.html"), "utf8");
check("index loads only local files", ["data.js", "charts.js", "views.js", "main.js", "style.css"].every((f) => indexHtml.includes(f)));
check("index has all 8 nav links", ["#/", "#/budget", "#/transactions", "#/bills", "#/goals", "#/reports", "#/calculator", "#/guide"].every((h) => indexHtml.includes('href="' + h + '"')));

// --- main.ts hand-in ------------------------------------------------------
const outDir = join(root, "out-test");
execFileSync("rm", ["-rf", outDir]);
execFileSync("node", ["main.ts"], { cwd: root, env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir } });
check("main.ts writes dossier.json", existsSync(join(outDir, "dossier.json")));
const dossier = JSON.parse(readFileSync(join(outDir, "dossier.json"), "utf8"));
check("dossier has app files", dossier.text && dossier.text.includes("app/index.html"));
check("dossier lists 4 screenshots", Array.isArray(dossier.images) && dossier.images.length === 4, "images: " + (dossier.images && dossier.images.length));
check("dossier cover is the first screenshot", typeof dossier.cover === "number" && dossier.images[dossier.cover].name === "1-home.jpg");
check("main.ts copies app/", existsSync(join(outDir, "app", "index.html")));
check("main.ts runs twice identically", (() => {
  const out2 = join(root, "out-test2");
  execFileSync("rm", ["-rf", out2]);
  execFileSync("node", ["main.ts"], { cwd: root, env: { ...process.env, MAKEFUN_OUTPUT_DIR: out2 } });
  const a = readFileSync(join(outDir, "dossier.json"), "utf8");
  const b = readFileSync(join(out2, "dossier.json"), "utf8");
  execFileSync("rm", ["-rf", out2]);
  return a === b;
})());

// --- screenshots (when present) -------------------------------------------
const shotsDir = join(root, "screenshots");
const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((f) => /\.(jpg|png)$/i.test(f)) : [];
check("3-4 screenshots present", shots.length >= 3 && shots.length <= 4, "got " + shots.length);
if (shots.length > 0) {
  for (const f of shots) {
    const size = statSync(join(shotsDir, f)).size;
    check("screenshot " + f + " under 256 KiB", size <= 262144, size + " bytes");
  }
  const dims = execFileSync("python3", ["-c",
    "import json,sys; from PIL import Image; " +
    "print(json.dumps({f: Image.open('" + shotsDir + "/' + f).size for f in " + JSON.stringify(shots) + "}))",
  ], { encoding: "utf8" });
  const sizes = JSON.parse(dims);
  for (const [f, [w, h]] of Object.entries(sizes)) {
    check("screenshot " + f + " dimensions ok", Math.max(w, h) <= 1280 && Math.min(w, h) >= 360, w + "x" + h);
  }
  check("first screenshot is the cover (1-home.jpg)", shots.sort()[0] === "1-home.jpg");
  check("one screenshot is phone-sized", Object.values(sizes).some(([w, h]) => Math.min(w, h) <= 500));
}

// --- browser render of every route ----------------------------------------
if (existsSync(CHROME)) {
  const server = spawn("node", ["serve.ts", "--port", "8091"], { cwd: root, stdio: "ignore" });
  await new Promise((r) => setTimeout(r, 1200));
  try {
    const routes = {
      "#/": "Every dollar has a job",
      "#/budget": "The monthly plan",
      "#/transactions": "Find a movement",
      "#/bills": "November bills",
      "#/goals": "Savings goals",
      "#/reports": "Spending by month",
      "#/calculator": "Take-home pay",
      "#/guide": "The weekly routine",
    };
    for (const [hash, marker] of Object.entries(routes)) {
      const dom = execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--no-sandbox", "--virtual-time-budget=5000", "--dump-dom", "http://127.0.0.1:8091/" + hash], { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
      check("browser renders " + hash, dom.includes(marker) && !dom.includes(">undefined<"), "marker: " + marker);
    }
  } finally {
    server.kill();
  }
} else {
  console.log("SKIP  browser checks (no Chrome found)");
}

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
