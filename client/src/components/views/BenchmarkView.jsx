const BenchmarkView = () => {
  return (
    <section className="min-h-full px-8 py-10 lg:px-12">
      <div className="max-w-5xl">
        <p className="mb-5 text-[11px] uppercase tracking-[0.28em] text-white/35">
          Evaluation
        </p>

        <h1 className="max-w-3xl text-6xl font-light leading-[0.95] tracking-[-0.06em] text-white md:text-7xl">
          Benchmark
          <br />
          <span className="text-white/25">memory retrieval.</span>
        </h1>

        <p className="mt-8 max-w-xl text-sm leading-6 text-white/45">
          Measure retrieval quality, relevance, and deterministic behavior
          across the benchmark dataset.
        </p>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          <div className="rounded-3xl border border-white/10 bg-white/2.5 p-6">
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/30">
              Dataset
            </p>

            <p className="mt-5 text-3xl font-light tracking-[-0.04em]">
              —
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/2.5 p-6">
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/30">
              Queries
            </p>

            <p className="mt-5 text-3xl font-light tracking-[-0.04em]">
              —
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/2.5 p-6">
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/30">
              Score
            </p>

            <p className="mt-5 text-3xl font-light tracking-[-0.04em]">
              —
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-[28px] border border-white/10 bg-white/2.5 p-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/30">
                Evaluation status
              </p>

              <p className="mt-3 text-lg font-light text-white/70">
                Benchmark runner ready
              </p>
            </div>

            <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-emerald-300">
              Ready
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BenchmarkView;