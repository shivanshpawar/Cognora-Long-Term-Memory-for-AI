import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

import Memory from "../src/models/Memory.js";
import SourceMessage from "../src/models/SourceMessage.js";
import { createMemory, correctMemory, markMemoryUncertain, deleteMemory } from "../src/services/memory.service.js";
import { retrieveMemories } from "../src/services/retrieval.service.js";

import {
    benchmarkMemories,
    correctionChains,
    ambiguousCases,
    retrievalQueries
} from "./fixtures.js";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
}

const createSource = async (index, text) => {
    return SourceMessage.create({
        conversationId: `benchmark-conversation-${index}`,
        role: "user",
        text
    });
};

const insertMemory = async (memory, index) => {
    const sourceMessage = await createSource(
        `base-${index}`,
        `Benchmark source: ${memory.normalizedText}`
    );

    return createMemory({
        ...memory,
        sourceMessageId: sourceMessage._id
    });
};

const createCorrectionChain = async (chain, index) => {
    const originalSource = await createSource(
        `correction-${index}-original`,
        `Original fact: ${chain.initial.normalizedText}`
    );

    const originalMemory = await createMemory({
        ...chain.initial,
        sourceMessageId: originalSource._id
    });

    const correctionSource = await createSource(
        `correction-${index}-replacement`,
        `Correction: ${chain.replacement.normalizedText}`
    );

    return correctMemory({
        memoryId: originalMemory._id,
        sourceMessageId: correctionSource._id,
        ...chain.replacement
    });
};


const runQuery = async (testCase, index) => {
    const response = await retrieveMemories({
        query: testCase.query,
        limit: 5
    });

    const repeatedResponse = await retrieveMemories({
        query: testCase.query,
        limit: 5
    });

    const values = response.results.map((result) => result.value);
    const resultIds = response.results.map((result) => String(result.memoryId));
    const repeatedResultIds = repeatedResponse.results.map((result) => String(result.memoryId));

    const normalizedValues = values.map((value) =>
        value.toLowerCase()
    );

    const missingExpected = (testCase.include || []).filter(
        (expected) =>
            !normalizedValues.includes(expected.toLowerCase())
    );

    const unexpectedResults = (testCase.exclude || []).filter(
        (excluded) =>
            normalizedValues.includes(excluded.toLowerCase())
    );

    const deterministic = resultIds.join(",") === repeatedResultIds.join(",");

    const passed =
        deterministic &&
        missingExpected.length === 0 &&
        unexpectedResults.length === 0;

    console.log(
        `${passed ? "PASS" : "FAIL"} Query ${String(index + 1).padStart(2, "0")}: "${testCase.query}"`
    );

    console.log(`  Results: ${values.join(", ") || "(none)"}`);

    if (missingExpected.length > 0) {
        console.log(
            `  Missing expected: ${missingExpected.join(", ")}`
        );
    }

    if (unexpectedResults.length > 0) {
        console.log(
            `  Unexpected excluded: ${unexpectedResults.join(", ")}`
        );
    }

    if (!deterministic) {
        console.log("  Result order changed between identical queries.");
    }

    return passed;
};

const runBenchmark = async () => {
    console.log("\nCognora Trustworthy Long-Term Memory Benchmark\n");

    if (retrievalQueries.some((testCase) =>
        !Array.isArray(testCase.include) || !Array.isArray(testCase.exclude)
    )) {
        throw new Error("Each benchmark query must define include and exclude arrays.");
    }

    await mongoose.connect(MONGODB_URI);

    await Memory.deleteMany({});
    await SourceMessage.deleteMany({});

    console.log("Loading deterministic fixture dataset...");

    for (let index = 0; index < benchmarkMemories.length; index += 1) {
        const memory = await insertMemory(benchmarkMemories[index], index);

        if (memory.value === "Libraries") {
            await deleteMemory({
                memoryId: memory._id,
                reason: "Deleted benchmark fixture"
            });
        }
    }

    console.log(
        `Loaded ${benchmarkMemories.length} baseline memories.`
    );

    for (let index = 0; index < correctionChains.length; index += 1) {
        await createCorrectionChain(
            correctionChains[index],
            index
        );
    }

    console.log(
        `Created ${correctionChains.length} explicit correction chains.`
    );

    for (let index = 0; index < ambiguousCases.length; index += 1) {
        const memory = ambiguousCases[index];

        const sourceMessage = await createSource(
            `ambiguous-${index}`,
            `Uncertain information: ${memory.normalizedText}`
        );

        const baseSource = await createSource(
            `ambiguous-base-${index}`,
            `Existing information for ${memory.predicate}`
        );

        const baseMemory = await createMemory({
            subject: memory.subject,
            predicate: memory.predicate,
            value: "Not confirmed",
            normalizedText: `User's ${memory.predicate} is not confirmed`,
            topic: memory.topic,
            keywords: memory.keywords,
            sourceMessageId: baseSource._id
        });

        const result = await markMemoryUncertain({
            memoryId: baseMemory._id,
            sourceMessageId: sourceMessage._id,
            subject: memory.subject,
            predicate: memory.predicate,
            value: memory.value,
            normalizedText: memory.normalizedText,
            topic: memory.topic,
            keywords: memory.keywords,
            reason: memory.uncertaintyReason
        });

        if (
            result.uncertainMemory.uncertaintyReason !== memory.uncertaintyReason ||
            result.uncertainMemory.value !== memory.value
        ) {
            throw new Error(`Uncertainty reason was not saved for ${memory.predicate}.`);
        }
    }

    console.log(
        `Created ${ambiguousCases.length} ambiguous cases.`
    );

    const totalMemories = await Memory.countDocuments();

    console.log(`Total memories: ${totalMemories}`);
    console.log(
        `Active memories: ${await Memory.countDocuments({
            lifecycle: "active"
        })}`
    );
    console.log(
        `Superseded memories: ${await Memory.countDocuments({
            lifecycle: "superseded"
        })}`
    );
    console.log(
        `Uncertain memories: ${await Memory.countDocuments({
            lifecycle: "uncertain"
        })}`
    );

    console.log("\nRunning retrieval queries...\n");

    let passed = 0;

    for (let index = 0; index < retrievalQueries.length; index += 1) {
        const result = await runQuery(
            retrievalQueries[index],
            index
        );

        if (result) {
            passed += 1;
        }
    }

    const total = retrievalQueries.length;
    const failed = total - passed;

    console.log("\n--------------------------------");
    console.log(`Passed: ${passed}/${total}`);
    console.log(`Failed: ${failed}/${total}`);
    console.log("--------------------------------");

    if (failed > 0) {
        console.log("Benchmark: FAIL\n");

        await mongoose.disconnect();

        process.exitCode = 1;
        return;
    }

    console.log("Benchmark: PASS\n");

    await mongoose.disconnect();
};

runBenchmark().catch(async (error) => {
    console.error("\nBenchmark execution failed:");
    console.error(error);

    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }

    process.exitCode = 1;
});
