# KH Personal Assistant

Telegram bot that automates financial record-keeping. Send a receipt photo, and the bot will:

1. Upload the photo to Google Drive
2. Use Claude AI to extract transaction details (date, category, amount, description)
3. Record the data in your Google Sheet

## Prerequisites

- Node.js 18+
- Telegram bot token (from [@BotFather](https://t.me/BotFather))
- Anthropic API key
- Google Cloud project with Drive and Sheets APIs enabled
- Google OAuth 2.0 credentials (Client ID and Secret)

## Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project (or use an existing one)
3. Enable **Google Drive API** and **Google Sheets API**
4. Go to **APIs & Services → OAuth consent screen**
   - Configure as **External** (for personal use)
   - Add your Google account as a test user
5. Go to **Credentials → Create Credentials → OAuth client ID**
   - Application type: **Desktop app**
   - Download or copy the **Client ID** and **Client Secret**
   - Paste them into your `.env` file

Note: No need to share folders or sheets with any service account — the bot authenticates as you.

## Google Sheet Setup

Create a sheet with these headers in row 1:

| A | B | C | D | E | F | G | H |
|---|---|---|---|---|---|---|---|
| Date | Category | Description | Amount | Type | Photo URL | Recorded At | Notes |

## Installation

```bash
npm install
cp .env.example .env
# Fill in your .env values
```

## Configuration (.env)

| Variable | Description |
|---|---|
| `TELEGRAM_BOT_TOKEN` | Bot token from @BotFather |
| `ANTHROPIC_API_KEY` | Your Anthropic API key |
| `GOOGLE_OAUTH_CLIENT_ID` | OAuth Client ID from Google Cloud Console |
| `GOOGLE_OAUTH_CLIENT_SECRET` | OAuth Client Secret from Google Cloud Console |
| `GOOGLE_TOKEN_PATH` | Path to store auth token (default: `./token.json`, git-ignored) |
| `GOOGLE_DRIVE_PHOTOS_FOLDER_ID` | Google Drive folder ID for receipt photos |
| `GOOGLE_SHEET_ID` | Google Sheets spreadsheet ID |
| `GOOGLE_SHEET_NAME` | Sheet tab name (default: `Transactions`) |
| `ALLOWED_TELEGRAM_USER_ID` | Your Telegram user ID (send `/start` to [@userinfobot](https://t.me/userinfobot)) |
| `CLAUDE_MODEL` | Claude model to use (default: `claude-sonnet-4-20250514`) |

## First Run (Authorization)

```bash
npm start
```

On first run, the bot will print an authorization URL to the terminal:

1. Copy and open the URL in your browser
2. Sign in with your Google account and click **Allow**
3. Copy the authorization code shown on the page
4. Paste it into the terminal prompt
5. The bot saves your token and starts normally

Subsequent runs will use the cached token automatically (no re-authorization needed).

## Regular Usage

Send a receipt photo to your bot in Telegram, review the extracted data, and tap **Confirm** to record it.

## Bot Commands

- `/start` — Welcome message
- `/help` — Usage instructions
