// Shared by the website (browser) and the daily LinkedIn poster (Node).
// Both draw the exact same card, so what you preview is what gets posted.

export const dayFromDate = (date, tz) => {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(date).split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 864e5);
};
export const launchDay = cfg => { const [y, m, d] = cfg.launch.split("-").map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 864e5); };
export const cardNumber = (cfg, day) => day - launchDay(cfg) + 1;

// Same fact for everyone on a given day; order looks shuffled but cycles through every fact.
export const pick = (cfg, day) => {
  const n = cfg.facts.length, step = [11, 13, 17, 19, 23].find(s => n % s) || 1;
  return cfg.facts[((day * step) % n + n) % n];
};

export const plainPost = (cfg, item) =>
  `${item.f}\n\nTip: ${item.p}\n\n${cfg.hashtags.map(h => "#" + h).join(" ")}`;

// LinkedIn's post format reserves some characters, so they need a backslash. Hashtags use a template.
export const linkedinPost = (cfg, item) => {
  const esc = s => s.replace(/[\\|{}@\[\]()<>#*_~]/g, "\\$&");
  return `${esc(item.f)}\n\nTip: ${esc(item.p)}\n\n${cfg.hashtags.map(h => `{hashtag|\\#|${h}}`).join(" ")}`;
};

const rngFor = seed => { let a = seed * 9301 + 49297 >>> 0; return () => { a = a + 0x6D2B79F5 >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

const THEMES = [
  { bg: "#2B4BFF", fg: "#FFFFFF", a: "#FFC93C", b: "#FF4FA3" },
  { bg: "#FFC93C", fg: "#10243A", a: "#2B4BFF", b: "#E6007A" },
  { bg: "#10243A", fg: "#EEF1F8", a: "#3DDBD9", b: "#FFC93C" },
  { bg: "#FF4FA3", fg: "#10243A", a: "#FFFFFF", b: "#2B4BFF" },
  { bg: "#0E8F7A", fg: "#FFFFFF", a: "#FFE066", b: "#10243A" }
];
const HEAD = '"Bricolage Grotesque", system-ui, sans-serif', BODY = '"Instrument Sans", system-ui, sans-serif';

function wrap(ctx, text, font, maxW) {
  ctx.font = font; const lines = []; let line = "";
  for (const w of text.split(" ")) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  lines.push(line); return lines;
}

export function drawCard(ctx, cfg, day, W = 1080, H = 1350) {
  const r = rngFor(day), th = THEMES[Math.floor(r() * THEMES.length)], item = pick(cfg, day);
  ctx.clearRect(0, 0, W, H); ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H);

  // Signal arcs: origin, angle, spread, thickness and spacing change every day
  const ox = 260 + r() * 560, oy = H + 20 + r() * 40, ang = -Math.PI / 2 + (r() - .5) * .9, span = 1.0 + r() * .6;
  const n = 5 + Math.floor(r() * 2), gap = 88 + r() * 24, lw = 24 + r() * 26;
  ctx.lineCap = "round";
  for (let i = 1; i <= n; i++) {
    ctx.globalAlpha = Math.max(.18, 1 - i / (n + 1) * .85);
    ctx.strokeStyle = i % 2 ? th.a : th.b; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.arc(ox, oy, i * gap, ang - span / 2, ang + span / 2); ctx.stroke();
  }
  // Devices: small dots scattered along the waves
  for (let k = 0; k < 14; k++) {
    const rad = (1 + r() * n) * gap, a = ang + (r() - .5) * span * .9;
    ctx.globalAlpha = .9; ctx.fillStyle = th.fg;
    ctx.beginPath(); ctx.arc(ox + Math.cos(a) * rad, oy + Math.sin(a) * rad, 5 + r() * 7, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.fillStyle = th.fg; ctx.beginPath(); ctx.arc(ox, Math.min(oy, H - 40), 26, 0, 7); ctx.fill();

  // Header strip
  ctx.fillStyle = th.fg; ctx.textBaseline = "alphabetic";
  ctx.font = `800 34px ${HEAD}`; ctx.textAlign = "left"; ctx.fillText(cfg.brand, 60, 104);
  ctx.font = `600 30px ${BODY}`; ctx.textAlign = "right"; ctx.fillText("No. " + cardNumber(cfg, day), W - 60, 104);
  ctx.textAlign = "left"; ctx.globalAlpha = .35; ctx.fillRect(60, 132, W - 120, 3); ctx.globalAlpha = 1;

  // Fact text, shrinks to fit
  let size = 76, lines;
  do { size -= 2; lines = wrap(ctx, item.f, `800 ${size}px ${HEAD}`, W - 120); } while (lines.length > 7 && size > 40);
  ctx.font = `800 ${size}px ${HEAD}`;
  lines.forEach((l, i) => ctx.fillText(l, 60, 235 + i * size * 1.14));

  // Tip, in the space under the fact
  const tipFont = `600 36px ${BODY}`, tipTop = 235 + (lines.length - 1) * size * 1.14 + 90;
  ctx.font = tipFont; ctx.globalAlpha = .9;
  wrap(ctx, item.p, tipFont, W - 120).slice(0, 3).forEach((l, i) => ctx.fillText(l, 60, tipTop + i * 50));
  ctx.globalAlpha = 1;
  return item;
}
