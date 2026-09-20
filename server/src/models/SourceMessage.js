import mongoose from "mongoose";

const sourceMessageSchema = new mongoose.Schema(
    {
        conversationId: {
            type: String,
            required: true,
            index: true
        },

        role: {
            type: String,
            enum: ["user", "assistant", "system"],
            required: true
        },

        text: {
            type: String,
            required: true,
            trim: true
        }
    },
    {
        timestamps: true
    }
);

const SourceMessage = mongoose.model(
    "SourceMessage",
    sourceMessageSchema
);

export default SourceMessage;