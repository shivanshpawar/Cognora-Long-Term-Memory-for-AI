import Memory from "../models/Memory.js";
import { scoreMemory } from "../utils/scorer.js";

const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 10;

export const retrieveMemories = async ({
    query,
    limit = DEFAULT_LIMIT
}) => {
    if (!query || !query.trim()) {
        const error = new Error("Query is required");
        error.statusCode = 400;
        throw error;
    }

    const boundedLimit = Math.min(
        Math.max(Number(limit) || DEFAULT_LIMIT, 1),
        MAX_LIMIT
    );

    const memories = await Memory.find({
        lifecycle: "active"
    }).lean();

    const scoredMemories = memories
        .map((memory) => {
            const result = scoreMemory(memory, query);

            return {
                memoryId: memory._id,
                normalizedText: memory.normalizedText,
                subject: memory.subject,
                predicate: memory.predicate,
                value: memory.value,
                score: result.score,
                evidence: result.evidence,
                updatedAt: memory.updatedAt
            };
        })
        .filter((memory) =>
            memory.score > 0 && memory.evidence.queryCoverageMet
        )
        .sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }

            const updatedAtDifference =
                new Date(b.updatedAt).getTime() -
                new Date(a.updatedAt).getTime();

            if (updatedAtDifference !== 0) {
                return updatedAtDifference;
            }

            return String(a.memoryId).localeCompare(
                String(b.memoryId)
            );
        })
        .slice(0, boundedLimit);

    return {
        query,
        limit: boundedLimit,
        results: scoredMemories
    };
};
