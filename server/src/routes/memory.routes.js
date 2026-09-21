import express from "express";

import {
    createSourceMessage,
    createMemory,
    listMemories,
    getMemoryById,
    correctMemory,
    markMemoryUncertain,
    deleteMemory,
    getMemoryHistory
} from "../services/memory.service.js";

const router = express.Router();

router.post("/source-messages", async (req, res) => {
    try {
        const { conversationId, role, text } = req.body;

        if (!conversationId || !role || !text) {
            return res.status(400).json({
                success: false,
                message: "conversationId, role and text are required"
            });
        }

        const sourceMessage = await createSourceMessage({
            conversationId,
            role,
            text
        });

        return res.status(201).json({
            success: true,
            data: sourceMessage
        });
    } catch (error) {
        console.error(error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to create source message"
        });
    }
});

router.post("/memories", async (req, res) => {
    try {
        const {
            subject,
            predicate,
            value,
            normalizedText,
            topic,
            keywords,
            sourceMessageId
        } = req.body;

        if (
            !subject ||
            !predicate ||
            !value ||
            !normalizedText ||
            !topic ||
            !sourceMessageId
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "subject, predicate, value, normalizedText, topic and sourceMessageId are required"
            });
        }

        const memory = await createMemory({
            subject,
            predicate,
            value,
            normalizedText,
            topic,
            keywords,
            sourceMessageId
        });

        return res.status(201).json({
            success: true,
            data: memory
        });
    } catch (error) {
        console.error(error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to create memory"
        });
    }
});

router.get("/memories", async (req, res) => {
    try {
        const includeInactive = req.query.includeInactive === "true";

        const memories = await listMemories({
            includeInactive
        });

        return res.status(200).json({
            success: true,
            count: memories.length,
            data: memories
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve memories"
        });
    }
});

router.post("/memories/:id/correct", async (req, res) => {
    try {
        const {
            sourceMessageId,
            subject,
            predicate,
            value,
            normalizedText,
            topic,
            keywords
        } = req.body;

        if (
            !sourceMessageId ||
            !subject ||
            !predicate ||
            !value ||
            !normalizedText ||
            !topic
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "sourceMessageId, subject, predicate, value, normalizedText and topic are required"
            });
        }

        const result = await correctMemory({
            memoryId: req.params.id,
            sourceMessageId,
            subject,
            predicate,
            value,
            normalizedText,
            topic,
            keywords
        });

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error(error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to correct memory"
        });
    }
});

router.get("/memories/:id", async (req, res) => {
    try {
        const memory = await getMemoryById(req.params.id);

        return res.status(200).json({
            success: true,
            data: memory
        });
    } catch (error) {
        console.error(error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to retrieve memory"
        });
    }
});

export default router;

router.post("/memories/:id/mark-uncertain", async (req, res) => {
    try {
        const {
            sourceMessageId,
            reason,
            subject,
            predicate,
            value,
            normalizedText,
            topic,
            keywords
        } = req.body;

        if (
            !sourceMessageId ||
            !reason ||
            !subject ||
            !predicate ||
            !value ||
            !normalizedText ||
            !topic
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "sourceMessageId, reason, subject, predicate, value, normalizedText and topic are required"
            });
        }

        const result = await markMemoryUncertain({
            memoryId: req.params.id,
            sourceMessageId,
            reason,
            subject,
            predicate,
            value,
            normalizedText,
            topic,
            keywords
        });

        return res.status(201).json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error(error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message:
                error.message || "Failed to mark memory as uncertain"
        });
    }
});

router.delete("/memories/:id", async (req, res) => {
    try {
        const memory = await deleteMemory({
            memoryId: req.params.id,
            reason: req.body?.reason
        });

        return res.status(200).json({
            success: true,
            data: memory
        });
    } catch (error) {
        console.error(error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to delete memory"
        });
    }
});

router.get("/memories/:id/history", async (req, res) => {
  try {
    const history = await getMemoryHistory(req.params.id);

    return res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    console.error(error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to retrieve memory history"
    });
  }
});