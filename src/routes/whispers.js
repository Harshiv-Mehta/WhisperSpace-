const express = require("express");

const Whisper = require("../models/Whisper");

const router = express.Router();

function cleanText(input, maxLength) {
  if (typeof input !== "string") {
    return "";
  }

  return input.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function parsePositiveInt(value, fallback, max) {
  const parsed = Number.parseInt(value, 10);

  if (Number.isNaN(parsed) || parsed < 1) {
    return fallback;
  }

  return Math.min(parsed, max);
}

router.get("/", async (req, res) => {
  try {
    const page = parsePositiveInt(req.query.page, 1, 1000);
    const limit = parsePositiveInt(req.query.limit, 12, 50);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Whisper.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Whisper.countDocuments(),
    ]);

    res.json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to load whispers" });
  }
});

router.post("/", async (req, res) => {
  try {
    const text = cleanText(req.body.text, 280);

    if (!text) {
      return res.status(400).json({ error: "Whisper text is required" });
    }

    const whisper = await Whisper.create({ text });
    return res.status(201).json(whisper);
  } catch (error) {
    return res.status(500).json({ error: "Failed to save whisper" });
  }
});

router.post("/:id/replies", async (req, res) => {
  try {
    const text = cleanText(req.body.text, 200);

    if (!text) {
      return res.status(400).json({ error: "Reply text is required" });
    }

    const whisper = await Whisper.findById(req.params.id);

    if (!whisper) {
      return res.status(404).json({ error: "Whisper not found" });
    }

    whisper.replies.push({ text });
    await whisper.save();

    return res.status(201).json(whisper);
  } catch (error) {
    return res.status(500).json({ error: "Failed to save reply" });
  }
});

module.exports = router;
