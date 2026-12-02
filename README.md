# PAVANI MNP — Discover More. Choose Better.

A premium affiliate product website with a private admin dashboard.
You add and manage products from `/#/admin`. You never edit code.

> Status: all code is written. It has **not** been built or tested on a computer yet.
> The first GitHub build (Step 4) is the first real test. If it shows a red ✗, send the error text to Claude and it will be fixed.

---

## What you need (all free)
1. A **GitHub** account — https://github.com
2. A **Supabase** account — https://supabase.com
3. (Optional) An **Anthropic API key** for the AI writing assistant — https://console.anthropic.com

---

## Step 1 — Create the database (Supabase)
1. Open https://supabase.com → **New project**. Pick a name (e.g. `pavani-mnp`), set a database password (save it), choose the region closest to you → **Create**. Wait ~2 minutes.
2. Left menu → **SQL Editor** → **New query**.
3. Open the file `supabase/setup.sql` from this project, copy everything, paste it in the editor, click **Run**.
   You should see "Success. No rows returned".
4. Left menu → **Project Settings → API**. Keep this page open. You need two values:
   - **Project URL**
   - **anon public** key
   (Never use or share the `service_role` key.)

## Step 2 — Create your admin login
1. Supabase → **Authentication → Users → Add user → Create new user**. Enter your email and a strong password. Tick **Auto Confirm User**. Click create.
2. Go to **SQL Editor → New query**, paste this (use YOUR email), click **Run**:
   ```sql
   update public.profiles set role = 'admin' where email = 'YOUR-EMAIL@example.com';
   ```
3. Supabase → **Authentication → Sign In / Providers → Email** → turn **off** "Allow new users to sign up". This stops strangers creating accounts. (Even if they did, they could never become admin.)

## Step 3 — Put the project on GitHub
1. https://github.com → **New repository** → name `pavani-mnp` → **Public** (GitHub Pages is free for public repos) → **Create**.
2. On the new repo page click **uploading an existing file**. Drag in ALL files and folders from this project (including the hidden `.github` folder and `.gitignore`). Click **Commit changes**.
3. **Settings → Secrets and variables → Actions → New repository secret**. Add two secrets:
   - Name `VITE_SUPABASE_URL` → value: your Project URL
   - Name `VITE_SUPABASE_ANON_KEY` → value: your anon public key

## Step 4 — Turn on the website
1. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Repo → **Actions** tab → open the latest run (or click **Deploy PAVANI MNP to GitHub Pages → Run workflow**).
3. Wait for the green ✓ (2–3 minutes). Your site is at `https://YOUR-USERNAME.github.io/pavani-mnp/`.
4. Admin is at `https://YOUR-USERNAME.github.io/pavani-mnp/#/admin`.

## Step 5 — Add your first products
1. Open the admin address and log in.
2. **Categories** → add a few (e.g. Electronics, Fashion).
3. **Products → Add product** → fill the form, upload images, paste **your own affiliate link**, click **Save & publish**.
4. Refresh the website — the product is there. Click **Buy Now** once and see it counted on the Dashboard.

Use **Preview** before publishing, and **Save as draft** to hide a product.

## Step 6 — Final touches
- **Admin → Settings**: add your contact email, switch the newsletter on or off.
- **Sitemap / robots**: edit `public/sitemap.xml` and `public/robots.txt`, replace `YOUR-SITE` with your real address.
- **Legal pages** (Privacy, Terms) are general templates. Have them checked for your country.

---

## Optional — AI writing assistant
The buttons in the product form (write description, SEO, tags, category) work through a secure Supabase function, so your key is never in the website.
1. Install the Supabase CLI (https://supabase.com/docs/guides/cli) and log in.
2. In this project folder run:
   ```
   supabase link --project-ref YOUR-PROJECT-REF
   supabase secrets set ANTHROPIC_API_KEY=your-key-here
   supabase functions deploy ai-assist
   ```
3. Without this, the buttons just show a setup message and you type the text manually.

---

## How the security works
- The website only ever contains the public `anon` key.
- Database rules (Row Level Security) mean visitors can only **read published** products and **add a click record**. Only an admin account can create, edit or delete anything, upload images, or read analytics and subscribers.
- Admin role is stored in the database. Nobody can grant it from the website.
- Buy Now opens links with `noopener noreferrer`, and only `http(s)` links are allowed.

## Honest limits
- Analytics show **clicks on this site only**. Sales and earnings are only visible in your Amazon / Flipkart / eBay dashboards. The site never shows invented numbers.
- No ratings or reviews are shown, because none are collected.
- Prices are what you type in. They do not update automatically.
- Web addresses use `#` (like `/#/products`) so refreshing pages works on GitHub Pages. Search engines handle the home page and the sitemap, but individual product pages are less visible than on a server-rendered site.

## Running on your own computer (optional)
```
npm install
cp .env.example .env     # then fill in the two values
npm run dev
```
