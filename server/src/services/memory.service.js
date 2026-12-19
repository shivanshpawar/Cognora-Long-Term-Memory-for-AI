import Memory from "../models/Memory.js";
import SourceMessage from "../models/SourceMessage.js";

export const createSourceMessage = async ({
    conversationId,
    role,
    text
}) => {
    return SourceMessage.create({
        conversationId,
        role,
        text
    });
};

export const createMemory = async ({
    subject,
    predicate,
    value,
    normalizedText,
    topic,
    keywords = [],
    sourceMessageId
}) => {
    const sourceMessage = await SourceMessage.findById(sourceMessageId);

    if (!sourceMessage) {
        const error = new Error("Source message not found");
        error.statusCode = 404;
        throw error;
    }

    return Memory.create({
        subject,
        predicate,
        value,
        normalizedText,
        topic,
        keywords,
        sourceMessageId
    });
};

export const listMemories = async ({
    includeInactive = false
} = {}) => {
    const filter = includeInactive
        ? {}
        : {
            lifecycle: "active"
        };

    return Memory.find(filter)
        .sort({
            updatedAt: -1,
            _id: 1
        })
        .populate("sourceMessageId");
};

export const getMemoryById = async (memoryId) => {
    const memory = await Memory.findById(memoryId)
        .populate("sourceMessageId");

    if (!memory) {
        const error = new Error("Memory not found");
        error.statusCode = 404;
        throw error;
    }

    return memory;
};

export const correctMemory = async ({
    memoryId,
    sourceMessageId,
    subject,
    predicate,
    value,
    normalizedText,
    topic,
    keywords = []
}) => {
    const currentMemory = await Memory.findById(memoryId);

    if (!currentMemory) {
        const error = new Error("Memory not found");
        error.statusCode = 404;
        throw error;
    }

    if (currentMemory.lifecycle !== "active") {
        const error = new Error(
            "Only an active memory can be explicitly corrected"
        );
        error.statusCode = 400;
        throw error;
    }

    const sourceMessage = await SourceMessage.findById(sourceMessageId);

    if (!sourceMessage) {
        const error = new Error("Source message not found");
        error.statusCode = 404;
        throw error;
    }

    const replacementMemory = await Memory.create({
        subject,
        predicate,
        value,
        normalizedText,
        topic,
        keywords,
        sourceMessageId,
        supersedesMemoryId: currentMemory._id,
        lifecycle: "active"
    });

    currentMemory.lifecycle = "superseded";
    currentMemory.supersededByMemoryId = replacementMemory._id;

    await currentMemory.save();

    return {
        previousMemory: currentMemory,
        replacementMemory
    };
};

export const markMemoryUncertain = async ({
    memoryId,
    sourceMessageId,
    reason,
    subject,
    predicate,
    value,
    normalizedText,
    topic,
    keywords = []
}) => {
    const currentMemory = await Memory.findById(memoryId);

    if (!currentMemory) {
        const error = new Error("Memory not found");
        error.statusCode = 404;
        throw error;
    }

    if (currentMemory.lifecycle !== "active") {
        const error = new Error(
            "Only active memories can be marked uncertain"
        );
        error.statusCode = 400;
        throw error;
    }

    const sourceMessage = await SourceMessage.findById(sourceMessageId);

    if (!sourceMessage) {
        const error = new Error("Source message not found");
        error.statusCode = 404;
        throw error;
    }

    const uncertainMemory = await Memory.create({
        subject: subject || currentMemory.subject,
        predicate: predicate || currentMemory.predicate,
        value: value || currentMemory.value,
        normalizedText: normalizedText || currentMemory.normalizedText,
        topic: topic || currentMemory.topic,
        keywords: keywords.length ? keywords : currentMemory.keywords,
        lifecycle: "uncertain",
        sourceMessageId,
        uncertaintyReason: reason
    });

    return {
        currentMemory,
        uncertainMemory
    };
};

export const deleteMemory = async ({
    memoryId,
    reason = "Deleted by user"
}) => {
    const memory = await Memory.findById(memoryId);

    if (!memory) {
        const error = new Error("Memory not found");
        error.statusCode = 404;
        throw error;
    }

    if (memory.lifecycle === "deleted") {
        const error = new Error("Memory is already deleted");
        error.statusCode = 400;
        throw error;
    }

    memory.lifecycle = "deleted";
    memory.deletedAt = new Date();
    memory.deletionReason = reason;

    await memory.save();

    return memory;
};

export const getMemoryHistory = async (memoryId) => {
    const memory = await Memory.findById(memoryId);

    if (!memory) {
        const error = new Error("Memory not found");
        error.statusCode = 404;
        throw error;
    }

    const history = [];

    let rootMemory = memory;

    while (rootMemory.supersedesMemoryId) {
        const previousMemory = await Memory.findById(
            rootMemory.supersedesMemoryId
        );

        if (!previousMemory) {
            break;
        }

        rootMemory = previousMemory;
    }

    let currentMemory = rootMemory;

    while (currentMemory) {
        history.push(currentMemory);

        if (!currentMemory.supersededByMemoryId) {
            break;
        }

        currentMemory = await Memory.findById(
            currentMemory.supersededByMemoryId
        );
    }

    return history;
};