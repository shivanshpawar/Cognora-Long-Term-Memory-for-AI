function DataRow({ label, value }) {
    return (
        <div className="flex items-start justify-between gap-6">
            <span className="shrink-0 text-[9px] uppercase tracking-[0.18em] text-neutral-700">
                {label}
            </span>

            <span className="max-w-47.5 wrap-break-word text-right text-xs leading-5 text-neutral-400">
                {value || "—"}
            </span>
        </div>
    );
}

export default DataRow;