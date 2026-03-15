require("dotenv").config();

const express = require("express");
const path = require("path");
const cors = require("cors");
const mongoose = require("mongoose");

const whisperRoutes = require("./src/routes/whispers");

const app = express();
const port = Number(process.env.PORT) || 5000;
const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/whisperspace";
const corsOrigin = process.env.CORS_ORIGIN;
const mongooseCache = global.__mongooseCache || { connection: null, promise: null };

global.__mongooseCache = mongooseCache;

async function connectToDatabase() {
  if (mongooseCache.connection) {
    return mongooseCache.connection;
  }

  if (!mongooseCache.promise) {
    mongooseCache.promise = mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
  }

  mongooseCache.connection = await mongooseCache.promise;
  return mongooseCache.connection;
}

app.use(
  cors(
    corsOrigin
      ? {
          origin: corsOrigin.split(",").map((origin) => origin.trim()),
        }
      : undefined
  )
);
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "whisperspace",
    databaseConfigured: Boolean(process.env.MONGODB_URI),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/whispers", async (_req, res, next) => {
  try {
    await connectToDatabase();
    next();
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error.message);
    res.status(500).json({ error: "Database connection failed" });
  }
});

app.use("/api/whispers", whisperRoutes);

app.get("/whispers", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "whispers", "index.html"));
});

app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ error: "Route not found" });
  }

  return res.status(404).sendFile(path.join(__dirname, "public", "index.html"));
});

async function start() {
  try {
    await connectToDatabase();
    app.listen(port, () => {
      console.log(`Whisperspace listening on http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error.message);
    process.exit(1);
  }
}

module.exports = app;

if (require.main === module) {
  start();
}
