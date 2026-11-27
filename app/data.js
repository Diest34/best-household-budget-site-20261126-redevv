// Hearth Ledger — the household's own numbers. One fictional family, the
// Alvarez household (two adults, two children, one dog), tracked month by
// month in US dollars. Every figure on the site comes from here: category
// plans, what was actually spent each month, the November ledger, the
// bills, the subscriptions and the savings goals. Nothing is fetched.

const HOUSE = {
  name: "The Alvarez Household",
  members: "Maya & Jordan, Sofia (9), Leo (6), and Biscuit the dog",
  place: "A three-bedroom house in Maplewood",
  currency: "USD",
  currentMonth: "2026-11",
};

// The twelve envelopes of the monthly plan. "group" is the 50/30/20 rule:
// needs, wants, savings. "planned" is the November plan; the same plan
// has held since June, so every month compares against it.
const CATEGORIES = [
  { key: "housing", name: "Housing", group: "needs", planned: 1850, color: "#2f5d3a", note: "Mortgage, taxes and insurance escrow" },
  { key: "groceries", name: "Groceries", group: "needs", planned: 720, color: "#7a9b3f", note: "Weekly shop at Maple Street Market" },
  { key: "utilities", name: "Utilities", group: "needs", planned: 310, color: "#4a7a8c", note: "Electric, water, gas, internet and phones" },
  { key: "transport", name: "Transport", group: "needs", planned: 420, color: "#5b7fa6", note: "Fuel, bus passes and car upkeep" },
  { key: "dining", name: "Dining out", group: "wants", planned: 260, color: "#c96f2e", note: "Takeaway Fridays and the odd lunch out" },
  { key: "entertainment", name: "Entertainment", group: "wants", planned: 180, color: "#a65b7a", note: "Films, books, games and days out" },
  { key: "health", name: "Health", group: "needs", planned: 240, color: "#3e7d6b", note: "Pharmacy, dentist and the clinic" },
  { key: "clothing", name: "Clothing", group: "wants", planned: 150, color: "#8a6d4b", note: "Growing children, mostly" },
  { key: "kids", name: "Kids & school", group: "needs", planned: 380, color: "#6b5b9e", note: "After-school club, lunches and supplies" },
  { key: "pets", name: "Pets", group: "needs", planned: 90, color: "#9e7b3f", note: "Biscuit's food, vet and treats" },
  { key: "savings", name: "Savings", group: "savings", planned: 1200, color: "#2f5d3a", note: "Moved to savings on payday, before anything else" },
  { key: "other", name: "Everything else", group: "wants", planned: 200, color: "#777777", note: "Gifts, haircuts and the unexpected" },
];

// Six months of real spending. "actual" is what each envelope really cost;
// the month's total spent is the sum of the actuals, and "left" is income
// minus spent. Savings is counted inside the actuals, so "left" is the
// unallocated remainder at month end.
const MONTHS = {
  "2026-06": {
    label: "June 2026",
    income: { maya: 4150, jordan: 3740, side: 320, total: 8210 },
    actual: { housing: 1850, groceries: 701.55, utilities: 246.8, transport: 411.25, dining: 238.9, entertainment: 165.4, health: 189, clothing: 210.75, kids: 355.6, pets: 68.9, savings: 1200, other: 204.15 },
  },
  "2026-07": {
    label: "July 2026",
    income: { maya: 4200, jordan: 3820, side: 320, total: 8340 },
    actual: { housing: 1850, groceries: 668.2, utilities: 301.15, transport: 389.4, dining: 296.75, entertainment: 178.9, health: 224.5, clothing: 88.3, kids: 431.8, pets: 81.45, savings: 1200, other: 192.6 },
  },
  "2026-08": {
    label: "August 2026",
    income: { maya: 4200, jordan: 3850, side: 320, total: 8370 },
    actual: { housing: 1850, groceries: 712.4, utilities: 318.6, transport: 405.8, dining: 251.3, entertainment: 196.25, health: 241, clothing: 154.9, kids: 368.45, pets: 92.1, savings: 1350, other: 178.35 },
  },
  "2026-09": {
    label: "September 2026",
    income: { maya: 4180, jordan: 3790, side: 320, total: 8290 },
    actual: { housing: 1850, groceries: 659.75, utilities: 264.9, transport: 377.6, dining: 229.45, entertainment: 131.2, health: 208.75, clothing: 112.6, kids: 389.3, pets: 77.8, savings: 1200, other: 149.9 },
  },
  "2026-10": {
    label: "October 2026",
    income: { maya: 4250, jordan: 3840, side: 320, total: 8410 },
    actual: { housing: 1850, groceries: 694.85, utilities: 292.3, transport: 419.55, dining: 288.1, entertainment: 171.65, health: 276.4, clothing: 143.25, kids: 418.9, pets: 85.6, savings: 1200, other: 187.45 },
  },
  "2026-11": {
    label: "November 2026",
    income: { maya: 4200, jordan: 3850, side: 320, total: 8370 },
    actual: { housing: 1998.5, groceries: 684.32, utilities: 402.69, transport: 398.1, dining: 228.1, entertainment: 94.29, health: 265, clothing: 96.4, kids: 402.15, pets: 74.2, savings: 1200, other: 163.8 },
  },
};

const MONTH_ORDER = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];

// The November ledger: every card and bank movement, newest last. "type"
// is "out" or "in". Amounts are dollars. The ledger and the November
// category totals in MONTHS agree: the out-rows of each envelope sum to
// that envelope's November actual, including the standing orders (the
// mortgage, the savings transfer) as well as the card spending.
const TRANSACTIONS = [
  { date: "2026-11-01", merchant: "Maple Street Market", category: "groceries", amount: 86.42, type: "out", note: "Weekly shop" },
  { date: "2026-11-01", merchant: "Mortgage — Maplewood Bank", category: "housing", amount: 1850, type: "out", note: "Standing order, 1st of the month" },
  { date: "2026-11-01", merchant: "Savings transfer", category: "savings", amount: 1200, type: "out", note: "Payday transfer to the savings account" },
  { date: "2026-11-02", merchant: "Maya — salary", category: "income", amount: 4200, type: "in", note: "Monthly pay, after tax" },
  { date: "2026-11-02", merchant: "Jordan — salary", category: "income", amount: 3850, type: "in", note: "Monthly pay, after tax" },
  { date: "2026-11-03", merchant: "City Power & Light", category: "utilities", amount: 142.3, type: "out", note: "October electricity" },
  { date: "2026-11-03", merchant: "Sunoco on Route 9", category: "transport", amount: 48.2, type: "out", note: "Fuel" },
  { date: "2026-11-04", merchant: "After-School Club", category: "kids", amount: 180, type: "out", note: "November club fees, both children" },
  { date: "2026-11-05", merchant: "Gym — Maplewood Fitness", category: "health", amount: 45, type: "out", note: "Monthly membership" },
  { date: "2026-11-06", merchant: "Pizza Friday — Tony's", category: "dining", amount: 38.5, type: "out", note: "Takeaway Friday" },
  { date: "2026-11-07", merchant: "Maple Street Market", category: "groceries", amount: 92.15, type: "out", note: "Weekly shop" },
  { date: "2026-11-08", merchant: "Internet — NorthLink", category: "utilities", amount: 79.99, type: "out", note: "Broadband" },
  { date: "2026-11-09", merchant: "Cinema — Maplewood 6", category: "entertainment", amount: 42, type: "out", note: "Family film, four tickets" },
  { date: "2026-11-10", merchant: "Pharmacy — Green Cross", category: "health", amount: 28.6, type: "out", note: "Prescriptions and vitamins" },
  { date: "2026-11-11", merchant: "School lunches", category: "kids", amount: 64, type: "out", note: "Two weeks of school lunches" },
  { date: "2026-11-12", merchant: "Pet Store — Happy Paws", category: "pets", amount: 74.2, type: "out", note: "Biscuit's food and treats" },
  { date: "2026-11-13", merchant: "Sunoco on Route 9", category: "transport", amount: 51.4, type: "out", note: "Fuel" },
  { date: "2026-11-13", merchant: "Pizza Friday — Tony's", category: "dining", amount: 41.75, type: "out", note: "Takeaway Friday" },
  { date: "2026-11-14", merchant: "Maple Street Market", category: "groceries", amount: 104.6, type: "out", note: "Weekly shop, stocked the pantry" },
  { date: "2026-11-15", merchant: "Water — Maplewood Utilities", category: "utilities", amount: 68.4, type: "out", note: "Water and sewer" },
  { date: "2026-11-16", merchant: "Dentist — Dr. Patel", category: "health", amount: 120, type: "out", note: "Leo's check-up and cleaning" },
  { date: "2026-11-17", merchant: "Tutoring — Maya's side work", category: "income", amount: 320, type: "in", note: "Four evening sessions" },
  { date: "2026-11-18", merchant: "Mobile — NorthLink", category: "utilities", amount: 112, type: "out", note: "Two lines" },
  { date: "2026-11-18", merchant: "Car insurance — SafeDrive", category: "transport", amount: 186, type: "out", note: "Monthly premium" },
  { date: "2026-11-19", merchant: "Bookshop — Chapter One", category: "entertainment", amount: 36.8, type: "out", note: "Three books for Sofia" },
  { date: "2026-11-20", merchant: "Pizza Friday — Tony's", category: "dining", amount: 36.9, type: "out", note: "Takeaway Friday" },
  { date: "2026-11-21", merchant: "Maple Street Market", category: "groceries", amount: 88.3, type: "out", note: "Weekly shop" },
  { date: "2026-11-22", merchant: "Kids' shoes — Footloose", category: "clothing", amount: 96.4, type: "out", note: "Winter boots for Leo" },
  { date: "2026-11-23", merchant: "School supplies — Paper Trail", category: "kids", amount: 42.15, type: "out", note: "Notebooks, pens and paint" },
  { date: "2026-11-24", merchant: "Home insurance — SafeDrive", category: "housing", amount: 148.5, type: "out", note: "Monthly premium, escrowed" },
  { date: "2026-11-24", merchant: "Sunoco on Route 9", category: "transport", amount: 44.1, type: "out", note: "Fuel" },
  { date: "2026-11-25", merchant: "Dentist — Dr. Patel", category: "health", amount: 71.4, type: "out", note: "Maya's filling" },
  { date: "2026-11-26", merchant: "Thanksgiving groceries", category: "groceries", amount: 142.85, type: "out", note: "The big shop, hosting this year" },
  { date: "2026-11-26", merchant: "Restaurant — The Copper Pot", category: "dining", amount: 86.45, type: "out", note: "Dinner out with friends" },
  { date: "2026-11-27", merchant: "Streaming — StreamMax", category: "entertainment", amount: 15.49, type: "out", note: "Monthly subscription" },
  { date: "2026-11-27", merchant: "Maple Street Market", category: "groceries", amount: 78.6, type: "out", note: "Top-up shop" },
  { date: "2026-11-27", merchant: "Bus passes — December", category: "transport", amount: 68.4, type: "out", note: "Two monthly passes, bought early" },
  { date: "2026-11-28", merchant: "Gift — Grandma's birthday", category: "other", amount: 58.9, type: "out", note: "Present and card" },
  { date: "2026-11-28", merchant: "Haircuts — Snip & Clip", category: "other", amount: 64, type: "out", note: "Three haircuts" },
  { date: "2026-11-29", merchant: "School trip — Sofia", category: "kids", amount: 116, type: "out", note: "Museum trip and packed lunch" },
  { date: "2026-11-29", merchant: "Cafe — Corner Table", category: "dining", amount: 24.5, type: "out", note: "Coffee and cake, Saturday morning" },
  { date: "2026-11-30", merchant: "Maple Street Market", category: "groceries", amount: 91.4, type: "out", note: "Last shop of the month" },
  { date: "2026-11-30", merchant: "Miscellaneous — cash", category: "other", amount: 40.9, type: "out", note: "Cash spending, unreceipted" },
];

// Bills that fall due in November. "paid" is the state as of 27 November:
// everything due so far is paid, and the 28th's trash bill is still open.
const BILLS = [
  { name: "Mortgage — Maplewood Bank", amount: 1850, due: "2026-11-01", autopay: true, paid: true, kind: "Housing" },
  { name: "Gym — Maplewood Fitness", amount: 45, due: "2026-11-05", autopay: true, paid: true, kind: "Health" },
  { name: "Internet — NorthLink", amount: 79.99, due: "2026-11-08", autopay: true, paid: true, kind: "Utilities" },
  { name: "Electricity — City Power & Light", amount: 142.3, due: "2026-11-03", autopay: false, paid: true, kind: "Utilities" },
  { name: "Water — Maplewood Utilities", amount: 68.4, due: "2026-11-15", autopay: false, paid: true, kind: "Utilities" },
  { name: "Car insurance — SafeDrive", amount: 186, due: "2026-11-18", autopay: true, paid: true, kind: "Transport" },
  { name: "Mobile — NorthLink (2 lines)", amount: 112, due: "2026-11-18", autopay: true, paid: true, kind: "Utilities" },
  { name: "Home insurance — SafeDrive", amount: 148.5, due: "2026-11-24", autopay: true, paid: true, kind: "Housing" },
  { name: "Trash & recycling", amount: 32.1, due: "2026-11-28", autopay: false, paid: false, kind: "Utilities" },
];

// Subscriptions that renew every month. "active" can be switched off on
// the Bills page; the monthly total follows.
const SUBSCRIPTIONS = [
  { name: "StreamMax", amount: 15.49, what: "Films and series", next: "2026-12-27", active: true },
  { name: "TuneWave", amount: 10.99, what: "Music, family plan", next: "2026-12-03", active: true },
  { name: "CloudBox", amount: 9.99, what: "Photo backup, 2 TB", next: "2026-12-11", active: true },
  { name: "NewsPlus", amount: 6.99, what: "Local newspaper", next: "2026-12-15", active: true },
  { name: "GamePass", amount: 12.99, what: "Games for the children", next: "2026-12-19", active: true },
];

// Savings goals. "saved" is the balance on 27 November 2026.
const GOALS = [
  { name: "Emergency fund", target: 12000, saved: 8200, note: "Six months of essentials, for the day something breaks" },
  { name: "Family vacation", target: 3500, saved: 2100, note: "A week by the coast next summer" },
  { name: "Next car", target: 15000, saved: 6400, note: "Replace the old hatchback before it gives up" },
  { name: "Kitchen refresh", target: 5000, saved: 1250, note: "New worktops and a proper pantry" },
];

// Short, plain-language reads on the last six months, shown on Reports.
const INSIGHTS = [
  { title: "Groceries are the steadiest envelope", text: "Six months between $659.75 and $712.40, and November's $684.32 sits right in the middle. The weekly shop at Maple Street Market is doing its job." },
  { title: "August was the dearest month", text: "Spending hit $6,119.15 in August, when the savings transfer went up to $1,350 and the summer holidays pushed entertainment and groceries up. October was nearly as dear at $6,028.05; November, at $6,007.55, is $20.50 lighter than October." },
  { title: "Three envelopes ran over in November", text: "Utilities ($402.69 of $310), health ($265 of $240) and kids & school ($402.15 of $380) all went past plan. Together they overspent by $139.84 — covered by the $2,362.45 left over." },
  { title: "The savings habit holds", text: "$1,200 moved to savings in five of the last six months, and $1,350 in August. At this pace the emergency fund reaches $12,000 in about three more months." },
];

if (typeof module !== "undefined") {
  module.exports = { HOUSE, CATEGORIES, MONTHS, MONTH_ORDER, TRANSACTIONS, BILLS, SUBSCRIPTIONS, GOALS, INSIGHTS };
}
