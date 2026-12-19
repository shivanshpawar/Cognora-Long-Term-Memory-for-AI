const STOP_WORDS = new Set([
    "a",
    "an",
    "the",
    "is",
    "am",
    "are",
    "was",
    "were",
    "do",
    "does",
    "did",
    "i",
    "me",
    "my",
    "mine",
    "you",
    "your",
    "user",
    "where",
    "what",
    "when",
    "who",
    "how",
    "to",
    "in",
    "on",
    "of",
    "for",
    "and",
    "or"
]);

export const tokenize = (text = "") => {
    return [
        ...new Set(
            text
                .toLowerCase()
                .replace(/[^a-z0-9\s]/g, " ")
                .split(/\s+/)
                .filter(Boolean)
                .filter((token) => !STOP_WORDS.has(token))
        )
    ];
};
