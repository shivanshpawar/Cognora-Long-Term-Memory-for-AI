import { beforeAll, afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";

import app from "../src/app.js";
import {
    setupTestDatabase,
    clearTestDatabase,
    teardownTestDatabase
} from "./setup.js";

describe("Trustworthy Long-Term Memory", () => {
    beforeAll(async () => {
        await setupTestDatabase();
    });

    beforeEach(async () => {
        await clearTestDatabase();
    });

    afterAll(async () => {
        await teardownTestDatabase();
    });

    const createSourceMessage = async (text) => {
        const response = await request(app)
            .post("/api/source-messages")
            .send({
                conversationId: "test-conversation",
                role: "user",
                text
            });

        expect(response.status).toBe(201);

        return response.body.data;
    };

    const createMemory = async ({
        sourceMessageId,
        value,
        normalizedText,
        topic = "location",
        keywords = []
    }) => {
        const response = await request(app)
            .post("/api/memories")
            .send({
                subject: "user",
                predicate: "lives_in",
                value,
                normalizedText,
                topic,
                keywords,
                sourceMessageId
            });

        expect(response.status).toBe(201);

        return response.body.data;
    };

    it("stores a memory with source provenance", async () => {
        const source = await createSourceMessage(
            "I live in Pune."
        );

        const memory = await createMemory({
            sourceMessageId: source._id,
            value: "Pune",
            normalizedText: "User lives in Pune.",
            keywords: ["live", "pune", "location"]
        });

        expect(memory.sourceMessageId).toBe(source._id);
        expect(memory.lifecycle).toBe("active");

        const response = await request(app)
            .get(`/api/memories/${memory._id}`);

        expect(response.status).toBe(200);

        expect(
            response.body.data.sourceMessageId.text
        ).toBe("I live in Pune.");
    });

    it("retrieves relevant active memories", async () => {
        const source = await createSourceMessage(
            "I live in Mumbai."
        );

        await createMemory({
            sourceMessageId: source._id,
            value: "Mumbai",
            normalizedText: "User lives in Mumbai.",
            keywords: ["live", "mumbai", "location"]
        });

        const response = await request(app)
            .post("/api/retrieve")
            .send({
                query: "Where do I live?"
            });

        expect(response.status).toBe(200);

        const values = response.body.data.results.map(
            (result) => result.value
        );

        expect(values).toContain("Mumbai");
    });

    it("explicitly corrects Pune to Mumbai and preserves history", async () => {
        const puneSource = await createSourceMessage(
            "I live in Pune."
        );

        const puneMemory = await createMemory({
            sourceMessageId: puneSource._id,
            value: "Pune",
            normalizedText: "User lives in Pune.",
            keywords: ["live", "pune", "location"]
        });

        const mumbaiSource = await createSourceMessage(
            "I moved to Mumbai."
        );

        const response = await request(app)
            .post(`/api/memories/${puneMemory._id}/correct`)
            .send({
                sourceMessageId: mumbaiSource._id,
                subject: "user",
                predicate: "lives_in",
                value: "Mumbai",
                normalizedText: "User lives in Mumbai.",
                topic: "location",
                keywords: ["live", "mumbai", "location"]
            });

        expect(response.status).toBe(200);

        expect(
            response.body.data.previousMemory.lifecycle
        ).toBe("superseded");

        expect(
            response.body.data.replacementMemory.lifecycle
        ).toBe("active");

        expect(
            response.body.data.replacementMemory.supersedesMemoryId
        ).toBe(puneMemory._id);

        const historyResponse = await request(app)
            .get(`/api/memories/${puneMemory._id}/history`);

        expect(historyResponse.status).toBe(200);

        const historyValues = historyResponse.body.data.map(
            (memory) => memory.value
        );

        expect(historyValues).toEqual(["Pune", "Mumbai"]);
    });

    it("excludes superseded memories from retrieval", async () => {
        const puneSource = await createSourceMessage(
            "I live in Pune."
        );

        const puneMemory = await createMemory({
            sourceMessageId: puneSource._id,
            value: "Pune",
            normalizedText: "User lives in Pune.",
            keywords: ["live", "pune", "location"]
        });

        const mumbaiSource = await createSourceMessage(
            "I moved to Mumbai."
        );

        await request(app)
            .post(`/api/memories/${puneMemory._id}/correct`)
            .send({
                sourceMessageId: mumbaiSource._id,
                subject: "user",
                predicate: "lives_in",
                value: "Mumbai",
                normalizedText: "User lives in Mumbai.",
                topic: "location",
                keywords: ["live", "mumbai", "location"]
            });

        const response = await request(app)
            .post("/api/retrieve")
            .send({
                query: "Where do I live?"
            });

        const values = response.body.data.results.map(
            (result) => result.value
        );

        expect(values).toContain("Mumbai");
        expect(values).not.toContain("Pune");
    });

    it("preserves an uncertain contradiction without replacing the current memory", async () => {
        const mumbaiSource = await createSourceMessage(
            "I live in Mumbai."
        );

        const mumbaiMemory = await createMemory({
            sourceMessageId: mumbaiSource._id,
            value: "Mumbai",
            normalizedText: "User lives in Mumbai.",
            keywords: ["live", "mumbai", "location"]
        });

        const uncertainSource = await createSourceMessage(
            "I might be moving back to Pune."
        );

        const response = await request(app)
            .post(
                `/api/memories/${mumbaiMemory._id}/mark-uncertain`
            )
            .send({
                sourceMessageId: uncertainSource._id,
                reason:
                    "Possible future move, not a confirmed change.",
                subject: "user",
                predicate: "lives_in",
                value: "Pune",
                normalizedText: "User might move back to Pune.",
                topic: "location",
                keywords: ["move", "pune", "location"]
            });

        expect(response.status).toBe(201);

        expect(
            response.body.data.currentMemory.lifecycle
        ).toBe("active");

        expect(
            response.body.data.uncertainMemory.lifecycle
        ).toBe("uncertain");
        expect(
            response.body.data.uncertainMemory.value
        ).toBe("Pune");
        expect(
            response.body.data.uncertainMemory.uncertaintyReason
        ).toBe("Possible future move, not a confirmed change.");

        const retrievalResponse = await request(app)
            .post("/api/retrieve")
            .send({
                query: "Where do I live?"
            });

        const values =
            retrievalResponse.body.data.results.map(
                (result) => result.value
            );

        expect(values).toContain("Mumbai");
        expect(values).not.toContain("Pune");
    });

    it("deletes a memory so it no longer appears in retrieval", async () => {
        const source = await createSourceMessage(
            "My favorite color is blue."
        );

        const memory = await createMemory({
            sourceMessageId: source._id,
            value: "blue",
            normalizedText: "User's favorite color is blue.",
            topic: "preferences",
            keywords: ["favorite", "color", "blue"]
        });

        const deleteResponse = await request(app)
            .delete(`/api/memories/${memory._id}`)
            .send({
                reason: "User requested deletion"
            });

        expect(deleteResponse.status).toBe(200);
        expect(
            deleteResponse.body.data.lifecycle
        ).toBe("deleted");

        const retrievalResponse = await request(app)
            .post("/api/retrieve")
            .send({
                query: "What is my favorite color?"
            });

        const values =
            retrievalResponse.body.data.results.map(
                (result) => result.value
            );

        expect(values).not.toContain("blue");
    });

    it("bounds retrieval results", async () => {
        const source = await createSourceMessage(
            "I have several preferences."
        );

        for (let i = 0; i < 8; i += 1) {
            await createMemory({
                sourceMessageId: source._id,
                value: `value-${i}`,
                normalizedText: `User preference ${i}.`,
                topic: "preferences",
                keywords: [
                    "preference",
                    "user",
                    `value-${i}`
                ]
            });
        }

        const response = await request(app)
            .post("/api/retrieve")
            .send({
                query: "user preference",
                limit: 3
            });

        expect(response.status).toBe(200);
        expect(response.body.data.results.length).toBeLessThanOrEqual(3);
    });

    it("produces deterministic retrieval ordering", async () => {
        const source = await createSourceMessage(
            "I like blue and green."
        );

        await createMemory({
            sourceMessageId: source._id,
            value: "blue",
            normalizedText: "User likes blue.",
            topic: "preferences",
            keywords: ["like", "blue", "preferences"]
        });

        await createMemory({
            sourceMessageId: source._id,
            value: "green",
            normalizedText: "User likes green.",
            topic: "preferences",
            keywords: ["like", "green", "preferences"]
        });

        const query = {
            query: "user preferences",
            limit: 5
        };

        const firstResponse = await request(app)
            .post("/api/retrieve")
            .send(query);

        const secondResponse = await request(app)
            .post("/api/retrieve")
            .send(query);

        const firstIds =
            firstResponse.body.data.results.map(
                (result) => String(result.memoryId)
            );

        const secondIds =
            secondResponse.body.data.results.map(
                (result) => String(result.memoryId)
            );

        expect(firstIds).toEqual(secondIds);
    });
});
