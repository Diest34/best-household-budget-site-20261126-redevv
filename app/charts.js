// Hearth Ledger — hand-drawn SVG charts. No chart library, no network:
// each function takes plain numbers and returns an SVG string the views
// drop straight into the page.

function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function fmtNum(n, decimals) {
  return Number(n).toLocaleString("en-US", {
    minimumFractionDigits: decimals == null ? 0 : decimals,
    maximumFractionDigits: decimals == null ? 0 : decimals,
  });
}

function money(n) {
  return "$" + fmtNum(n, n % 1 === 0 ? 0 : 2);
}

// Vertical bars with a value label on top of each bar.
function barChart(labels, values, opts) {
  opts = opts || {};
  const W = 640, H = 260, padL = 56, padB = 30, padT = 28;
  const max = Math.max.apply(null, values) * 1.12;
  const plotW = W - padL - 16, plotH = H - padT - padB;
  const bw = Math.min(56, (plotW / values.length) * 0.6);
  let out = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.label || "Bar chart") + '">';
  out += '<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + (H - padB) + '" stroke="#c9c2b4" stroke-width="1"/>';
  out += '<line x1="' + padL + '" y1="' + (H - padB) + '" x2="' + (W - 16) + '" y2="' + (H - padB) + '" stroke="#c9c2b4" stroke-width="1"/>';
  for (let g = 0; g <= 4; g++) {
    const v = (max / 4) * g;
    const y = H - padB - (v / max) * plotH;
    out += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - 16) + '" y2="' + y.toFixed(1) + '" stroke="#e8e2d4" stroke-width="1"/>';
    out += '<text x="' + (padL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#6b655a">$' + fmtNum(v) + "</text>";
  }
  values.forEach(function (v, i) {
    const x = padL + (i + 0.5) * (plotW / values.length) - bw / 2;
    const h = (v / max) * plotH;
    const y = H - padB - h;
    const hi = opts.highlight === i;
    out += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="4" fill="' + (hi ? "#c96f2e" : "#2f5d3a") + '"/>';
    out += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#2b2620">$' + fmtNum(v) + "</text>";
    out += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#6b655a">' + esc(labels[i]) + "</text>";
  });
  return out + "</svg>";
}

// A line with dots and value labels, for a trend over months.
function lineChart(labels, values, opts) {
  opts = opts || {};
  const W = 640, H = 260, padL = 56, padB = 30, padT = 28;
  const lo = opts.min != null ? opts.min : Math.min.apply(null, values) * 0.94;
  const hi = opts.max != null ? opts.max : Math.max.apply(null, values) * 1.04;
  const plotW = W - padL - 16, plotH = H - padT - padB;
  function X(i) { return padL + (i / (values.length - 1)) * plotW; }
  function Y(v) { return H - padB - ((v - lo) / (hi - lo)) * plotH; }
  let out = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.label || "Line chart") + '">';
  for (let g = 0; g <= 4; g++) {
    const v = lo + ((hi - lo) / 4) * g;
    const y = Y(v);
    out += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - 16) + '" y2="' + y.toFixed(1) + '" stroke="#e8e2d4" stroke-width="1"/>';
    out += '<text x="' + (padL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#6b655a">$' + fmtNum(v) + "</text>";
  }
  out += '<polyline points="' + values.map(function (v, i) { return X(i).toFixed(1) + "," + Y(v).toFixed(1); }).join(" ") + '" fill="none" stroke="#2f5d3a" stroke-width="2.5" stroke-linejoin="round"/>';
  values.forEach(function (v, i) {
    out += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="4.5" fill="#fff" stroke="#2f5d3a" stroke-width="2.5"/>';
    if (opts.showValues) {
      out += '<text x="' + X(i).toFixed(1) + '" y="' + (Y(v) - 10).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#2b2620">$' + fmtNum(v) + "</text>";
    }
    out += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#6b655a">' + esc(labels[i]) + "</text>";
  });
  return out + "</svg>";
}

// Horizontal bars, one per category, with the amount at the end.
function hbarChart(items, opts) {
  opts = opts || {};
  const W = 640, rowH = 34, padL = 132, padR = 84, padT = 8;
  const H = padT + items.length * rowH + 8;
  const max = Math.max.apply(null, items.map(function (d) { return d.value; })) * 1.08;
  let out = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.label || "Horizontal bar chart") + '">';
  items.forEach(function (d, i) {
    const y = padT + i * rowH;
    const w = ((W - padL - padR) * d.value) / max;
    out += '<text x="' + (padL - 10) + '" y="' + (y + 20) + '" text-anchor="end" font-size="12" fill="#2b2620">' + esc(d.name) + "</text>";
    out += '<rect x="' + padL + '" y="' + (y + 6) + '" width="' + Math.max(2, w).toFixed(1) + '" height="18" rx="4" fill="' + esc(d.color || "#2f5d3a") + '"/>';
    out += '<text x="' + (padL + w + 8).toFixed(1) + '" y="' + (y + 20) + '" font-size="12" font-weight="600" fill="#2b2620">' + money(d.value) + "</text>";
  });
  return out + "</svg>";
}

// A donut with a legend. "items" carry name, value and colour; "centre"
// is the text in the hole.
function donutChart(items, opts) {
  opts = opts || {};
  const total = items.reduce(function (s, d) { return s + d.value; }, 0);
  const cx = 110, cy = 110, r = 82, inner = 54;
  let a0 = -Math.PI / 2;
  let paths = "";
  items.forEach(function (d) {
    const frac = d.value / total;
    const a1 = a0 + frac * Math.PI * 2;
    const large = frac > 0.5 ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const xi1 = cx + inner * Math.cos(a1), yi1 = cy + inner * Math.sin(a1);
    const xi0 = cx + inner * Math.cos(a0), yi0 = cy + inner * Math.sin(a0);
    paths += '<path d="M ' + x0.toFixed(1) + " " + y0.toFixed(1) + " A " + r + " " + r + " 0 " + large + " 1 " + x1.toFixed(1) + " " + y1.toFixed(1) +
      " L " + xi1.toFixed(1) + " " + yi1.toFixed(1) + " A " + inner + " " + inner + " 0 " + large + " 0 " + xi0.toFixed(1) + " " + yi0.toFixed(1) + ' Z" fill="' + esc(d.color) + '"/>';
    a0 = a1;
  });
  let legend = "";
  items.forEach(function (d) {
    const pct = Math.round((d.value / total) * 1000) / 10;
    legend += '<div class="legend-row"><span class="swatch" style="background:' + esc(d.color) + '"></span><span class="legend-name">' + esc(d.name) + '</span><span class="legend-val">' + money(d.value) + " · " + pct + "%</span></div>";
  });
  const svg = '<svg viewBox="0 0 220 220" role="img" aria-label="' + esc(opts.label || "Donut chart") + '">' + paths +
    '<text x="110" y="104" text-anchor="middle" font-size="13" fill="#6b655a">' + esc(opts.centreLabel || "Total") + '</text>' +
    '<text x="110" y="126" text-anchor="middle" font-size="19" font-weight="700" fill="#2b2620">' + esc(opts.centre || money(total)) + "</text></svg>";
  return '<div class="donut-wrap">' + svg + '<div class="legend">' + legend + "</div></div>";
}

if (typeof module !== "undefined") {
  module.exports = { esc, fmtNum, money, barChart, lineChart, hbarChart, donutChart };
}
