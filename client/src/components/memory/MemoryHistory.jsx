import LifecycleBadge from "./LifecycleBadge";

function MemoryHistory({ history }) {
    if (!history?.length) {
        return (
            <p className="text-xs leading-5 text-neutral-600">
                No lifecycle history available.
            </p>
        );
    }

    return (
        <div className="relative space-y-6 pl-5">
            <div className="absolute bottom-2 left-0.75 top-2 w-px bg-white/10" />

            {history.map((item, index) => {
                const isLatest = index === history.length - 1;

                return (
                    <div
                        key={item._id}
                        className="relative"
                    >
                        <div
                            className={`absolute -left-5.25 top-1.5 h-1.75 w-1.75 rounded-full border ${isLatest
                                ? "border-white bg-white"
                                : "border-neutral-700 bg-[#050505]"
                                }`}
                        />

                        <div className="flex items-start justify-between gap-3">
                            <p className="max-w-47.5 text-xs leading-5 text-neutral-400">
                                {item.normalizedText}
                            </p>

                            <LifecycleBadge
                                lifecycle={item.lifecycle}
                            />
                        </div>

                        <p className="mt-2 font-mono text-[9px] text-neutral-700">
                            {String(item._id).slice(-8)}
                        </p>
                    </div>
                );
            })}
        </div>
    );
}

export default MemoryHistory;