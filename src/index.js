import { config } from "./config.js";
import { bot } from "./bot.js";

console.log("Starting KH Personal Assistant...");

bot.start({
  onStart: () => console.log(`Bot is running (model: ${config.claudeModel})`),
});

// Graceful shutdown
const shutdown = () => {
  console.log("Shutting down...");
  bot.stop();
};
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
