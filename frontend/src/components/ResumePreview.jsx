import React, { useState } from 'react';
import { buildLatexSource } from '../services/api';

const ResumePreview = ({
  resumeData,
  personalDetails,
  templateStyle,
  onDownloadLatex,
}) => {
  const [viewMode, setViewMode] = useState('preview');

  if (!resumeData) {
    return (
      <div className="spatial-glass rounded-2xl p-8 flex flex-col items-center justify-center text-center min-h-[520px] space-y-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-400/35 bg-sky-500/10 text-sky-300 shadow-[0_0_24px_rgba(56,189,248,0.25)]">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h3 className="text-base font-bold text-white">Live ATS Resume Preview</h3>
        <p className="text-xs text-slate-400 max-w-sm">
          Choose a Quick Demo Preset at the top or fill in your profile and job description to compute your ATS score and export PDF / LaTeX.
        </p>
      </div>
    );
  }

  const ats = resumeData.ats_analysis || { score: 82, matched_keywords: [], missing_keywords: [] };
  const isClassic = templateStyle === 'Classic LaTeX';
  const accentText = templateStyle === 'Minimal Tech' ? 'text-teal-700 border-teal-700' : 'text-blue-800 border-blue-800';
  const latexCode = buildLatexSource(resumeData, personalDetails);

  return (
    <div className="space-y-4">
      {/* ATS Match Scorecard */}
      <div className="spatial-glass rounded-2xl p-4 no-print">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <span className="text-xs font-bold text-white">ATS Match Score</span>
            <span className="ml-2 text-[11px] text-slate-400">({ats.source || 'ATS Engine'})</span>
          </div>
          <span className="text-xl font-extrabold text-sky-300">{ats.score}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden mb-3">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-500 to-emerald-400"
            style={{ width: `${ats.score}%` }}
          />
        </div>
        {ats.matched_keywords?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {ats.matched_keywords.map((kw) => (
              <span
                key={kw}
                className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
              >
                ✓ {kw}
              </span>
            ))}
          </div>
        )}
        {ats.missing_keywords?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {ats.missing_keywords.map((kw) => (
              <span
                key={kw}
                className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300"
              >
                + {kw}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Output Controls & Sheet */}
      <div className="spatial-glass rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-1.5">
            {['preview', 'latex', 'json'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize border transition ${
                  viewMode === mode
                    ? 'border-sky-400/55 bg-sky-500/20 text-white'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:text-white'
                }`}
              >
                {mode === 'latex' ? 'LaTeX (.tex)' : mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDownloadLatex}
              className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Export .tex
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white border border-white/25 shadow-[0_4px_16px_-2px_rgba(16,185,129,0.5)]"
            >
              Save / Print PDF
            </button>
          </div>
        </div>

        {viewMode === 'preview' && (
          <div
            className={`print-sheet rounded-xl bg-white text-slate-900 p-7 max-h-[600px] overflow-y-auto shadow-2xl ${
              isClassic ? 'font-serif' : 'font-sans'
            }`}
          >
            <div className="text-center border-b border-slate-200 pb-4 mb-4">
              <h1 className="text-2xl font-extrabold text-slate-900">{personalDetails.name}</h1>
              <p className="text-xs text-slate-600 mt-1">
                {[personalDetails.email, personalDetails.phone, personalDetails.location].filter(Boolean).join(' • ')}
              </p>
              {personalDetails.linkedin && (
                <p className="text-xs text-blue-700 mt-1">{personalDetails.linkedin}</p>
              )}
            </div>

            {resumeData.summary && (
              <section className="mb-4">
                <h2 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentText}`}>
                  Professional Summary
                </h2>
                <p className="text-xs leading-relaxed text-slate-700">{resumeData.summary}</p>
              </section>
            )}

            {resumeData.skills?.length > 0 && (
              <section className="mb-4">
                <h2 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentText}`}>
                  Technical Skills
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {resumeData.skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-800"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {resumeData.experience?.length > 0 && (
              <section className="mb-4">
                <h2 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentText}`}>
                  Professional Experience
                </h2>
                <div className="space-y-3">
                  {resumeData.experience.map((exp, idx) => (
                    <div key={idx}>
                      <div className="flex justify-between items-baseline gap-2">
                        <h3 className="text-xs font-bold text-slate-900">
                          {exp.title} — {exp.company}
                        </h3>
                        <span className="text-[11px] italic text-slate-500">{exp.duration}</span>
                      </div>
                      <ul className="list-disc list-inside text-xs text-slate-700 mt-1 space-y-0.5">
                        {(exp.description || []).map((desc, di) => (
                          <li key={di}>{desc}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {resumeData.projects?.length > 0 && (
              <section className="mb-4">
                <h2 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentText}`}>
                  Projects
                </h2>
                <div className="space-y-2.5">
                  {resumeData.projects.map((proj, idx) => (
                    <div key={idx}>
                      <h3 className="text-xs font-bold text-slate-900">{proj.name}</h3>
                      <p className="text-xs text-slate-700">{proj.description}</p>
                      {proj.technologies?.length > 0 && (
                        <p className="text-[11px] text-slate-500">
                          <strong>Technologies:</strong> {proj.technologies.join(', ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {resumeData.education?.length > 0 && (
              <section>
                <h2 className={`text-xs font-bold uppercase tracking-wider border-b pb-1 mb-2 ${accentText}`}>
                  Education
                </h2>
                <div className="space-y-1.5">
                  {resumeData.education.map((edu, idx) => (
                    <div key={idx} className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-900">
                        {edu.degree} — <span className="font-normal text-slate-700">{edu.institution}</span>
                      </span>
                      <span className="text-slate-500">{edu.year}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {viewMode === 'latex' && (
          <pre className="rounded-xl border border-white/10 bg-slate-950/80 p-4 text-xs font-mono text-sky-200 max-h-[600px] overflow-auto">
            {latexCode}
          </pre>
        )}

        {viewMode === 'json' && (
          <pre className="rounded-xl border border-white/10 bg-slate-950/80 p-4 text-xs font-mono text-emerald-200 max-h-[600px] overflow-auto">
            {JSON.stringify(resumeData, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
};

export default ResumePreview;
