# Lostcore

Lostcore is a local-first sign-up and sign-in website. It uses only Node.js built-ins and does not call external services.

## Start it

1. Install Node.js 20 or later if it is not already installed.
2. Open PowerShell in this folder.
3. Run `node server.mjs`.
4. Open `http://127.0.0.1:4173` in your browser.

The server binds only to `127.0.0.1`, so it is available on this laptop and is not exposed to the local network. Stop it with Ctrl+C.

## Local account storage

Account records are stored in `data/users.enc`, encrypted with AES-256-GCM. Passwords are stored as scrypt hashes and are never saved as plain text. The encryption key is generated locally in `data/master.key`; keep this file private and back it up securely alongside the encrypted database. If the key is lost, the database cannot be decrypted. The `data/` directory is excluded from Git.

Sign-up accepts an email address and a password of at least 12 characters. No email confirmation is sent because the app has no external connections. Sessions are held in memory and end when the server stops.

## Using Lostcore.app

This version is deliberately local-only. Pointing the public `Lostcore.app` domain at a website server would move account handling off this laptop. Keep this version on localhost until a hosting and data-storage design is chosen for the domain.
