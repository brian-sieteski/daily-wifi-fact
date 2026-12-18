# Daily WiFi Fact: setup guide

This repo does two things for free:

1. Hosts your website (GitHub Pages) with today's fact and a downloadable card.
2. Posts that same card to your personal LinkedIn profile every morning (GitHub Actions).

Allow about 30 minutes the first time.

## Step 1. Create the repository

1. On GitHub, click **New repository**. Name it, for example, `daily-wifi-fact`.
2. Choose **Public**. (Free GitHub Pages needs a public repo. Your LinkedIn token stays private either way.)
3. Click **Create repository**.

## Step 2. Upload the files

1. In the new repo, click **Add file > Upload files**.
2. Unzip the download and drag in everything **except** the `.github` folder: `index.html`, `card.js`, `facts.json`, `package.json`, `package-lock.json`, `.gitignore`, `SETUP.md` and the `scripts` folder.
3. Click **Commit changes**.
4. Add the workflow file. (Hidden folders like `.github` are awkward to drag in, so create it in the browser.) Click **Add file > Create new file**. In the name box type exactly `.github/workflows/daily-post.yml` (typing each `/` creates the folders). Paste in the contents of `daily-post.yml` from the download, then **Commit changes**.

## Step 3. Turn on the website

1. Go to **Settings > Pages**.
2. Under **Build and deployment**, set Source to **Deploy from a branch**, Branch to **main**, folder **/ (root)**, then **Save**.
3. After a minute or two the site appears at `https://YOUR-USERNAME.github.io/daily-wifi-fact/`.

If you already have a free site of your own, you can copy `index.html`, `card.js` and `facts.json` into it instead. They must sit in the same folder. Opening `index.html` by double-clicking won't work because browsers block it from loading the other two files. Use the hosted address.

## Step 4. Get LinkedIn permission to post as you

1. Go to https://developer.linkedin.com and click **Create app**.
2. LinkedIn asks you to pick a **LinkedIn Page** to associate with the app. If you don't have one, create a free page first (any name, such as your site's name). The app only needs it as a label. Your posts still go to your personal profile.
3. Open the app's **Products** tab and request **Share on LinkedIn** and **Sign In with LinkedIn using OpenID Connect**. These are normally approved straight away.
4. In the top menu choose **Docs and tools > OAuth token generator**.
5. Select your app, tick the scopes `openid`, `profile` and `w_member_social`, and click **Request access token**. Log in and click **Allow**.
6. Copy the access token. Treat it like a password. Never paste it into a file in the repo or share it in chat.

## Step 5. Give GitHub the token

1. In your repo, go to **Settings > Secrets and variables > Actions**.
2. Click **New repository secret**. Name: `LINKEDIN_ACCESS_TOKEN`. Value: the token. Save.

## Step 6. Test it

1. Go to the **Actions** tab. If asked, click to enable workflows.
2. Open **Daily LinkedIn post** and click **Run workflow**. Leave **dry run** ticked.
3. When it finishes, open the run and download the `card` file at the bottom to check your card. Nothing is posted in a dry run.
4. Run it once more with dry run **unticked**. That posts today's fact to your LinkedIn profile. Check your profile to confirm.

After that it runs by itself every day at 13:00 UTC (8am US Eastern, 9am in summer). Change the time in the `cron` line of `daily-post.yml`. The day's fact switches at midnight in the time zone set in `facts.json`.

## Keeping it running

- **The LinkedIn token expires after roughly 60 days.** Put a reminder in your calendar for about day 50. To renew, repeat Step 4 (items 4 to 6) and replace the secret in Step 5. If it expires, the run fails with a message saying so and GitHub emails you.
- **GitHub pauses scheduled runs** in public repos with no activity for 60 days. Editing `facts.json` now and then counts as activity, and you can re-enable a paused workflow in the Actions tab.
- **Run times drift.** GitHub often starts scheduled jobs a few minutes late, sometimes more at busy times.
- **LinkedIn API versions are retired about a year after release.** The script uses version `202609`. If posts start failing with a version error, set a newer `LINKEDIN_VERSION` (format YYYYMM) in `daily-post.yml`.

## Adding facts

Open `facts.json` on GitHub, click the pencil icon, and add entries to the `facts` list in the same format:

```
{ "f": "The fact, one or two sentences.", "p": "A practical tip." }
```

Keep the fact under about 140 characters so it fits the card. There are 120 facts, so each one repeats about every four months. The order is shuffled but fixed, so adding or removing facts changes which fact lands on which day, and a different pick can land on a day that already posted.

You can also edit `brand`, `hashtags`, `launch` (Day No. 1) and `timezone` in the same file.

## Troubleshooting

- **401 error:** the token expired or was copied wrongly. Redo Step 4 and Step 5.
- **403 on the profile lookup:** the token is missing the `openid` and `profile` scopes. Generate a new one with all three scopes ticked.
- **403 on posting:** the **Share on LinkedIn** product isn't approved on your app yet. Check the Products tab.
- **Fonts look plain:** run `npm ci` again. The card fonts install from npm.
