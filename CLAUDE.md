# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start        # Run the bot (production)
npm run dev      # Run with --watch for auto-restart on file changes (Node 18+)
```

There are no tests or linter configured.

## Architecture

This is a single-process Node.js (ESM) Telegram bot. The entry point is `src/index.js`, which starts the grammY bot via long polling.

**Request flow for a receipt photo:**

```
Telegram photo message
  → bot.js (user ID middleware → message:photo handler)
  → handlers/receipt.js handlePhoto()
      → fetch photo buffer from Telegram
      → Promise.all([
            drive.js uploadReceiptPhoto()    — uploads buffer to Google Drive
            claude.js analyzeReceipt()       — sends base64 image to Claude API
        ])
      → reply with extracted data + Confirm/Cancel inline keyboard
      → pending Map stores { analysis, driveUrl } keyed by message ID

Confirm/Cancel button tap
  → bot.js (callback_query:data handler)
  → handlers/receipt.js handleCallback()
      → on Confirm: sheets.js appendTransaction() → writes row to Google Sheet
      → on Cancel: discard
```

**Key architectural points:**

- `src/config.js` validates all required env vars at startup and is the single source of truth for configuration — all other modules import from it. If a required var is missing the process throws immediately.
- `src/services/google-auth.js` creates a singleton Google auth client. Both `drive.js` and `sheets.js` call `getAuthClient()`, which lazily initializes and reuses the same authenticated client.
- `src/handlers/receipt.js` owns an in-memory `Map` for pending confirmations (keyed by Telegram message ID). Entries expire after 1 hour via a `setInterval` cleanup.
- The Claude prompt in `src/prompts/receipt-analysis.js` instructs Claude to return raw JSON only. The parser in `claude.js` handles markdown code-fence wrapping (`\`\`\`json ... \`\`\``) since Claude sometimes adds it.
- Google Drive upload uses `Readable.from(buffer)` — the `googleapis` media upload requires a stream, not a raw buffer.
- The bot restricts access to a single `ALLOWED_TELEGRAM_USER_ID` enforced in a grammY middleware registered before all handlers in `bot.js`.

## Google Sheet Schema

The bot appends to columns A–H in order: `Date | Category | Description | Amount | Type | Photo URL | Recorded At | Notes`. The Sheet must have these headers in row 1 before first use. `valueInputOption: 'USER_ENTERED'` is used so Google interprets dates and numbers natively.

## Authentication (OAuth 2.0)

The bot uses OAuth 2.0 to authenticate with Google as the real user account. On first run, it checks for `token.json` (git-ignored). If missing:

1. Bot prints an authorization URL to the terminal
2. User opens it, signs in, and grants access
3. User copies the code, pastes it into terminal
4. Bot exchanges it for tokens and saves `token.json`
5. Subsequent runs use cached tokens automatically

All secrets live in `.env` (git-ignored): `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`. These are obtained from Google Cloud Console (APIs & Services → Credentials → OAuth 2.0 → Desktop app). No service account, no shared folders, no additional setup — the bot acts directly on the user's personal Google Drive and Sheets.
