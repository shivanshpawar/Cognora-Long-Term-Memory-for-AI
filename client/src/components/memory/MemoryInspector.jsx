import LifecycleBadge from "./LifecycleBadge";
import MemoryHistory from "./MemoryHistory";
import DataRow from "../ui/DataRow";
import InspectorSection from "../ui/InspectorSection";

function MemoryInspector({
  memory,
  history,
  onDelete
}) {
  if (!memory) {
    return (
      <aside className="hidden w-82.5 shrink-0 xl:block">
        <div className="sticky top-18.25 flex h-[calc(100vh-73px)] items-center justify-center border-l border-white/10 px-8">
          <div className="max-w-52.5 text-center">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-white/10 text-neutral-700">
              ↗
            </div>

            <p className="text-sm text-neutral-500">
              Select a memory
            </p>

            <p className="mt-2 text-xs leading-5 text-neutral-700">
              Inspect provenance, lifecycle and
              retrieval evidence.
            </p>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="hidden w-82.5 shrink-0 xl:block">
      <div className="sticky top-18.25 h-[calc(100vh-73px)] overflow-y-auto border-l border-white/10">
        {/* Header */}
        <div className="border-b border-white/10 px-6 py-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />

              <span className="text-[9px] uppercase tracking-[0.25em] text-neutral-600">
                Memory
              </span>
            </div>

            <LifecycleBadge
              lifecycle={memory.lifecycle}
            />
          </div>

          <h2 className="text-xl leading-7 tracking-tight text-neutral-100">
            {memory.normalizedText}
          </h2>

          <p className="mt-4 font-mono text-[9px] text-neutral-700">
            {String(memory._id)}
          </p>
        </div>

        {/* Structured fact */}
        <InspectorSection
          number="01"
          title="Structured fact"
        >
          <DataRow
            label="Subject"
            value={memory.subject}
          />

          <DataRow
            label="Predicate"
            value={memory.predicate}
          />

          <DataRow
            label="Value"
            value={memory.value}
          />

          <DataRow
            label="Topic"
            value={memory.topic}
          />
        </InspectorSection>

        {/* Provenance */}
        <InspectorSection
          number="02"
          title="Provenance"
        >
          {memory.sourceMessageId ? (
            <>
              <div className="rounded-xl border border-white/10 bg-white/2.5 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[9px] uppercase tracking-[0.2em] text-neutral-700">
                    Source message
                  </span>

                  <span className="font-mono text-[9px] text-neutral-700">
                    {memory.sourceMessageId._id
                      ? String(
                          memory.sourceMessageId._id
                        ).slice(-8)
                      : "SOURCE"}
                  </span>
                </div>

                <p className="text-xs leading-6 text-neutral-400">
                  {memory.sourceMessageId.text ||
                    "Source message available"}
                </p>
              </div>

              <DataRow
                label="Role"
                value={
                  memory.sourceMessageId.role
                }
              />

              <DataRow
                label="Conversation"
                value={
                  memory.sourceMessageId.conversationId
                }
              />
            </>
          ) : (
            <p className="text-xs leading-5 text-neutral-600">
              Source details unavailable.
            </p>
          )}
        </InspectorSection>

        {/* Retrieval */}
        <InspectorSection
          number="03"
          title="Retrieval evidence"
        >
          {memory.evidence ? (
            <>
              <div className="flex items-end justify-between rounded-xl border border-white/10 bg-white/2.5 p-4">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.2em] text-neutral-700">
                    Relevance
                  </p>

                  <p className="mt-1 text-3xl tracking-tighter text-neutral-200">
                    {memory.score ?? 0}
                  </p>
                </div>

                <span className="text-[9px] uppercase tracking-widest text-neutral-700">
                  score
                </span>
              </div>

              <DataRow
                label="Topic match"
                value={
                  memory.evidence.matchedTopic
                    ? "Yes"
                    : "No"
                }
              />

              <DataRow
                label="Predicate match"
                value={
                  memory.evidence.matchedPredicate
                    ? "Yes"
                    : "No"
                }
              />

              <DataRow
                label="Keywords"
                value={
                  memory.evidence.matchedKeywords
                    ?.join(", ") || "None"
                }
              />
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 p-4">
              <p className="text-xs leading-5 text-neutral-600">
                Retrieval evidence appears here when
                this memory is selected from a retrieval
                result.
              </p>
            </div>
          )}
        </InspectorSection>

        {/* Lifecycle */}
        <InspectorSection
          number="04"
          title="Lifecycle"
        >
          <DataRow
            label="State"
            value={memory.lifecycle}
          />

          <DataRow
            label="Created"
            value={formatDate(memory.createdAt)}
          />

          <DataRow
            label="Updated"
            value={formatDate(memory.updatedAt)}
          />

          {memory.supersedesMemoryId && (
            <DataRow
              label="Supersedes"
              value={String(
                memory.supersedesMemoryId
              )}
            />
          )}

          {memory.supersededByMemoryId && (
            <DataRow
              label="Superseded by"
              value={String(
                memory.supersededByMemoryId
              )}
            />
          )}

          {memory.uncertaintyReason && (
            <div className="rounded-xl border border-violet-400/10 bg-violet-400/4 p-4">
              <p className="mb-2 text-[9px] uppercase tracking-[0.2em] text-violet-400/50">
                Uncertainty reason
              </p>

              <p className="text-xs leading-5 text-violet-200/60">
                {memory.uncertaintyReason}
              </p>
            </div>
          )}
        </InspectorSection>

        {/* History */}
        <InspectorSection
          number="05"
          title="History"
        >
          <MemoryHistory history={history} />
        </InspectorSection>

        {/* Action */}
        {memory.lifecycle === "active" && (
          <div className="border-t border-white/10 p-6">
            <button
              type="button"
              onClick={onDelete}
              className="group flex w-full items-center justify-between rounded-xl border border-red-400/15 bg-red-400/[0.035] px-4 py-3.5 text-xs text-red-300/80 transition duration-300 hover:border-red-400/30 hover:bg-red-400/[0.07] hover:text-red-300"
            >
              <span>Delete memory</span>

              <span className="transition-transform duration-300 group-hover:translate-x-0.5">
                →
              </span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

function formatDate(value) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

export default MemoryInspector;