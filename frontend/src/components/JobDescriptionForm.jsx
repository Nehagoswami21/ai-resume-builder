import React from 'react';

const TEMPLATES = ['Modern Executive', 'Classic LaTeX', 'Minimal Tech'];

const JobDescriptionForm = ({
  jobDescription,
  setJobDescription,
  templateStyle,
  setTemplateStyle,
  geminiKey,
  setGeminiKey,
  onGenerate,
  onSwitchFreeMode,
  isLoading,
  error,
}) => {
  return (
    <div className="spatial-glass rounded-2xl p-5 space-y-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-white">Target Role &amp; JD</h2>
        <span className="rounded-full border border-sky-400/35 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
          ATS Optimizer
        </span>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
          Template Style
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {TEMPLATES.map((tpl) => {
            const active = templateStyle === tpl;
            return (
              <button
                key={tpl}
                type="button"
                onClick={() => setTemplateStyle(tpl)}
                className={`rounded-xl px-2 py-2 text-[11px] font-semibold border transition ${
                  active
                    ? 'border-sky-400/60 bg-sky-500/20 text-white shadow-[0_0_14px_-4px_rgba(56,189,248,0.6)]'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:text-white'
                }`}
              >
                {tpl}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1">
          Paste Job Description *
        </label>
        <textarea
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          rows={5}
          className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-sm text-white placeholder-slate-400 outline-none transition focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/20"
          placeholder="Paste the complete job description to extract keywords and tailor bullets..."
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-400 mb-1">
          Optional Gemini API Key (blank uses free built-in ATS Engine)
        </label>
        <input
          type="password"
          value={geminiKey}
          onChange={(e) => setGeminiKey(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-sky-400/50"
          placeholder="AIza... (optional)"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200 space-y-2"
        >
          <p>{error}</p>
          {error.includes('Gemini') && onSwitchFreeMode && (
            <button
              type="button"
              onClick={onSwitchFreeMode}
              className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
            >
              Switch to 100% Local Free Mode
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onGenerate}
        disabled={isLoading}
        className="w-full rounded-xl bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-600 py-3 px-4 text-sm font-semibold text-white border border-white/25 shadow-[0_6px_24px_-4px_rgba(56,189,248,0.65)] transition hover:brightness-110 disabled:opacity-50"
      >
        {isLoading ? 'Tailoring ATS Resume...' : '🚀 Generate Tailored Resume'}
      </button>
    </div>
  );
};

export default JobDescriptionForm;
