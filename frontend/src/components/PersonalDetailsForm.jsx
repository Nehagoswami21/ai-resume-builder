import React from 'react';

const inputCls =
  'w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-sm text-white placeholder-slate-400 outline-none transition focus:border-sky-400/60 focus:ring-2 focus:ring-sky-400/20';
const labelCls = 'block text-xs font-semibold text-slate-300 mb-1';

const PersonalDetailsForm = ({ personalDetails, setPersonalDetails }) => {
  const handleChange = (field, value) => {
    setPersonalDetails((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  return (
    <div className="spatial-glass rounded-2xl p-5 space-y-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-white">Candidate Profile</h2>
        <span className="text-[11px] text-slate-400">* Required</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Full Name *</label>
          <input
            type="text"
            value={personalDetails.name}
            onChange={(e) => handleChange('name', e.target.value)}
            className={inputCls}
            placeholder="Neha Goswami"
          />
        </div>
        <div>
          <label className={labelCls}>Email *</label>
          <input
            type="email"
            value={personalDetails.email}
            onChange={(e) => handleChange('email', e.target.value)}
            className={inputCls}
            placeholder="neha@example.com"
          />
        </div>
        <div>
          <label className={labelCls}>Phone *</label>
          <input
            type="tel"
            value={personalDetails.phone}
            onChange={(e) => handleChange('phone', e.target.value)}
            className={inputCls}
            placeholder="+91-98765-43210"
          />
        </div>
        <div>
          <label className={labelCls}>Location</label>
          <input
            type="text"
            value={personalDetails.location}
            onChange={(e) => handleChange('location', e.target.value)}
            className={inputCls}
            placeholder="Pune, India"
          />
        </div>
      </div>

      <div>
        <label className={labelCls}>LinkedIn / GitHub</label>
        <input
          type="text"
          value={personalDetails.linkedin}
          onChange={(e) => handleChange('linkedin', e.target.value)}
          className={inputCls}
          placeholder="linkedin.com/in/nehagoswami21"
        />
      </div>

      <div>
        <label className={labelCls}>Work Experience</label>
        <textarea
          value={personalDetails.experience}
          onChange={(e) => handleChange('experience', e.target.value)}
          rows={3}
          className={inputCls}
          placeholder={'Role Title | Company | Duration\n- Achievement 1'}
        />
      </div>

      <div>
        <label className={labelCls}>Technical Skills</label>
        <textarea
          value={personalDetails.skills}
          onChange={(e) => handleChange('skills', e.target.value)}
          rows={2}
          className={inputCls}
          placeholder="Python, React, FastAPI, PostgreSQL, Docker..."
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Education</label>
          <textarea
            value={personalDetails.education}
            onChange={(e) => handleChange('education', e.target.value)}
            rows={2}
            className={inputCls}
            placeholder="Degree | University | Year"
          />
        </div>
        <div>
          <label className={labelCls}>Projects</label>
          <textarea
            value={personalDetails.projects}
            onChange={(e) => handleChange('projects', e.target.value)}
            rows={2}
            className={inputCls}
            placeholder="Project | Impact | Tech"
          />
        </div>
      </div>

      <div>
        <label className={labelCls}>Certifications &amp; Achievements</label>
        <textarea
          value={personalDetails.certifications || ''}
          onChange={(e) => handleChange('certifications', e.target.value)}
          rows={2}
          className={inputCls}
          placeholder="AZ-900, AI-900, Solved 200+ LeetCode problems..."
        />
      </div>
    </div>
  );
};

export default PersonalDetailsForm;
