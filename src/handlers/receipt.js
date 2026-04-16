import { InlineKeyboard } from "grammy";
import { uploadReceiptPhoto } from "../services/drive.js";
import { analyzeReceipt } from "../services/claude.js";
import { appendTransaction } from "../services/sheets.js";

// Pending confirmations: messageId → { analysis, driveUrl, driveFileId }
const pending = new Map();

// Clean up stale entries every 30 minutes
setInterval(() => {
  const oneHourAgo = Date.now() - 60 * 60 * 1000;
  for (const [key, val] of pending) {
    if (val.createdAt < oneHourAgo) pending.delete(key);
  }
}, 30 * 60 * 1000);

export async function handlePhoto(ctx) {
  const statusMsg = await ctx.reply("Processing your receipt...");

  try {
    // Get highest-resolution photo
    const photo = ctx.msg.photo.at(-1);
    const file = await ctx.api.getFile(photo.file_id);

    // Download photo as buffer
    const fileUrl = `https://api.telegram.org/file/bot${ctx.api.token}/${file.file_path}`;
    const res = await fetch(fileUrl);
    if (!res.ok) throw new Error("Failed to download photo from Telegram");
    const buffer = Buffer.from(await res.arrayBuffer());

    // Determine mime type from file extension
    const ext = file.file_path.split(".").pop().toLowerCase();
    const mimeType =
      ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
    const fileName = `receipt_${new Date().toISOString().replace(/[:.]/g, "-")}.${ext}`;

    // Run Drive upload and Claude analysis in parallel
    const [driveResult, analysis] = await Promise.all([
      uploadReceiptPhoto(buffer, fileName, mimeType),
      analyzeReceipt(buffer, mimeType),
    ]);

    // Format confirmation message
    const text = formatConfirmation(analysis, driveResult.webViewLink);
    const keyboard = new InlineKeyboard()
      .text("Confirm", "confirm")
      .text("Cancel", "cancel");

    const confirmMsg = await ctx.reply(text, {
      parse_mode: "Markdown",
      reply_markup: keyboard,
    });

    // Store pending data
    pending.set(confirmMsg.message_id, {
      analysis,
      driveUrl: driveResult.webViewLink,
      driveFileId: driveResult.fileId,
      createdAt: Date.now(),
    });

    // Remove "Processing..." message
    await ctx.api.deleteMessage(ctx.chat.id, statusMsg.message_id).catch(() => {});
  } catch (err) {
    console.error("Receipt processing error:", err);
    const userMsg =
      err.message === "This does not appear to be a receipt or transaction record."
        ? err.message
        : "Failed to process the receipt. Please try sending a clearer photo.";
    await ctx.api
      .editMessageText(ctx.chat.id, statusMsg.message_id, userMsg)
      .catch(() => {});
  }
}

export async function handleCallback(ctx) {
  const action = ctx.callbackQuery.data;
  const msgId = ctx.callbackQuery.message?.message_id;
  const data = pending.get(msgId);

  if (!data) {
    await ctx.answerCallbackQuery({ text: "This action has expired." });
    return;
  }

  if (action === "confirm") {
    try {
      await appendTransaction({
        date: data.analysis.date,
        category: data.analysis.category,
        description: data.analysis.description,
        amount: data.analysis.amount,
        type: data.analysis.type,
        photoUrl: data.driveUrl,
        notes: data.analysis.notes,
      });

      pending.delete(msgId);
      await ctx.answerCallbackQuery({ text: "Recorded!" });
      await ctx.editMessageText(
        formatConfirmation(data.analysis, data.driveUrl) + "\n\n_Recorded to Google Sheets._",
        { parse_mode: "Markdown" }
      );
    } catch (err) {
      console.error("Sheets append error:", err);
      await ctx.answerCallbackQuery({
        text: "Failed to record. Please try again.",
      });
    }
  } else if (action === "cancel") {
    pending.delete(msgId);
    await ctx.answerCallbackQuery({ text: "Cancelled." });
    await ctx.editMessageText("_Cancelled — receipt not recorded._", {
      parse_mode: "Markdown",
    });
  }
}

function formatConfirmation(data, driveUrl) {
  const amount = Number(data.amount).toLocaleString("id-ID");
  const lines = [
    `*Receipt Analysis*`,
    ``,
    `Date: ${data.date}`,
    `Category: ${data.category}`,
    `Description: ${data.description}`,
    `Amount: Rp ${amount}`,
    `Type: ${data.type}`,
  ];
  if (data.notes) lines.push(`Notes: ${data.notes}`);
  lines.push(``, `[View Photo](${driveUrl})`);
  return lines.join("\n");
}
