import { Bot } from "grammy";
import { config } from "./config.js";
import { handlePhoto, handleCallback } from "./handlers/receipt.js";

export const bot = new Bot(config.telegramToken);

// Access control — only allow the configured user
bot.use(async (ctx, next) => {
  if (ctx.from?.id !== config.allowedUserId) {
    await ctx.reply("Sorry, this bot is for personal use only.");
    return;
  }
  await next();
});

// Commands
bot.command("start", async (ctx) => {
  await ctx.reply(
    `Welcome! I'm your personal financial assistant.\n\n` +
      `Send me a photo of a receipt, and I'll:\n` +
      `1. Store the photo in your Google Drive\n` +
      `2. Extract the transaction details\n` +
      `3. Record it in your Google Sheet\n\n` +
      `Just send a photo or screenshot to get started!`
  );
});

bot.command("help", async (ctx) => {
  await ctx.reply(
    `*How to use:*\n` +
      `• Send a receipt photo (camera or screenshot)\n` +
      `• I'll analyze it and show you the extracted data\n` +
      `• Tap "Confirm" to record it, or "Cancel" to discard\n\n` +
      `*Tips:*\n` +
      `• Make sure the receipt is clear and well-lit\n` +
      `• The total amount should be visible\n` +
      `• One receipt per photo works best`,
    { parse_mode: "Markdown" }
  );
});

// Photo handler
bot.on("message:photo", handlePhoto);

// Confirmation callback handler
bot.on("callback_query:data", handleCallback);

// Global error handler
bot.catch((err) => {
  console.error(`Bot error:`, err.error);
  err.ctx.reply("Something went wrong. Please try again.").catch(() => {});
});
