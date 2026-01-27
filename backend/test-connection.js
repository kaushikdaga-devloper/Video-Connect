// backend/test-connection.js
const { RoomServiceClient } = require("livekit-server-sdk");
require("dotenv").config();

const LIVEKIT_URL = process.env.LIVEKIT_URL;
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET;

console.log("-----------------------------------------");
console.log("🧪 TESTING LIVEKIT CREDENTIALS");
console.log("URL:", LIVEKIT_URL);
console.log("Key:", LIVEKIT_API_KEY);
console.log("-----------------------------------------");

const runTest = async () => {
  try {
    const svc = new RoomServiceClient(LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
    
    // Try to list rooms (This forces a server connection check)
    const rooms = await svc.listRooms();
    
    console.log("✅ SUCCESS! Credentials are valid.");
    console.log(`   Connected to Cloud. Found ${rooms.length} active rooms.`);
  } catch (error) {
    console.error("❌ FAILED! The credentials do not match.");
    console.error("   Error Message:", error.message);
    
    if (error.message.includes("401")) {
        console.error("   👉 CAUSE: The API Key or Secret is wrong for this URL.");
    } else if (error.code === "ENOTFOUND") {
        console.error("   👉 CAUSE: The LIVEKIT_URL is incorrect.");
    }
  }
};

runTest();