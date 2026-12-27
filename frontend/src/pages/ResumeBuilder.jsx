import React, { useState, useEffect } from 'react';
import PersonalDetailsForm from '../components/PersonalDetailsForm';
import JobDescriptionForm from '../components/JobDescriptionForm';
import ResumePreview from '../components/ResumePreview';
import ApiService from '../services/api';

const PRESETS = {
  'Full-Stack Engineer': {
    details: {
      name: 'Neha Goswami',
      email: 'neha.goswami@example.com',
      phone: '+91-98765-43210',
      location: 'Pune, India',
      linkedin: 'linkedin.com/in/nehagoswami21',
      experience:
        'Full-Stack Software Engineer | TechNova Labs | 2024 - Present\n- Built React and FastAPI microservices serving 25K+ monthly users.\n- Reduced API latency by 38% using PostgreSQL indexing and Redis caching.',
      education: 'B.Tech in Computer Science | Savitribai Phule Pune University | 2024',
      skills: 'Python, FastAPI, React, TypeScript, PostgreSQL, Docker, Tailwind CSS, Git',
      projects:
        'CogniSuite AI Studio | Multi-tool workspace integrating Gemini API | React, FastAPI, Gemini\nSupport Portal | Ticket triage dashboard with AI draft replies | React, SQLAlchemy',
    },
    jd: 'Seeking a Full-Stack Software Engineer proficient in Python, React, TypeScript, FastAPI, PostgreSQL, Docker, and REST APIs to build scalable web applications and CI/CD workflows.',
  },
  'AI / ML Engineer': {
    details: {
      name: 'Aarav Sharma',
      email: 'aarav.sharma@example.com',
      phone: '+91-98111-22334',
      location: 'Bengaluru, India',
      linkedin: 'linkedin.com/in/aarav-ml',
      experience:
        'AI Engineer | NeuralCraft Systems | 2023 - Present\n- Designed RAG pipelines using Python, embeddings, and Gemini LLMs cutting support triage time by 52%.\n- Deployed FastAPI inference microservices with automated JSON evaluations.',
      education: 'B.E. in AI & Data Science | BMS College | 2023',
      skills: 'Python, LLM, Gemini, RAG, FastAPI, PyTorch, Pandas, Docker, SQL',
      projects:
        'ResuLLMe ATS Engine | Automated resume tailoring pipeline with PDF/LaTeX export | Python, Gemini',
    },
    jd: 'Looking for an AI/ML Engineer experienced with Python, LLM orchestration, RAG pipelines, Gemini API, FastAPI microservices, and Docker.',
  },
};

const EMPTY_DETAILS = {
  name: '',
  email: '',
  phone: '',
  location: '',
  linkedin: '',
  experience: '',
  education: '',
  skills: '',
  projects: '',
  certifications: '',
};

const ResumeBuilder = () => {
  const [saveLocally, setSaveLocally] = useState(
    () => localStorage.getItem('resullme_save_enabled') !== 'false'
  );
  const [personalDetails, setPersonalDetails] = useState(() => {
    if (localStorage.getItem('resullme_save_enabled') === 'false') {
      return EMPTY_DETAILS;
    }
    try {
      const saved = localStorage.getItem('resullme_personal');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return EMPTY_DETAILS;
  });
  const [jobDescription, setJobDescription] = useState(() =>
    localStorage.getItem('resullme_save_enabled') === 'false'
      ? ''
      : localStorage.getItem('resullme_jd') || ''
  );

  useEffect(() => {
    localStorage.setItem('resullme_save_enabled', String(saveLocally));
    const hasContent =
      Boolean(jobDescription.trim()) ||
      Object.values(personalDetails).some((v) => Boolean(String(v || '').trim()));
    if (!saveLocally || !hasContent) {
      localStorage.removeItem('resullme_personal');
      localStorage.removeItem('resullme_jd');
      return;
    }
    localStorage.setItem('resullme_personal', JSON.stringify(personalDetails));
    localStorage.setItem('resullme_jd', jobDescription);
  }, [saveLocally, personalDetails, jobDescription]);
  const [templateStyle, setTemplateStyle] = useState('Modern Executive');
  const [geminiKey, setGeminiKey] = useState('');
  const [resumeData, setResumeData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const applyPreset = (label) => {
    const preset = PRESETS[label];
    if (!preset) return;
    setPersonalDetails(preset.details);
    setJobDescription(preset.jd);
    setError('');
  };

  const handleGenerate = async (overrideKey) => {
    if (!personalDetails.name || !personalDetails.email || !personalDetails.phone || !jobDescription) {
      setError('Please fill in Full Name, Email, Phone, and Job Description (*).');
      return;
    }

    const activeKey = typeof overrideKey === 'string' ? overrideKey : geminiKey;
    setIsLoading(true);
    setError('');
    try {
      const data = await ApiService.generateResume(jobDescription, personalDetails, activeKey);
      setResumeData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwitchFreeMode = async () => {
    setGeminiKey('');
    await handleGenerate('');
  };

  return (
    <div className="spatial-bg min-h-screen text-slate-100 px-4 sm:px-6 py-5">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Top Floating Glass Bar */}
        <header className="spatial-glass rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 text-xs font-extrabold text-white border border-white/30 shadow-[0_0_18px_rgba(56,189,248,0.65)]">
              AI
            </span>
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                ResuLLMe — AI Resume Studio
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <p className="text-xs text-slate-400">
                  ATS Keyword Scoring • Smart Tailoring • LaTeX &amp; PDF Export
                </p>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                    geminiKey.trim()
                      ? 'border-sky-400/35 bg-sky-500/10 text-sky-300'
                      : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                  }`}
                >
                  {geminiKey.trim()
                    ? 'Gemini Cloud AI — sends text over HTTPS to Google API'
                    : '100% Local Free Mode — data stays in browser'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={saveLocally}
                onChange={(e) => setSaveLocally(e.target.checked)}
                className="accent-sky-400 h-3.5 w-3.5"
              />
              <span>Save draft locally</span>
            </label>
            <span className="text-[11px] font-medium text-slate-400 mr-1">Presets:</span>
            {Object.keys(PRESETS).map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => applyPreset(label)}
                className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-sky-300 hover:border-sky-400/50 hover:bg-sky-500/15 transition"
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPersonalDetails(EMPTY_DETAILS);
                setJobDescription('');
                setGeminiKey('');
                setResumeData(null);
                setError('');
                localStorage.removeItem('resullme_personal');
                localStorage.removeItem('resullme_jd');
              }}
              className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 transition"
            >
              Clear &amp; Wipe Storage
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 space-y-5 no-print">
            <PersonalDetailsForm
              personalDetails={personalDetails}
              setPersonalDetails={setPersonalDetails}
            />
            <JobDescriptionForm
              jobDescription={jobDescription}
              setJobDescription={setJobDescription}
              templateStyle={templateStyle}
              setTemplateStyle={setTemplateStyle}
              geminiKey={geminiKey}
              setGeminiKey={setGeminiKey}
              onGenerate={() => handleGenerate()}
              onSwitchFreeMode={handleSwitchFreeMode}
              isLoading={isLoading}
              error={error}
            />
          </div>

          <div className="lg:col-span-6 lg:sticky lg:top-5">
            <ResumePreview
              resumeData={resumeData}
              personalDetails={personalDetails}
              templateStyle={templateStyle}
              onDownloadLatex={() => ApiService.downloadLatex(resumeData, personalDetails)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResumeBuilder;
