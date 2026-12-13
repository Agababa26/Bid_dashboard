# Account Management Dashboard

A Next.js (React) app for Vercel. Your **Google Sheet is the database**, and your three tabs hold the real data.

| Tab | Read | Written |
|---|---|---|
| **Accounts** | When the page opens, on refresh, and with Sync now | Every change, into the account's row. New accounts get a new row. |
| **Websites** | Same. It finds the header row with "Website Link" by itself. | Account ID, Website Link, Geo, IP / Root Password, Vendor, Created By and Comment go into the website's row. New websites get a new row (`#`, alias and status filled in). Deleting removes the row. |
| **Cards** (A = Account ID, B = number, C = expiry, D = CVV, E = note) | Same | ID, number, expiry, CVV and note go into the card's row. A requested card gets its row once its number is entered. |

- **Importing a file:** it is written into the same tabs.
- **Speed:**
  - All tabs are read in one trip to Google.
  - The server keeps the last read for 30 seconds, so reopening or refreshing is instant.
  - Any change made in the app clears that copy, and **Sync now** always reads fresh, so you never see old data after your own edits.
- **Your formulas are never typed over:**
  - Cells that hold a formula are skipped.
  - Columns filled by one formula (like an `ARRAYFORMULA`) are left alone.
  - New website rows copy the formulas of the row above: `#`, Account Alias, Account Status, Shutdown Action…
- **New accounts:** they go right after the last row with an Account ID, even when checkbox columns run further down.
- **`app_` tabs (created automatically):** they hold only what your tabs have no column for:
  - Assigned to, card label and freeze status
  - tasks, website requests and monthly requests
  - users and permissions
  - `app_log`: one line per change, with the time and who made it

The browser never talks to Google directly. The server reads and writes the sheet with a **service account**, so nobody needs their own Google Sheets access to use the dashboard.

---

## Setup (about 20 minutes, done once)

### 1. Google Cloud: a service account for the sheet

1. Open <https://console.cloud.google.com/> and create a project, for example *account-dashboard*.
2. Go to **APIs & Services → Library**, search for **Google Sheets API** and click **Enable**.
3. Go to **IAM & Admin → Service Accounts → Create service account**. Name it *dashboard*, then click **Done**. It needs no roles.
4. Open the service account, go to **Keys → Add key → Create new key → JSON**, and save the downloaded file.
   - `client_email` from that file goes into `GOOGLE_SERVICE_ACCOUNT_EMAIL`.
   - `private_key` from that file goes into `GOOGLE_PRIVATE_KEY`.
5. Open your Google Sheet, click **Share**, add the `client_email` address as **Editor** and untick "Notify".

### 2. Google Cloud: sign-in with Google

1. Go to **APIs & Services → OAuth consent screen**.
   - Choose **Internal** if you use Google Workspace and everyone is in your company domain.
   - Otherwise choose **External**, fill in the app name and your email, and publish the app (or add each person under *Test users*).
2. Go to **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**.
3. Under **Authorized redirect URIs**, add:
   - `https://YOUR-APP.vercel.app/api/auth/callback/google` (use your real Vercel address once you have it)
   - `http://localhost:3000/api/auth/callback/google` (only for running it on your computer)
4. Copy the **Client ID** into `GOOGLE_CLIENT_ID` and the **Client secret** into `GOOGLE_CLIENT_SECRET`.

### 3. GitHub

```bash
cd account-dashboard
git init
git add .
git commit -m "Account Management Dashboard"
git branch -M main
git remote add origin https://github.com/YOUR-USER/account-dashboard.git
git push -u origin main
```

Make the repository **private**. `.env.local` is ignored by git, so keys never go to GitHub.

### 4. Vercel

1. In Vercel, click **Add New → Project** and import the GitHub repository. Vercel detects the Next.js framework automatically.
2. Under **Environment Variables**, add every variable from `.env.example`:

| Variable | Value |
|---|---|
| `SHEET_ID` | The ID from your sheet's URL |
| `ACCOUNTS_TAB` | `Accounts` |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | `client_email` from the JSON key |
| `GOOGLE_PRIVATE_KEY` | `private_key` from the JSON key. Paste it with the `\n` sequences as they are. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | From step 2 |
| `NEXTAUTH_SECRET` | Long random text (`openssl rand -base64 32`) |
| `NEXTAUTH_URL` | `https://YOUR-APP.vercel.app` |
| `ADMIN_EMAILS` | Your own email(s). These are always admins. |
| `ALLOWED_EMAILS` | Who may sign in at all, for example `@company.com` |

3. Click **Deploy**.
4. Once you know the final address, check that it matches `NEXTAUTH_URL` and the redirect URI from step 2.

### 5. Move your data from the claude.ai dashboard

1. In the old dashboard, open **Import / Export** and click **⬇ Download full backup**. This saves a `.json` file.
2. In the new app, open **Import / Export**, click **⬆ Restore backup** and choose that file. This:
   - writes websites, IP passwords, cards, card numbers, tasks and requests into the `app_` tabs,
   - fills dashboard-only account fields (such as domain actions) that are empty in your Accounts tab,
   - adds card-request accounts that are missing from the tab.
3. From then on, use the new app only. The two dashboards don't share data.

---

## Transferred sections

At the top of the Dashboard and Account Records, five coloured cards show each group with its count and share. Click a card to filter the page; click it again (or All accounts) to show everything:

| Section | Transferred column |
|---|---|
| All accounts | anything |
| Transferred | Yes |
| Will be transferred | Preparing or Onboarding |
| Bid. Media Buying | Bid. Media Buying (a new option in the Transferred dropdown) |
| Not assigned | Nope, No or empty |

Choosing a section filters every number and chart on the page; **Clear all** goes back to all accounts.

## Dashboard scorecards

| Card | Shows |
|---|---|
| Total accounts | Every account, by status: active, setting up, suspended, requested, not created |
| Agency vs own | Two blocks, **Agency** and **Own**, each with every status. Below them, each agency partner with its own bar and statuses. |
| By vertical | All accounts per vertical |
| By POD | All accounts per POD owner |
| By licensed GEO | All accounts per licensed GEO |

Every number is clickable and filters the whole page. All cards follow the section cards and the Month picker at the top.

## License Status GEO

On Account Records this column is a country picker:
- **Typing:** enter a short code (`UK`, `FR`) or start typing a country name and pick from the list, which shows code and full name, e.g. "FR — France".
- **What's stored:** the sheet keeps the short code. The United Kingdom is stored as `UK`.
- **Several countries:** separate them with commas: `DE, PT`.
- **Checking:** anything that isn't a real country is refused. Old values that aren't valid codes (like `SWE`) are shown in amber until you fix them.
- **Full name:** hover over a value to see the country's full name.

## Account details

The **🗂** button next to each Account ID on Account Records opens a pop-up with the account's details: company name, registration and VAT number, address, director / owner, phone, email, bank, IBAN and notes.

- **Where they're kept:** the **Account Details** tab, one row per Account ID. The tab is created with starter columns the first time you save.
- **Change the columns freely in the sheet:** rename, add, remove or reorder them. The pop-up is built from row 1 of that tab, so it follows your changes after a refresh. Only the first column must stay **Account ID**.
- **Tracking:** *Updated At* / *Updated By* are filled in automatically when those columns exist. Every change is also listed in `app_log`.
- **Who can use it:** people with Edit on Account Records can change details. People with View see them read-only.
- **The 🗂 button turns blue** when an account already has details.
- **The Account ID** is shown at the top of the pop-up and written into the row automatically.
- **Company / Individual switch:** it sets the account's **Account Type** in your Accounts tab.
  - **Company** shows three sections:
    - **Company:** columns with *Company, Registration, VAT, Legal* in the name.
    - **Owner / Director:** the person behind the company (first and last name, date and place of birth, nationality, passport / ID, home address).
    - **Contact & bank.**
  - **Individual** shows **Person** (the same personal fields) and **Contact & bank**, without company fields.
  - Personal fields are columns with *First Name, Last Name, Surname, Owner, Director, Birth, Passport, ID Number, Nationality, Citizenship, Home Address* or *Gender* in the name.
- **Several emails and phone numbers:** any column with *Email* or *Phone* (or Mobile / WhatsApp) in its name accepts several entries. Each entry has an optional aim (type anything, or pick Main, Support, Verification…). Click **+ Add email** / **+ Add number** for more.
  - In the sheet they stay in one cell, one per line: `Support: help@company.com`, or just the value when there's no aim.
- **Email passwords:** each email line also has a password box. Passwords are kept in the **Email Password** column, one per line: `help@company.com: password`.
  - For an extra email column such as "Backup Email", passwords go to "Backup Email Password".
  - Everyone who can see account details can see these passwords, so keep the sheet's sharing list short.

## Users and permissions

Admins open **Users & Access** (🔑 in the menu) and add people by email. For each person they set:

| Setting | Choices |
|---|---|
| Role | **Member**, or **Admin** (everything, plus managing people) |
| Each page | **Hidden** (not in the menu, and its data is not sent), **View** (look only), **Edit** (add, change, delete) |
| Import / Export | Hidden / **Export** / **Import** (import files and restore backups) |
| Web import | May use "Import from Account Records" on Website Accounts |
| User name | The name used for **Owner**, **Tasks** and **Assigned to**, for example `Sanan`. Use the same spelling as in your Owner column. |
| Fields | Which account columns the person may change. **All** means every column. |

How it works:
- **Checked on the server:** the server checks every change and every read, not just the screen. A person can't get hidden data or make a forbidden change, even with browser tools.
- **Where permissions are saved:** in the `app_users` tab. Changes apply the next time that person opens or refreshes the page.
- **People not on the list:** they can sign in (if `ALLOWED_EMAILS` allows them) but see "Ask an admin for access".
- **Seeing other people's changes:** the page reads the sheet when it opens. Press **Sync now** or refresh to see changes others made since.

## My work

Every person has a **👤 My work** page listing everything attached to their user name:

| Item | Attached by |
|---|---|
| Tasks | **User** |
| Accounts | **Owner** or **POD owner** |
| Cards | **Assigned to** or **Requested by** |
| Websites | **Assigned to** or **Created by** |
| Website requests | **Requested by** |

- **Hidden pages:** people still see their own items there, including the card number / CVV and IP password of their own cards and websites, but nothing that belongs to others.
- **Tasks:** people can move their own tasks along (To do → In progress → Done) even if the Tasks page is view-only or hidden for them.
- **Choosing a person:** the "Assigned to", "Owner", "Requested by" and task user pickers list the user names from Users & Access.

## Good to know

- **New columns in the Accounts tab:** a few dashboard fields don't exist in your tab yet. When one is first saved, it gets its own column at the end of the tab. Examples:
  - `Source` (shows which accounts came from a card request)
  - `Website 1 Action` (domain review / killed)
  - shutdown checklist ticks
- **Months:** months are written the way your tab writes them (`November`). The dashboard shows them as `Nov 2026`.
- **Editing at the same time:** if two people change the same cell within a few seconds, the last change wins. Every change is still listed in `app_log`.
- **Card numbers, CVV and IP passwords** are visible to everyone who can sign in, as requested. They are also stored in the sheet, so **anyone you share the Google Sheet with can read them**. Keep the sheet's sharing list short.
- **Google limits:** the app groups changes into one request every third of a second, so bulk actions (imports, bulk requests) stay well inside Google's write limits.
- **Who can sign in:** change `ALLOWED_EMAILS` in Vercel, then redeploy.

## Something not loading?

Open **http://localhost:3000/check** on your computer. It tests each step: the settings file, your access, the service account key, Google, the sheet and its tabs. Each failed step says exactly how to fix it. It opens without sign-in only when running locally.

## Run it on your computer

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run dev                  # http://localhost:3000
```

## How the code is organised

| Path | What it does |
|---|---|
| `app/page.js` | Main page (server). Checks sign-in, then renders the dashboard. |
| `app/login/page.js` | "Sign in with Google" page |
| `components/Dashboard.jsx` | React component that renders the dashboard and starts it |
| `public/engine/dashboard.js` | Dashboard screens and logic: scorecards, charts, tables, cards, websites, tasks |
| `public/engine/sheet-db.js` | Browser data layer: sends reads and writes to the API and refreshes every 20 s |
| `app/api/data` | Reads the Accounts tab and all `app_` tabs |
| `app/api/batch` | Writes a group of changes, and adds lines to `app_log` |
| `app/api/values` | Reads your Websites / Cards tabs for import |
| `lib/sheets.js` | Google Sheets access with the service account |
| `lib/auth.js` | Google sign-in and the allowed-email check |
| `middleware.js` | Sends signed-out visitors to the login page |

## Postback report (`/postbacks`)
The local postback-sync tool, moved into the dashboard with the same logic.
- Open it from the sidebar (**Postback report ↗**). Access is set per person in **Users & Access → Postbacks**:
  *View* = see the report and sync, *Edit* = also add costs. **Brands & deals** can be changed by admins only.
- **↻ Sync postbacks** (also on page open) adds only the postbacks after the last `createdAT` in `Raw_Postback_data`.
- Needs `MONGODB_URI` in Vercel → Settings → Environment Variables, and MongoDB Atlas → Network Access must allow `0.0.0.0/0`.
- Code: `app/postbacks/route.js` (page), `app/api/pb/[action]/route.js` (API), `lib/pb/*` (sync, sheet data, exchange rates).
