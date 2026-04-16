import { google } from "googleapis";
import { getAuthClient } from "./google-auth.js";
import { config } from "../config.js";

export async function appendTransaction(rowData) {
  const auth = await getAuthClient();
  const sheets = google.sheets({ version: "v4", auth });

  const { date, category, description, amount, type, photoUrl, notes } =
    rowData;
  const recordedAt = new Date().toISOString().replace("T", " ").slice(0, 19);

  await sheets.spreadsheets.values.append({
    spreadsheetId: config.sheetId,
    range: `${config.sheetName}!A:H`,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [
        [date, category, description, amount, type, photoUrl, recordedAt, notes || ""],
      ],
    },
  });
}
