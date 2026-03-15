const mongoose = require("mongoose");

const replySchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
  },
  {
    timestamps: true,
  }
);

const whisperSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 280,
    },
  },
  {
    timestamps: true,
  }
);

whisperSchema.add({
  replies: [replySchema],
});

module.exports = mongoose.model("Whisper", whisperSchema);
