import express from "express";
import { retrieveMemories } from "../services/retrieval.service.js";

const router = express.Router();

router.post("/retrieve", async (req, res) => {
    try {
        const { query, limit } = req.body;

        const result = await retrieveMemories({
            query,
            limit
        });

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error(error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to retrieve memories"
        });
    }
});

export default router;