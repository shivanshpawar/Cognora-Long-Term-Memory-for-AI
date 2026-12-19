import express from "express";
import cors from "cors";

import memoryRoutes from "./routes/memory.routes.js";
import retrievalRoutes from "./routes/retrieval.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Cognora Memory API is running"
    });
});

app.use("/api", memoryRoutes);
app.use("/api", retrievalRoutes);

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
});

export default app;
