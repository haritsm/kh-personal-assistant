import "dotenv/config";

const required = [
  "TELEGRAM_BOT_TOKEN",
  "ANTHROPIC_API_KEY",
  "GOOGLE_OAUTH_CLIENT_ID",
  "GOOGLE_OAUTH_CLIENT_SECRET",
  "GOOGLE_DRIVE_PHOTOS_FOLDER_ID",
  "GOOGLE_SHEET_ID",
  "ALLOWED_TELEGRAM_USER_ID",
];

const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  throw new Error(`Missing required env vars: ${missing.join(", ")}`);
}

export const config = {
  telegramToken: process.env.TELEGRAM_BOT_TOKEN,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY,
  googleOAuthClientId: process.env.GOOGLE_OAUTH_CLIENT_ID,
  googleOAuthClientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET,
  googleTokenPath: process.env.GOOGLE_TOKEN_PATH || "./token.json",
  drivePhotosFolderId: process.env.GOOGLE_DRIVE_PHOTOS_FOLDER_ID,
  sheetId: process.env.GOOGLE_SHEET_ID,
  sheetName: process.env.GOOGLE_SHEET_NAME || "Transactions",
  allowedUserId: Number(process.env.ALLOWED_TELEGRAM_USER_ID),
  claudeModel: process.env.CLAUDE_MODEL || "claude-sonnet-4-20250514",
};
