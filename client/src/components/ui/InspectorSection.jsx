function InspectorSection({ number, title, children }) {
    return (
        <section className="border-b border-white/10 px-6 py-6">
            <div className="mb-5 flex items-center gap-3">
                <span className="font-mono text-[9px] text-neutral-700">
                    {number}
                </span>

                <span className="h-px w-5 bg-white/10" />

                <p className="text-[9px] uppercase tracking-[0.25em] text-neutral-600">
                    {title}
                </p>
            </div>

            <div className="space-y-4">
                {children}
            </div>
        </section>
    );
}

export default InspectorSection;