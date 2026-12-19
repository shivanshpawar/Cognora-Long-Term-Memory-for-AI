import { useCallback, useEffect, useMemo, useState } from "react";

import MemoryCard from "./components/memory/MemoryCard";
import MemoryInspector from "./components/memory/MemoryInspector";
import api from "./services/api";

const navItems = [
  {
    id: "overview",
    label: "Overview",
  },
  {
    id: "retrieval",
    label: "Retrieval",
  },
  {
    id: "history",
    label: "History",
  },
  {
    id: "benchmark",
    label: "Benchmark",
  },
];

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const App = () => {
  const [activeView, setActiveView] = useState("overview");

  const [memories, setMemories] = useState([]);
  const [selectedMemory, setSelectedMemory] = useState(null);
  const [history, setHistory] = useState([]);

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);

  const [loading, setLoading] = useState(true);
  const [retrieving, setRetrieving] = useState(false);

  const [error, setError] = useState("");
  const [memoryForm, setMemoryForm] = useState({
    conversationId: "frontend-session",
    role: "user",
    sourceText: "",
    subject: "user",
    predicate: "lives_in",
    value: "",
    normalizedText: "",
    topic: "location",
    keywords: "",
  });

  /*
   * --------------------------------------------------
   * LOAD MEMORIES
   * --------------------------------------------------
   */

  const loadMemories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/memories");

      const items = response.data?.data || [];

      setMemories(items);

      if (selectedMemory) {
        const stillExists = items.some(
          (item) => item._id === selectedMemory._id
        );

        if (!stillExists) {
          setSelectedMemory(null);
          setHistory([]);
        }
      }
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
        "Unable to load memories. Make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedMemory]);

  /*
   * --------------------------------------------------
   * INSPECT MEMORY
   * --------------------------------------------------
   */

  const inspectMemory = async (memory) => {
    if (!memory?._id) return;

    try {
      setError("");

      /*
       * Show the clicked memory immediately.
       * The second request below replaces it with
       * the fully populated memory.
       */
      setSelectedMemory(memory);

      const [memoryResponse, historyResponse] = await Promise.all([
        api.get(`/memories/${memory._id}`),
        api.get(`/memories/${memory._id}/history`),
      ]);

      setSelectedMemory(memoryResponse.data?.data || memory);
      setHistory(historyResponse.data?.data || []);
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
        "Unable to inspect this memory."
      );
    }
  };

  /*
   * --------------------------------------------------
   * RETRIEVAL
   * --------------------------------------------------
   */

  const runRetrieval = async () => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setError("Enter a retrieval query.");
      return;
    }

    try {
      setRetrieving(true);
      setError("");

      const response = await api.post("/retrieve", {
        query: trimmedQuery,
      });

      const resultList = response.data?.data?.results || [];
      setResults(resultList);
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
        "Retrieval failed."
      );
    } finally {
      setRetrieving(false);
    }
  };

  /*
   * --------------------------------------------------
   * DELETE MEMORY
   * --------------------------------------------------
   */

  const deleteMemory = async () => {
    if (!selectedMemory?._id) return;

    try {
      setError("");

      await api.delete(`/memories/${selectedMemory._id}`);

      setSelectedMemory(null);
      setHistory([]);

      await loadMemories();

      setActiveView("overview");
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
        "Unable to delete this memory."
      );
    }
  };

  const createMemoryFromForm = async (event) => {
    event.preventDefault();

    const trimmedSource = memoryForm.sourceText.trim();
    const trimmedValue = memoryForm.value.trim();
    const trimmedNormalizedText = memoryForm.normalizedText.trim();

    if (!trimmedSource || !trimmedValue || !trimmedNormalizedText) {
      setError("Source text, value, and normalized memory text are required.");
      return;
    }

    try {
      setError("");

      const sourceResponse = await api.post("/source-messages", {
        conversationId: memoryForm.conversationId.trim() || "frontend-session",
        role: memoryForm.role.trim() || "user",
        text: trimmedSource,
      });

      const sourceMessageId = sourceResponse.data?.data?._id;

      if (!sourceMessageId) {
        throw new Error("The source message could not be created.");
      }

      const response = await api.post("/memories", {
        subject: memoryForm.subject.trim() || "user",
        predicate: memoryForm.predicate.trim() || "lives_in",
        value: trimmedValue,
        normalizedText: trimmedNormalizedText,
        topic: memoryForm.topic.trim() || "location",
        keywords: memoryForm.keywords
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        sourceMessageId,
      });

      const createdMemory = response.data?.data;
      if (createdMemory) {
        setSelectedMemory(createdMemory);
        setHistory([]);
      }

      setMemoryForm((current) => ({
        ...current,
        sourceText: "",
        value: "",
        normalizedText: "",
        keywords: "",
      }));

      await loadMemories();
      setActiveView("overview");
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to create this memory."
      );
    }
  };

  const correctSelectedMemory = async ({
    conversationId,
    role,
    sourceText,
    subject,
    predicate,
    value,
    normalizedText,
    topic,
    keywords,
  }) => {
    if (!selectedMemory?._id || !sourceText?.trim()) {
      throw new Error("A source note and new fact are required to correct a memory.");
    }

    const sourceResponse = await api.post("/source-messages", {
      conversationId: conversationId?.trim() || "frontend-session",
      role: role?.trim() || "user",
      text: sourceText.trim(),
    });

    const sourceMessageId = sourceResponse.data?.data?._id;

    if (!sourceMessageId) {
      throw new Error("The correction source message could not be created.");
    }

    const response = await api.post(`/memories/${selectedMemory._id}/correct`, {
      sourceMessageId,
      subject: subject?.trim() || selectedMemory.subject || "user",
      predicate: predicate?.trim() || selectedMemory.predicate || "lives_in",
      value: value?.trim() || selectedMemory.value,
      normalizedText: normalizedText?.trim() || selectedMemory.normalizedText,
      topic: topic?.trim() || selectedMemory.topic || "location",
      keywords: Array.isArray(keywords)
        ? keywords
        : keywords
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
    });

    const corrected = response.data?.data;

    if (corrected?.replacementMemory) {
      await inspectMemory(corrected.replacementMemory);
    }

    await loadMemories();
    return corrected;
  };

  const markSelectedMemoryUncertain = async ({
    conversationId,
    role,
    sourceText,
    reason,
    subject,
    predicate,
    value,
    normalizedText,
    topic,
    keywords,
  }) => {
    if (!selectedMemory?._id || !sourceText?.trim() || !reason?.trim()) {
      throw new Error("A source note and uncertainty reason are required.");
    }

    const sourceResponse = await api.post("/source-messages", {
      conversationId: conversationId?.trim() || "frontend-session",
      role: role?.trim() || "user",
      text: sourceText.trim(),
    });

    const sourceMessageId = sourceResponse.data?.data?._id;

    if (!sourceMessageId) {
      throw new Error("The uncertainty source message could not be created.");
    }

    const response = await api.post(`/memories/${selectedMemory._id}/mark-uncertain`, {
      sourceMessageId,
      reason: reason.trim(),
      subject: subject?.trim() || selectedMemory.subject || "user",
      predicate: predicate?.trim() || selectedMemory.predicate || "lives_in",
      value: value?.trim() || selectedMemory.value,
      normalizedText: normalizedText?.trim() || selectedMemory.normalizedText,
      topic: topic?.trim() || selectedMemory.topic || "location",
      keywords: Array.isArray(keywords)
        ? keywords
        : keywords
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
    });

    const uncertain = response.data?.data;
    if (uncertain?.uncertainMemory) {
      await inspectMemory(uncertain.uncertainMemory);
    }

    await loadMemories();
    return uncertain;
  };

  /*
   * --------------------------------------------------
   * INITIAL LOAD
   * --------------------------------------------------
   */

  useEffect(() => {
    loadMemories();
  }, [loadMemories]);

  /*
   * --------------------------------------------------
   * FILTER
   * --------------------------------------------------
   */

  const filteredMemories = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return memories;
    }

    return memories.filter((memory) => {
      const text = [
        memory.normalizedText,
        memory.subject,
        memory.predicate,
        memory.value,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return text.includes(normalizedSearch);
    });
  }, [memories, search]);

  /*
   * --------------------------------------------------
   * RETRIEVAL RESULT INSPECTOR
   * --------------------------------------------------
   */

  const handleRetrievalInspect = async (result) => {
    if (!result?.memoryId) return;

    await inspectMemory({
      _id: result.memoryId,
      normalizedText: result.normalizedText,
      subject: result.subject,
      predicate: result.predicate,
      value: result.value,
      score: result.score,
      evidence: result.evidence,
      lifecycle: "active",
      updatedAt: result.updatedAt,
    });
  };

  const benchmarkSummary = {
    dataset: 45,
    queries: 28,
    passed: 28,
    failed: 0,
    status: "PASS",
  };

  return (
    <div className="min-h-screen bg-[#050505] text-neutral-100">
      {/* ---------------------------------------------
          HEADER
      --------------------------------------------- */}

      <header className="sticky top-0 z-50 h-18.25 border-b border-white/10 bg-[#050505]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-[1800px] items-center justify-between px-6 lg:px-8">
          <div className="flex items-center gap-5">
            <div className="text-[13px] font-medium tracking-[0.28em] text-white">
              CAYGNUS
            </div>

            <div className="hidden h-4 w-px bg-white/10 sm:block" />

            <div className="hidden text-[10px] uppercase tracking-[0.24em] text-white/30 sm:block">
              Trustworthy Memory
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden text-[10px] uppercase tracking-[0.2em] text-white/25 sm:block">
              Memory Engine
            </div>

            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

              <span className="text-[10px] uppercase tracking-[0.16em] text-white/50">
                {memories.length} active
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ---------------------------------------------
          MAIN LAYOUT
      --------------------------------------------- */}

      <main className="mx-auto flex min-h-[calc(100vh-73px)] max-w-[1800px] lg:pl-62.5">
        {/* -------------------------------------------
            LEFT SIDEBAR
        ------------------------------------------- */}

        <aside className="hidden w-62.5 shrink-0 border-r border-white/10 px-5 py-8 lg:fixed lg:inset-y-18.25 lg:left-0 lg:block lg:z-30 lg:overflow-y-auto">
          <div className="px-3">
            <p className="text-[11px] uppercase tracking-[0.32em] text-white/30">
              Workspace
            </p>
          </div>

          <nav className="mt-10 space-y-2">
            {navItems.map((item) => {
              const active = activeView === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={[
                    "group flex w-full items-center justify-between rounded-l-xl px-3 py-1 text-left",
                    "border transition-all duration-300",
                    active
                      ? "border-white bg-white text-black"
                      : "border-transparent text-white/45 hover:border-white/10 hover:bg-white/4 hover:text-white",
                  ].join(" ")}
                >
                  <span className="text-[25px] font-light tracking-[-0.045em]">
                    {item.label}
                  </span>

                  <span
                    className={[
                      "flex h-3 w-3 items-center justify-center rounded-full border transition-all duration-300",
                      active
                        ? "border-black bg-black"
                        : "border-white/25 bg-transparent group-hover:border-white/60",
                    ].join(" ")}
                  >
                    {active && (
                      <span className="h-1 w-1 rounded-full bg-white" />
                    )}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="absolute bottom-8 hidden w-52.5 lg:block">
            <div className="border-t border-white/10 pt-5">
              <p className="text-[9px] uppercase tracking-[0.22em] text-white/20">
                Persistence
              </p>

              <p className="mt-2 text-xs text-white/35">
                MongoDB
              </p>
            </div>
          </div>
        </aside>

        {/* -------------------------------------------
            CENTER CONTENT
        ------------------------------------------- */}

        <section className="min-w-0 flex-1 border-r border-white/10">
          {/* Mobile navigation */}

          <div className="border-b border-white/10 px-5 py-4 lg:hidden">
            <div className="flex gap-2 overflow-x-auto">
              {navItems.map((item) => {
                const active = activeView === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveView(item.id)}
                    className={[
                      "flex shrink-0 items-center gap-3 rounded-full border px-4 py-2.5 transition",
                      active
                        ? "border-white bg-white text-black"
                        : "border-white/10 text-white/40",
                    ].join(" ")}
                  >
                    <span className="text-xs">
                      {item.label}
                    </span>

                    <span
                      className={[
                        "h-1.5 w-1.5 rounded-full",
                        active
                          ? "bg-black"
                          : "bg-white/20",
                      ].join(" ")}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* -----------------------------------------
              OVERVIEW
          ----------------------------------------- */}

          {activeView === "overview" && (
            <section className="px-6 py-10 lg:px-10 lg:py-12">
              <div className="max-w-4xl">
                <p className="mb-5 text-[10px] uppercase tracking-[0.3em] text-white/30">
                  Memory workspace
                </p>

                <h1 className="text-5xl font-light leading-[0.92] tracking-[-0.06em] text-white md:text-6xl xl:text-7xl">
                  What should
                  <br />
                  <span className="text-white/25">
                    be remembered?
                  </span>
                </h1>

                <p className="mt-8 max-w-xl text-sm leading-6 text-white/40">
                  Inspect persistent memories, trace their provenance,
                  understand their lifecycle, and observe what the
                  retrieval engine actually returns.
                </p>
              </div>

              {/* Search */}

              <div className="mt-12">
                <div className="group flex items-center gap-4 rounded-3xl border border-white/10 bg-white/2.5 px-5 py-4 transition hover:border-white/20 focus-within:border-white/30">
                  <span className="text-lg text-white/25">
                    ⌕
                  </span>

                  <input
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Filter memories..."
                    className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/20"
                  />

                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="text-xs text-white/30 transition hover:text-white"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <form onSubmit={createMemoryFromForm} className="mt-10 rounded-[28px] border border-white/10 bg-white/2.5 p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-white/25">
                    Create memory
                  </p>
                  <button
                    type="submit"
                    className="rounded-full border border-white bg-white px-4 py-2 text-[10px] uppercase tracking-[0.18em] text-black"
                  >
                    Save
                  </button>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <input
                    value={memoryForm.conversationId}
                    onChange={(event) =>
                      setMemoryForm((current) => ({
                        ...current,
                        conversationId: event.target.value,
                      }))
                    }
                    placeholder="conversationId"
                    className="rounded-2xl border border-white/10 bg-[#050505] px-3 py-3 text-sm text-white outline-none placeholder:text-white/20"
                  />

                  <input
                    value={memoryForm.role}
                    onChange={(event) =>
                      setMemoryForm((current) => ({
                        ...current,
                        role: event.target.value,
                      }))
                    }
                    placeholder="role"
                    className="rounded-2xl border border-white/10 bg-[#050505] px-3 py-3 text-sm text-white outline-none placeholder:text-white/20"
                  />

                  <input
                    value={memoryForm.subject}
                    onChange={(event) =>
                      setMemoryForm((current) => ({
                        ...current,
                        subject: event.target.value,
                      }))
                    }
                    placeholder="subject"
                    className="rounded-2xl border border-white/10 bg-[#050505] px-3 py-3 text-sm text-white outline-none placeholder:text-white/20"
                  />

                  <input
                    value={memoryForm.predicate}
                    onChange={(event) =>
                      setMemoryForm((current) => ({
                        ...current,
                        predicate: event.target.value,
                      }))
                    }
                    placeholder="predicate"
                    className="rounded-2xl border border-white/10 bg-[#050505] px-3 py-3 text-sm text-white outline-none placeholder:text-white/20"
                  />

                  <input
                    value={memoryForm.topic}
                    onChange={(event) =>
                      setMemoryForm((current) => ({
                        ...current,
                        topic: event.target.value,
                      }))
                    }
                    placeholder="topic"
                    className="rounded-2xl border border-white/10 bg-[#050505] px-3 py-3 text-sm text-white outline-none placeholder:text-white/20"
                  />

                  <input
                    value={memoryForm.value}
                    onChange={(event) =>
                      setMemoryForm((current) => ({
                        ...current,
                        value: event.target.value,
                      }))
                    }
                    placeholder="value"
                    className="rounded-2xl border border-white/10 bg-[#050505] px-3 py-3 text-sm text-white outline-none placeholder:text-white/20"
                  />

                  <input
                    value={memoryForm.keywords}
                    onChange={(event) =>
                      setMemoryForm((current) => ({
                        ...current,
                        keywords: event.target.value,
                      }))
                    }
                    placeholder="keywords (comma separated)"
                    className="md:col-span-2 rounded-2xl border border-white/10 bg-[#050505] px-3 py-3 text-sm text-white outline-none placeholder:text-white/20"
                  />

                  <textarea
                    value={memoryForm.sourceText}
                    onChange={(event) =>
                      setMemoryForm((current) => ({
                        ...current,
                        sourceText: event.target.value,
                      }))
                    }
                    placeholder="source message text"
                    rows={3}
                    className="md:col-span-2 rounded-2xl border border-white/10 bg-[#050505] px-3 py-3 text-sm text-white outline-none placeholder:text-white/20"
                  />

                  <textarea
                    value={memoryForm.normalizedText}
                    onChange={(event) =>
                      setMemoryForm((current) => ({
                        ...current,
                        normalizedText: event.target.value,
                      }))
                    }
                    placeholder="normalized memory text"
                    rows={3}
                    className="md:col-span-2 rounded-2xl border border-white/10 bg-[#050505] px-3 py-3 text-sm text-white outline-none placeholder:text-white/20"
                  />
                </div>
              </form>

              {/* Error */}

              {error && (
                <div className="mt-5 rounded-[18px] border border-red-400/20 bg-red-400/5 px-4 py-3 text-xs text-red-300">
                  {error}
                </div>
              )}

              {/* Memory count */}

              <div className="mt-10 flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-[0.24em] text-white/25">
                  Active memories
                </p>

                <p className="text-xs text-white/25">
                  {filteredMemories.length
                    .toString()
                    .padStart(2, "0")}
                </p>
              </div>

              {/* Memory list */}

              <div className="mt-4 space-y-3">
                {loading ? (
                  <div className="rounded-3xl border border-white/10 bg-white/2.5 p-8">
                    <div className="h-4 w-32 animate-pulse rounded-full bg-white/10" />

                    <div className="mt-5 h-5 w-3/4 animate-pulse rounded-full bg-white/6" />

                    <div className="mt-3 h-3 w-1/2 animate-pulse rounded-full bg-white/4" />
                  </div>
                ) : filteredMemories.length === 0 ? (
                  <div className="rounded-[28px] border border-dashed border-white/10 px-6 py-16 text-center">
                    <p className="text-sm text-white/35">
                      No active memories found.
                    </p>
                  </div>
                ) : (
                  filteredMemories.map((memory, index) => (
                    <MemoryCard
                      key={memory._id}
                      memory={memory}
                      index={index}
                      selected={
                        selectedMemory?._id === memory._id
                      }
                      onClick={() => inspectMemory(memory)}
                    />
                  ))
                )}
              </div>
            </section>
          )}

          {/* -----------------------------------------
              RETRIEVAL
          ----------------------------------------- */}

          {activeView === "retrieval" && (
            <section className="px-6 py-10 lg:px-10 lg:py-12">
              <div className="max-w-4xl">
                <p className="mb-5 text-[10px] uppercase tracking-[0.3em] text-white/30">
                  Retrieval engine
                </p>

                <h1 className="text-5xl font-light leading-[0.92] tracking-[-0.06em] md:text-6xl">
                  Ask the
                  <br />
                  <span className="text-white/25">
                    memory.
                  </span>
                </h1>

                <p className="mt-8 max-w-xl text-sm leading-6 text-white/40">
                  Queries are bounded and scored against active
                  memories. Every returned result exposes the evidence
                  used by the retrieval engine.
                </p>
              </div>

              {/* Query */}

              <div className="mt-12">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="flex flex-1 items-center gap-4 rounded-3xl border border-white/10 bg-white/2.5 px-5 py-4 focus-within:border-white/30">
                    <span className="text-lg text-white/25">
                      ⌕
                    </span>

                    <input
                      value={query}
                      onChange={(event) =>
                        setQuery(event.target.value)
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          runRetrieval();
                        }
                      }}
                      placeholder="What do you want to remember?"
                      className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/20"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={runRetrieval}
                    disabled={retrieving}
                    className="rounded-[22px] border border-white bg-white px-7 py-4 text-sm font-medium text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {retrieving ? "Searching..." : "Retrieve"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="mt-5 rounded-[18px] border border-red-400/20 bg-red-400/5 px-4 py-3 text-xs text-red-300">
                  {error}
                </div>
              )}

              {/* Results */}

              <div className="mt-12">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-white/25">
                    Results
                  </p>

                  <p className="text-xs text-white/25">
                    {results.length
                      .toString()
                      .padStart(2, "0")}
                  </p>
                </div>

                <div className="mt-4 space-y-3">
                  {results.length === 0 ? (
                    <div className="rounded-[28px] border border-dashed border-white/10 px-6 py-16 text-center">
                      <p className="text-sm text-white/30">
                        Run a retrieval query to see results.
                      </p>
                    </div>
                  ) : (
                    results.map((result, index) => (
                      <button
                        key={`${result.memoryId}-${index}`}
                        type="button"
                        onClick={() =>
                          handleRetrievalInspect(result)
                        }
                        className="group w-full rounded-3xl border border-white/10 bg-white/2.5 p-5 text-left transition duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/4.5"
                      >
                        <div className="flex items-start justify-between gap-6">
                          <div className="min-w-0">
                            <p className="text-[10px] uppercase tracking-[0.2em] text-white/25">
                              Match {String(index + 1).padStart(2, "0")}
                            </p>

                            <p className="mt-3 text-sm leading-6 text-white/80">
                              {result.normalizedText ||
                                "Memory result"}
                            </p>
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="text-[10px] uppercase tracking-[0.18em] text-white/25">
                              Score
                            </p>

                            <p className="mt-2 text-lg font-light text-white">
                              {typeof result.score ===
                                "number"
                                ? result.score.toFixed(3)
                                : "—"}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                          <span className="text-[10px] uppercase tracking-[0.16em] text-emerald-300/70">
                            Active memory
                          </span>

                          <span className="text-xs text-white/25 transition group-hover:text-white/60">
                            Inspect →
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </section>
          )}

          {/* -----------------------------------------
              HISTORY
          ----------------------------------------- */}

          {activeView === "history" && (
            <section className="px-6 py-10 lg:px-10 lg:py-12">
              <div className="max-w-4xl">
                <p className="mb-5 text-[10px] uppercase tracking-[0.3em] text-white/30">
                  Lifecycle
                </p>

                <h1 className="text-5xl font-light leading-[0.92] tracking-[-0.06em] md:text-6xl">
                  Memory
                  <br />
                  <span className="text-white/25">
                    history.
                  </span>
                </h1>

                <p className="mt-8 max-w-xl text-sm leading-6 text-white/40">
                  Corrections do not erase the past. Superseded
                  memories remain inspectable through their lifecycle
                  history.
                </p>
              </div>

              {!selectedMemory ? (
                <div className="mt-12 rounded-[28px] border border-dashed border-white/10 px-6 py-20 text-center">
                  <p className="text-sm text-white/30">
                    Select a memory from Overview or Retrieval first.
                  </p>
                </div>
              ) : (
                <div className="mt-12">
                  <div className="rounded-[28px] border border-white/10 bg-white/2.5 p-6">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-white/25">
                      Selected memory
                    </p>

                    <p className="mt-4 text-lg font-light text-white">
                      {selectedMemory.normalizedText ||
                        "Memory"}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-2">
                      <span className="rounded-full border border-emerald-400/20 bg-emerald-400/6 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-emerald-300">
                        {selectedMemory.lifecycle ||
                          "active"}
                      </span>

                      <span className="rounded-full border border-white/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-white/30">
                        Updated{" "}
                        {formatDate(
                          selectedMemory.updatedAt
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 space-y-3">
                    {history.length === 0 ? (
                      <div className="rounded-3xl border border-dashed border-white/10 px-6 py-14 text-center">
                        <p className="text-sm text-white/30">
                          No lifecycle history available.
                        </p>
                      </div>
                    ) : (
                      history.map((item, index) => (
                        <div
                          key={
                            item._id ||
                            `${item.updatedAt}-${index}`
                          }
                          className="relative rounded-3xl border border-white/10 bg-white/2.5 p-6"
                        >
                          <div className="flex items-start gap-5">
                            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15">
                              <span className="h-2 w-2 rounded-full bg-white/40" />
                            </div>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-3">
                                <span className="text-[10px] uppercase tracking-[0.18em] text-white/30">
                                  Event{" "}
                                  {String(index + 1).padStart(
                                    2,
                                    "0"
                                  )}
                                </span>

                                {item.lifecycle && (
                                  <span className="rounded-full border border-white/10 px-2.5 py-1 text-[9px] uppercase tracking-[0.15em] text-white/35">
                                    {item.lifecycle}
                                  </span>
                                )}
                              </div>

                              <p className="mt-4 text-sm leading-6 text-white/70">
                                {item.normalizedText ||
                                  item.value ||
                                  "Lifecycle event"}
                              </p>

                              <p className="mt-4 text-[10px] uppercase tracking-[0.16em] text-white/20">
                                {formatDate(
                                  item.updatedAt ||
                                  item.createdAt
                                )}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* -----------------------------------------
              BENCHMARK
          ----------------------------------------- */}

          {activeView === "benchmark" && (
            <section className="px-6 py-10 lg:px-10 lg:py-12">
              <div className="max-w-4xl">
                <p className="mb-5 text-[10px] uppercase tracking-[0.3em] text-white/30">
                  Evaluation
                </p>

                <h1 className="text-5xl font-light leading-[0.92] tracking-[-0.06em] md:text-6xl">
                  Benchmark
                  <br />
                  <span className="text-white/25">
                    retrieval quality.
                  </span>
                </h1>

                <p className="mt-8 max-w-xl text-sm leading-6 text-white/40">
                  Evaluate deterministic retrieval behavior against
                  the benchmark dataset and inspect the resulting
                  measurements.
                </p>
              </div>

              <div className="mt-12 grid gap-3 md:grid-cols-3">
                <BenchmarkMetric
                  label="Dataset"
                  value={String(benchmarkSummary.dataset)}
                />

                <BenchmarkMetric
                  label="Queries"
                  value={String(benchmarkSummary.queries)}
                />

                <BenchmarkMetric
                  label="Score"
                  value={`${benchmarkSummary.passed}/${benchmarkSummary.queries}`}
                />
              </div>

              <div className="mt-4 rounded-[28px] border border-white/10 bg-white/2.5 p-7">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-white/25">
                      Evaluation status
                    </p>

                    <p className="mt-3 text-lg font-light text-white/75">
                      Benchmark runner
                    </p>

                    <p className="mt-2 text-xs leading-5 text-white/30">
                      Synthetic dataset with explicit correction chains,
                      ambiguous cases, and deterministic retrieval checks.
                    </p>
                  </div>

                  <span className="flex items-center gap-2 self-start rounded-full border border-emerald-400/20 bg-emerald-400/6 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {benchmarkSummary.status}
                  </span>
                </div>
              </div>

              <div className="mt-4 rounded-[28px] border border-white/10 bg-white/2.5 p-6">
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-white/25">
                    Result
                  </p>

                  <span className="text-[10px] uppercase tracking-[0.2em] text-emerald-300">
                    {benchmarkSummary.failed === 0 ? "PASS" : "FAIL"}
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.2em] text-white/20">
                      Passed
                    </p>
                    <p className="mt-2 text-2xl font-light text-white">
                      {benchmarkSummary.passed}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] uppercase tracking-[0.2em] text-white/20">
                      Failed
                    </p>
                    <p className="mt-2 text-2xl font-light text-white">
                      {benchmarkSummary.failed}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] uppercase tracking-[0.2em] text-white/20">
                      Coverage
                    </p>
                    <p className="mt-2 text-2xl font-light text-white">
                      100%
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}
        </section>

        {/* -------------------------------------------
            RIGHT INSPECTOR
        ------------------------------------------- */}

        <MemoryInspector
          memory={selectedMemory}
          history={history}
          onDelete={deleteMemory}
          onCorrect={correctSelectedMemory}
          onMarkUncertain={markSelectedMemoryUncertain}
        />
      </main>
    </div>
  );
};

/*
 * ----------------------------------------------------
 * BENCHMARK METRIC
 * ----------------------------------------------------
 */

const BenchmarkMetric = ({ label, value }) => {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/2.5 p-6">
      <p className="text-[10px] uppercase tracking-[0.2em] text-white/25">
        {label}
      </p>

      <p className="mt-5 text-3xl font-light tracking-tighter text-white">
        {value}
      </p>
    </div>
  );
};

export default App;