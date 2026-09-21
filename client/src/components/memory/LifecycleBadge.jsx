const lifecycleStyles = {
    active: {
        label: "ACTIVE",
        className:
            "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
    },
    superseded: {
        label: "SUPERSEDED",
        className:
            "border-amber-400/20 bg-amber-400/10 text-amber-300"
    },
    uncertain: {
        label: "UNCERTAIN",
        className:
            "border-violet-400/20 bg-violet-400/10 text-violet-300"
    },
    deleted: {
        label: "DELETED",
        className:
            "border-red-400/20 bg-red-400/10 text-red-300"
    }
};

function LifecycleBadge({ lifecycle }) {
    const config =
        lifecycleStyles[lifecycle] ||
        lifecycleStyles.active;

    return (
        <span
            className={`rounded-full border px-2.5 py-1 text-[9px] font-medium tracking-[0.15em] ${config.className}`}
        >
            {config.label}
        </span>
    );
}

export default LifecycleBadge;