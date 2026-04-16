import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";
import { buildReceiptPrompt } from "../prompts/receipt-analysis.js";

const client = new Anthropic({ apiKey: config.anthropicApiKey });

export async function analyzeReceipt(imageBuffer, mimeType) {
  const base64Image = imageBuffer.toString("base64");

  const response = await client.messages.create({
    model: config.claudeModel,
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: mimeType,
              data: base64Image,
            },
          },
          {
            type: "text",
            text: buildReceiptPrompt(),
          },
        ],
      },
    ],
  });

  const text = response.content[0].text;
  return parseClaudeResponse(text);
}

function parseClaudeResponse(text) {
  // Strip markdown code fences if present
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const jsonStr = jsonMatch ? jsonMatch[1].trim() : text.trim();

  const data = JSON.parse(jsonStr);

  // If Claude flagged it as not a receipt
  if (data.error) {
    throw new Error(data.error);
  }

  const required = ["date", "category", "description", "amount", "type"];
  for (const field of required) {
    if (data[field] === undefined) {
      throw new Error(`Missing field in analysis: ${field}`);
    }
  }

  return data;
}
