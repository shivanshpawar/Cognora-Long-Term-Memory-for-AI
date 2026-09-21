import MemoryCard from "./MemoryCard";

function MemoryList({
  memories,
  selectedMemory,
  onInspect,
  loading
}) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-32 animate-pulse rounded-2xl border border-white/5 bg-white/2.5"
          />
        ))}
      </div>
    );
  }

  if (memories.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center">
        <div className="mx-auto mb-5 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-neutral-600">
          ∅
        </div>

        <p className="text-sm text-neutral-500">
          No memories found.
        </p>

        <p className="mt-2 text-xs text-neutral-700">
          Try a different search.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {memories.map((memory, index) => (
        <MemoryCard
          key={memory._id}
          memory={memory}
          index={index}
          selected={
            selectedMemory?._id === memory._id
          }
          onClick={() => onInspect(memory)}
        />
      ))}
    </div>
  );
}

export default MemoryList;