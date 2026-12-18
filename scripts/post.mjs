// Renders today's card and posts it to your personal LinkedIn profile.
// Env: LINKEDIN_ACCESS_TOKEN (required unless DRY_RUN=true), LINKEDIN_PERSON_ID (optional),
//      LINKEDIN_VERSION (optional, YYYYMM), DRY_RUN=true (render only), POST_DATE=YYYY-MM-DD (optional)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { dayFromDate, launchDay, cardNumber, drawCard, linkedinPost, plainPost } from "../card.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const cfg = JSON.parse(fs.readFileSync(path.join(root, "facts.json"), "utf8"));
const token = process.env.LINKEDIN_ACCESS_TOKEN;
const version = process.env.LINKEDIN_VERSION || "202609";
const dry = process.env.DRY_RUN === "true";

// Fonts (installed from npm so the card matches the website)
const fp = (pkg, file) => path.join(root, "node_modules/@fontsource", pkg, "files", file);
GlobalFonts.registerFromPath(fp("bricolage-grotesque", "bricolage-grotesque-latin-800-normal.woff2"), "Bricolage Grotesque");
GlobalFonts.registerFromPath(fp("instrument-sans", "instrument-sans-latin-600-normal.woff2"), "Instrument Sans");

const when = process.env.POST_DATE ? new Date(process.env.POST_DATE + "T12:00:00Z") : new Date();
const day = dayFromDate(when, cfg.timezone);
if (day < launchDay(cfg)) { console.log(`Launch date is ${cfg.launch}. Nothing to post yet.`); process.exit(0); }

const canvas = createCanvas(1080, 1350);
const item = drawCard(canvas.getContext("2d"), cfg, day);
const png = canvas.toBuffer("image/png");
fs.mkdirSync(path.join(root, "out"), { recursive: true });
fs.writeFileSync(path.join(root, "out", `card-${cardNumber(cfg, day)}.png`), png);
console.log(`Card No. ${cardNumber(cfg, day)}: ${item.f}`);

if (dry) { console.log("\nDRY RUN. Post text would be:\n\n" + plainPost(cfg, item) + `\n\nImage saved to out/card-${cardNumber(cfg, day)}.png`); process.exit(0); }
if (!token) { console.error("Missing LINKEDIN_ACCESS_TOKEN. See SETUP.md, step 4."); process.exit(1); }

const base = { Authorization: `Bearer ${token}`, "LinkedIn-Version": version, "X-Restli-Protocol-Version": "2.0.0" };
async function call(url, opts, what) {
  const res = await fetch(url, opts);
  const text = await res.text();
  if (!res.ok) {
    if (res.status === 401) console.error("LinkedIn rejected the token. It has probably expired (they last about 60 days). Generate a new one and update the secret. See SETUP.md.");
    console.error(`${what} failed (${res.status}): ${text}`);
    process.exit(1);
  }
  return { res, body: text ? JSON.parse(text) : {} };
}

// 1. Who am I?
let personId = process.env.LINKEDIN_PERSON_ID;
if (!personId) {
  const { body } = await call("https://api.linkedin.com/v2/userinfo", { headers: { Authorization: base.Authorization } }, "Profile lookup");
  personId = body.sub;
}
const owner = `urn:li:person:${personId}`;

// 2. Register and upload the image
const init = await call("https://api.linkedin.com/rest/images?action=initializeUpload", {
  method: "POST", headers: { ...base, "Content-Type": "application/json" },
  body: JSON.stringify({ initializeUploadRequest: { owner } })
}, "Image registration");
const { uploadUrl, image } = init.body.value;
await call(uploadUrl, { method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: png }, "Image upload");

// 3. Publish the post
const post = await call("https://api.linkedin.com/rest/posts", {
  method: "POST", headers: { ...base, "Content-Type": "application/json" },
  body: JSON.stringify({
    author: owner,
    commentary: linkedinPost(cfg, item),
    visibility: "PUBLIC",
    distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
    content: { media: { id: image, altText: item.f } },
    lifecycleState: "PUBLISHED",
    isReshareDisabledByAuthor: false
  })
}, "Post creation");
console.log("Posted. Post id:", post.res.headers.get("x-restli-id"));
