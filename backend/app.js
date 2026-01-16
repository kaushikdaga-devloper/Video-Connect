// backend/app.js
const express = require("express");
require("dotenv").config();
const cors = require("cors");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const http = require("http");

const app = express();
const server = http.createServer(app);

/* ===============================
   1. GLOBAL MIDDLEWARE
================================ */
app.use(
  cors({
    origin: "http://localhost:5173", // frontend URL (Vite)
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  })
);

app.use(express.json());
app.use(cookieParser());

/* ===============================
   2. DATABASE CONNECTION
================================ */
async function connectDB() {
  try {
    await mongoose.connect(
      "mongodb+srv://kaushikdaga:kaushikdaga07@cluster0.czz4pr5.mongodb.net/videoConnect"
    );
    console.log("✅ Database connected");
  } catch (err) {
    console.error("❌ Database connection failed:", err);
    process.exit(1);
  }
}

connectDB();

/* ===============================
   3. ROUTES
================================ */
app.use(require("./routes/authRoute"));

/* ===============================
   4. HEALTH CHECK (IMPORTANT)
================================ */
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "VideoConnect Backend",
    time: new Date().toISOString(),
  });
});

/* ===============================
   5. SERVER START
================================ */
const PORT = process.env.PORT || 8000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
