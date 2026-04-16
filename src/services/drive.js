import { google } from "googleapis";
import { Readable } from "stream";
import { getAuthClient } from "./google-auth.js";
import { config } from "../config.js";

export async function uploadReceiptPhoto(buffer, fileName, mimeType) {
  const auth = await getAuthClient();
  const drive = google.drive({ version: "v3", auth });

  const response = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [config.drivePhotosFolderId],
    },
    media: {
      mimeType,
      body: Readable.from(buffer),
    },
    fields: "id, webViewLink",
  });

  await drive.permissions.create({
    fileId: response.data.id,
    requestBody: {
      role: "reader",
      type: "anyone",
    },
  });

  return {
    fileId: response.data.id,
    webViewLink: response.data.webViewLink,
  };
}
