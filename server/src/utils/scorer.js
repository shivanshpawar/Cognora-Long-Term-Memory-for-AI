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
    const predicateTokens = tokenize(memory.predicate.replace(/_/g, " "));

    const matchedTopic = queryTokens.includes(normalizedTopic);

    const matchedPredicate = predicateTokens.some((token) =>
        queryTokens.includes(token)
    );

    const matchedQueryTokens = new Set(matchedKeywords);

    if (matchedTopic) {
        matchedQueryTokens.add(normalizedTopic);
    }

    for (const token of predicateTokens) {
        if (queryTokens.includes(token)) {
            matchedQueryTokens.add(token);
        }
    }

    const requiredQueryMatches = Math.min(2, queryTokens.length);
    const queryCoverageMet =
        matchedQueryTokens.size >= requiredQueryMatches;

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
            matchedQueryTokens: [...matchedQueryTokens],
            requiredQueryMatches,
            queryCoverageMet,
            lifecycleAllowed: memory.lifecycle === "active"
        }
    };
};
