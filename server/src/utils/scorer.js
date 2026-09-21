import { tokenize } from "./tokenizer.js";

const KEYWORD_WEIGHT = 2;
const TOPIC_WEIGHT = 3;
const PREDICATE_WEIGHT = 2;

export const scoreMemory = (memory, query) => {
    const queryTokens = tokenize(query);

    const memoryKeywords = new Set(
        memory.keywords.map((keyword) => keyword.toLowerCase())
    );

    const matchedKeywords = queryTokens.filter((token) =>
        memoryKeywords.has(token)
    );

    const normalizedTopic = memory.topic.toLowerCase();
    const normalizedPredicate = memory.predicate.toLowerCase();

    const matchedTopic = queryTokens.includes(normalizedTopic);

    const matchedPredicate = queryTokens.includes(normalizedPredicate);

    const score =
        matchedKeywords.length * KEYWORD_WEIGHT +
        (matchedTopic ? TOPIC_WEIGHT : 0) +
        (matchedPredicate ? PREDICATE_WEIGHT : 0);

    return {
        score,
        evidence: {
            matchedKeywords,
            matchedTopic,
            matchedPredicate,
            lifecycleAllowed: memory.lifecycle === "active"
        }
    };
};