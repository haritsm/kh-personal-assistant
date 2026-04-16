import { google } from "googleapis";
import { config } from "../config.js";
import fs from "fs";
import readline from "readline";

let authClient = null;

export async function getAuthClient() {
  if (!authClient) {
    const oauth2Client = new google.auth.OAuth2(
      config.googleOAuthClientId,
      config.googleOAuthClientSecret,
      "urn:ietf:wg:oauth:2.0:oob"
    );

    // Try to load existing token
    if (fs.existsSync(config.googleTokenPath)) {
      const token = JSON.parse(fs.readFileSync(config.googleTokenPath));
      oauth2Client.setCredentials(token);
      authClient = oauth2Client;
      return authClient;
    }

    // No token — need user authorization
    console.log("\n=== Google Authorization Required ===\n");

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: [
        "https://www.googleapis.com/auth/drive.file",
        "https://www.googleapis.com/auth/spreadsheets",
      ],
    });

    console.log("1. Open this link in your browser:");
    console.log(authUrl);
    console.log("\n2. Sign in and grant access");
    console.log("3. Copy the authorization code shown");
    console.log("4. Paste it below:\n");

    const code = await promptUser("Authorization code: ");

    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Cache tokens for future runs
    fs.writeFileSync(config.googleTokenPath, JSON.stringify(tokens));
    console.log(`\nToken saved to ${config.googleTokenPath}`);

    authClient = oauth2Client;
  }

  return authClient;
}

function promptUser(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}
