# Lostcore

Lostcore is a private member sign-in website. Public sign-up is disabled; member accounts must be provisioned by an administrator. It uses only Node.js built-ins and does not call external services from the app.

## Start it

1. Install Node.js 20 or later if it is not already installed.
2. Open PowerShell in this folder.
3. Run `node server.mjs`.
4. Open `http://127.0.0.1:4173` in your browser.

By default, the server binds only to `127.0.0.1`, so it is available on this laptop and is not exposed to the local network. Stop it with Ctrl+C.

## Local account storage

Account records are stored in `data/users.enc`, encrypted with AES-256-GCM. Passwords are stored as scrypt hashes and are never saved as plain text. The encryption key is generated locally in `data/master.key`; keep this file private and back it up securely alongside the encrypted database. If the key is lost, the database cannot be decrypted. The `data/` directory is excluded from Git.

Each member signs in with their username, unique whole-number member ID from 1 to 999999, and password. Usernames ignore letter case for uniqueness. Passwords are stored as scrypt hashes. There is no public signup or account-conversion screen.

## Member app

After sign-in, members get five tabs: Home, Chat, Tools, APIs, and Settings. Tools and APIs are marked as coming soon. Chat currently provides one shared member lounge; it stores messages in Neon and refreshes the feed about every three seconds. The message field and database have no character-count limit; the API accepts a request payload up to 4 MiB. Emoji insertion is local Unicode, and message text is rendered as text rather than markup.

Members can edit a display name, short status, pronouns, 350-character bio, avatar shape, banner treatment, animated monochrome avatar effect, six avatar ornaments, four name fonts, three profile layouts, three grayscale tones, a member title, and a signature quote. Avatar and banner uploads open a crop editor with zoom and positioning controls, then export compressed WebP images. PNG, JPEG, and WebP images are validated, encrypted with a key derived from `APP_KEY`, and stored in the connected PostgreSQL database. Avatar images are served only to signed-in members. In local mode, profile information, images, and messages are saved inside the encrypted `data/users.enc` file.

Chat has three member channels: `Chat`, `Plan`, and `Photos`. The Photos channel accepts compressed image posts; image bytes are encrypted in the database and served through an authenticated endpoint. The emoji picker supports categories, scrolling, and search. Chat refreshes frequently and inserts a successful send immediately into the conversation.

Messages can be replied to, edited, deleted, copied, linked, and reacted to. Edits and deletes are checked against the signed-in member on the server; deletion leaves a content-free tombstone so active clients sync the removal. Reactions are persisted per member and included in chat refreshes.

## Owner account console

Open `/admin` to reach the owner console. The page itself is not a security boundary: the account APIs require a separate `ADMIN_KEY` stored only in the server environment. The owner key is exchanged for an HttpOnly, Secure, SameSite session cookie that expires after 12 hours. Login attempts are rate-limited. Account creation is never available through public member signup.

Create a strong owner key on your computer with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

In Vercel, add `ADMIN_KEY` under **Project Settings → Environment Variables** for Production, use a value different from `APP_KEY`, and redeploy. Keep it out of GitHub and never share it with members. For the local server, set `$env:ADMIN_KEY = 'paste-your-generated-key'` in PowerShell before running `node server.mjs`. Newly created accounts use the same username/member-number/password flow as member sign-in. The console displays the credentials once so you can copy and share them securely; only the password hash is sent to storage.

## Deploy to Vercel

Vercel serves the files in `public/` and runs the handlers in `api/` as serverless functions. The local `server.mjs` is for running on your laptop; Vercel uses the API handlers instead.

1. Add this project to the GitHub repository connected to your Vercel project, then push the changes.
2. In Vercel, install a PostgreSQL storage integration such as Neon from **Storage / Marketplace** and connect it to the project. Vercel currently provisions database integrations through its Marketplace.
3. In Vercel **Project Settings → Environment Variables**, set `APP_KEY` for Production. Generate it on your computer with:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
   ```

4. Leave the database variable prefix blank so Neon provides `DATABASE_URL`. Keep `APP_KEY` unchanged and private; it encrypts account profile data and protects the username lookup index.
5. Redeploy from Vercel. The first API request creates the required tables. Vercel serves the custom domain over HTTPS; the sign-in cookies are marked Secure.

The account database lives in the connected PostgreSQL service, not on this laptop. Passwords remain scrypt hashes, and usernames/member IDs are encrypted in account profiles while unique indexes prevent duplicates. Vercel and the database provider operate the hosting and storage infrastructure.

Accounts registered on your laptop's local `server.mjs` are separate from Vercel accounts; they are not copied automatically. The `Dockerfile` remains available for a conventional container host with persistent disk storage instead.
