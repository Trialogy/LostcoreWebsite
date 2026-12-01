# Lostcore

Lostcore is a sign-up and sign-in website. It uses only Node.js built-ins and does not call external services from the app.

## Start it

1. Install Node.js 20 or later if it is not already installed.
2. Open PowerShell in this folder.
3. Run `node server.mjs`.
4. Open `http://127.0.0.1:4173` in your browser.

By default, the server binds only to `127.0.0.1`, so it is available on this laptop and is not exposed to the local network. Stop it with Ctrl+C.

## Local account storage

Account records are stored in `data/users.enc`, encrypted with AES-256-GCM. Passwords are stored as scrypt hashes and are never saved as plain text. The encryption key is generated locally in `data/master.key`; keep this file private and back it up securely alongside the encrypted database. If the key is lost, the database cannot be decrypted. The `data/` directory is excluded from Git.

New members choose a unique username, a unique whole-number member ID from 1 to 999999, and a password of at least 12 characters. Usernames ignore letter case for uniqueness. Passwords are stored as scrypt hashes. Existing email-based accounts can be converted from the sign-in screen by confirming the old email/password and choosing a username and member ID.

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

The public account database lives in the connected PostgreSQL service, not on this laptop. Passwords remain scrypt hashes, and usernames/member IDs are encrypted in account profiles while unique indexes prevent duplicates. Existing email-based Neon rows are kept and gain new login fields when their owners convert their accounts. Vercel and the database provider still operate the hosting and storage infrastructure.

Accounts registered on your laptop's local `server.mjs` are separate from Vercel accounts; they are not copied automatically. The `Dockerfile` remains available for a conventional container host with persistent disk storage instead.
