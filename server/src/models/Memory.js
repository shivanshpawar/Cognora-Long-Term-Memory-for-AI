import mongoose from "mongoose";

const memorySchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: true,
      trim: true
    },

    predicate: {
      type: String,
      required: true,
      trim: true
    },

    value: {
      type: String,
      required: true,
      trim: true
    },

    normalizedText: {
      type: String,
      required: true,
      trim: true
    },

    topic: {
      type: String,
      required: true,
      trim: true,
      index: true
    },

    keywords: {
      type: [String],
      default: []
    },

    lifecycle: {
      type: String,
      enum: ["active", "superseded", "uncertain", "deleted"],
      default: "active",
      index: true
    },

    sourceMessageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SourceMessage",
      required: true,
      index: true
    },

    supersedesMemoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Memory",
      default: null
    },

    supersededByMemoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Memory",
      default: null
    },

    uncertaintyReason: {
      type: String,
      default: null,
      trim: true
    },

    deletedAt: {
      type: Date,
      default: null
    },

    deletionReason: {
      type: String,
      default: null,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

const Memory = mongoose.model("Memory", memorySchema);

export default Memory;