const lifecycleStyles = {
  active: {
    dot: "bg-emerald-400",
    badge:
      "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-300",
  },

  superseded: {
    dot: "bg-amber-400",
    badge:
      "border-amber-400/20 bg-amber-400/[0.06] text-amber-300",
  },

  uncertain: {
    dot: "bg-violet-400",
    badge:
      "border-violet-400/20 bg-violet-400/[0.06] text-violet-300",
  },

  deleted: {
    dot: "bg-red-400",
    badge:
      "border-red-400/20 bg-red-400/[0.06] text-red-300",
  },
};

const MemoryCard = ({
  memory,
  index,
  selected = false,
  onClick,
}) => {
  const lifecycle =
    memory.lifecycle?.toLowerCase() || "active";

  const style =
    lifecycleStyles[lifecycle] ||
    lifecycleStyles.active;

  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "group w-full rounded-3xl border p-5 text-left",
        "transition-all duration-300",
        selected
          ? "border-white/30 bg-white/6"
          : "border-white/10 bg-white/2.5 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/4.5",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-6">
        <div className="flex min-w-0 items-start gap-4">
          <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10">
            <span
              className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <span className="text-[9px] uppercase tracking-[0.2em] text-white/20">
                {String(index + 1).padStart(2, "0")}
              </span>

              <span
                className={[
                  "rounded-full border px-2.5 py-1 text-[9px] uppercase tracking-[0.15em]",
                  style.badge,
                ].join(" ")}
              >
                {lifecycle}
              </span>
            </div>

            <p className="mt-4 text-sm leading-6 text-white/80">
              {memory.normalizedText ||
                "Untitled memory"}
            </p>

            {(memory.subject ||
              memory.predicate ||
              memory.value) && (
              <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-[10px] uppercase tracking-[0.14em] text-white/20">
                {memory.subject && (
                  <span>{memory.subject}</span>
                )}

                {memory.predicate && (
                  <span>· {memory.predicate}</span>
                )}

                {memory.value && (
                  <span>· {memory.value}</span>
                )}
              </div>
            )}
          </div>
        </div>

        <span className="shrink-0 text-xs text-white/20 transition group-hover:translate-x-0.5 group-hover:text-white/60">
          →
        </span>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
        <span className="text-[9px] uppercase tracking-[0.18em] text-white/20">
          Updated
        </span>

        <span className="text-[10px] text-white/30">
          {memory.updatedAt
            ? new Date(
                memory.updatedAt
              ).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "—"}
        </span>
      </div>
    </button>
  );
};

export default MemoryCard;