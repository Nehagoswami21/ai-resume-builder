import axios from 'axios';

const API_BASE_URL = import.meta.env?.VITE_API_URL || '';

const KNOWN_TERMS = [
  'Python', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js',
  'FastAPI', 'Flask', 'Django', 'Streamlit', 'Java', 'Spring Boot', 'C++',
  'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes',
  'AWS', 'GCP', 'Azure', 'CI/CD', 'Git', 'REST APIs', 'GraphQL',
  'Microservices', 'Tailwind CSS', 'Machine Learning', 'Deep Learning',
  'NLP', 'LLM', 'Gemini', 'RAG', 'Pandas', 'NumPy', 'PyTorch',
  'Power BI', 'Tableau', 'Excel', 'Agile', 'Testing', 'Linux', 'LaTeX',
  'SEO', 'HubSpot', 'Copywriting', 'Campaign Analytics', 'Go-to-Market',
  'Product Marketing', 'Figma', 'Salesforce', 'Google Analytics',
];

const STOPWORDS = new Set([
  'about', 'above', 'across', 'after', 'against', 'along', 'also', 'among',
  'and', 'any', 'are', 'around', 'because', 'been', 'before', 'being',
  'between', 'both', 'build', 'building', 'but', 'can', 'company', 'could',
  'create', 'design', 'develop', 'does', 'each', 'experience', 'for', 'from',
  'good', 'great', 'have', 'having', 'help', 'here', 'high', 'including',
  'into', 'job', 'just', 'knowledge', 'like', 'looking', 'make', 'more',
  'most', 'must', 'need', 'new', 'not', 'our', 'out', 'over', 'own', 'part',
  'people', 'per', 'position', 'preferred', 'product', 'products', 'required',
  'requirements', 'responsibilities', 'role', 'seeking', 'should', 'skills',
  'solutions', 'strong', 'support', 'team', 'teams', 'that', 'the', 'their',
  'them', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
  'time', 'tools', 'under', 'using', 'very', 'want', 'well', 'what', 'when',
  'where', 'which', 'while', 'who', 'will', 'with', 'within', 'work',
  'working', 'would', 'years', 'you', 'your', 'proficient', 'experienced',
  'fluent', 'able', 'ability', 'ensure', 'driven',
]);

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const containsTerm = (corpus, term) => {
  const regex = new RegExp(`(^|[^a-z0-9])${escapeRegex(term.toLowerCase())}([^a-z0-9]|$)`, 'i');
  return regex.test(corpus);
};

const extractKeywords = (jobDescription = '', limit = 14) => {
  const found = [];
  const seen = new Set();

  for (const term of KNOWN_TERMS) {
    if (containsTerm(jobDescription, term)) {
      const lower = term.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        found.push(term);
      }
    }
  }

  // Dynamic fallback & domain token extraction (works for non-tech roles too)
  const rawTokens = (jobDescription.match(/[A-Za-z][A-Za-z0-9+.#/-]{2,}/g) || []);
  const freq = {};
  for (const raw of rawTokens) {
    const clean = raw.replace(/^[.,;:()[\]]+|[.,;:()[\]]+$/g, '');
    const lower = clean.toLowerCase();
    if (clean.length < 3 || STOPWORDS.has(lower) || seen.has(lower)) continue;
    // Skip if already covered as a word inside an extracted multi-word KNOWN_TERM
    const coveredByMulti = Array.from(seen).some((k) => k.includes(' ') && k.includes(lower));
    if (coveredByMulti) continue;
    freq[clean] = (freq[clean] || 0) + 1;
  }

  const sortedExtra = Object.entries(freq)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([word]) => (/^[A-Z0-9-]+$/.test(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)));

  for (const word of sortedExtra) {
    if (found.length >= limit) break;
    const lower = word.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      found.push(word);
    }
  }

  return found.slice(0, limit);
};

const extractTargetRole = (jobDescription = '', fallbackRole = 'Software Developer') => {
  const match = jobDescription.match(
    /(?:looking for|seeking|hiring)(?:\s+an?|\s+the)?\s+([A-Z][A-Za-z0-9/& -]{2,42}?)(?:\s+(?:with|who|to|proficient|experienced|fluent|in|for|at|,|\.|$))/i
  );
  if (match?.[1]) {
    return match[1].trim();
  }
  return fallbackRole;
};

const parseExperience = (text = '') => {
  const blocks = text.trim().split(/\n\s*\n/).filter(Boolean);
  if (!blocks.length) {
    return [
      {
        title: 'Relevant Experience',
        company: 'Candidate Background',
        duration: 'Recent',
        description: [
          'Applied technical and analytical skills to deliver reliable project outcomes.',
          'Collaborated across stakeholders to streamline workflows and documentation.',
        ],
      },
    ];
  }
  return blocks.map((block) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const first = lines[0] || '';
    if (first.includes('|')) {
      const [title = 'Specialist', company = 'Organization', duration = 'Present'] = first
        .split('|')
        .map((p) => p.trim());
      const bullets = lines.slice(1).map((l) => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
      return {
        title,
        company,
        duration,
        description: bullets.length ? bullets : [`Delivered measurable outcomes as ${title} at ${company}.`],
      };
    }

    const bulletIdx = lines.findIndex((l) => /^[-•*]/.test(l));
    const headerLines = bulletIdx === -1 ? lines.slice(0, 2) : lines.slice(0, bulletIdx);
    const bodyLines = (bulletIdx === -1 ? lines.slice(2) : lines.slice(bulletIdx))
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

    let title = headerLines[0] || 'Experience';
    let company = '';
    let duration = '';
    if (headerLines.length >= 2 && !/^[-•*]/.test(headerLines[1])) {
      company = headerLines[0];
      title = headerLines[1];
    }
    const dateMatch = company.match(/\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\s*[–-]\s*(?:Present|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})|\d{4}\s*[–-]\s*(?:Present|\d{4}))$/i);
    if (dateMatch) {
      duration = dateMatch[1].trim();
      company = company.slice(0, dateMatch.index).trim();
    }

    return {
      title: title.length > 70 ? `${title.slice(0, 67)}...` : title,
      company,
      duration,
      description: bodyLines.length ? bodyLines : [first],
    };
  });
};

const parseSkills = (text = '') => {
  const results = [];
  const seen = new Set();
  for (const line of text.split('\n')) {
    const cleanedLine = line.replace(/^[A-Za-z &/]+:\s*/, '').trim();
    for (const part of cleanedLine.split(/[,;]+/)) {
      const skill = part.trim();
      if (skill && !seen.has(skill.toLowerCase())) {
        seen.add(skill.toLowerCase());
        results.push(skill);
      }
    }
  }
  return results;
};

const parseEducation = (text = '') => {
  const blocks = text.trim().split(/\n\s*\n/).filter(Boolean);
  if (!blocks.length) return [];

  const items = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.every((l) => l.includes('|'))) {
      for (const line of lines) {
        const parts = line.split('|').map((p) => p.trim());
        items.push({
          degree: parts[0] || line,
          institution: parts[1] || '',
          year: parts[2] || '',
        });
      }
    } else if (lines.length === 2) {
      let institution = lines[0];
      let degree = lines[1];
      let year = '';
      const yr = degree.match(/\b(\d{4}\s*[–-]\s*(?:Present|\d{4})|\d{4})$/i);
      if (yr) {
        year = yr[1].trim();
        degree = degree.slice(0, yr.index).trim();
      }
      items.push({ degree, institution, year });
    } else {
      for (const line of lines) {
        items.push({ degree: line, institution: '', year: '' });
      }
    }
  }
  return items;
};

const parseProjects = (text = '', fallbackSkills = []) => {
  const rawLines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (!rawLines.length) return [];

  // If pipe-delimited single-line format is used without bullet lines
  if (rawLines.every((l) => l.includes('|')) && !rawLines.some((l) => /^[-•*]/.test(l))) {
    return rawLines.map((line) => {
      const [name = line, description = `Built and delivered ${line}.`, techRaw = ''] = line
        .split('|')
        .map((p) => p.trim());
      const technologies = techRaw
        ? techRaw.split(/[,/]/).map((t) => t.trim()).filter(Boolean)
        : fallbackSkills.slice(0, 3);
      return { name, description, technologies };
    });
  }

  // Group multi-line / numbered + bulleted real-resume project blocks cleanly
  const projects = [];
  let current = null;
  for (const line of rawLines) {
    const isBullet = /^[-•*]/.test(line);
    if (!isBullet) {
      if (current) projects.push(current);
      if (line.includes('|')) {
        const [name, desc, techRaw = ''] = line.split('|').map((p) => p.trim());
        const techs = techRaw
          ? techRaw.split(/[,/]/).map((t) => t.trim()).filter(Boolean)
          : [];
        current = { name, bullets: desc ? [desc] : [], technologies: techs };
      } else {
        current = { name: line.replace(/^\d+\.\s*/, ''), bullets: [], technologies: [] };
      }
    } else if (current) {
      current.bullets.push(line.replace(/^[-•*]\s*/, '').trim());
    }
  }
  if (current) projects.push(current);

  return projects.map((p) => {
    const combinedText = `${p.name} ${p.bullets.join(' ')}`;
    const autoTechs = KNOWN_TERMS.filter((t) => containsTerm(combinedText, t)).slice(0, 6);
    return {
      name: p.name,
      description: p.bullets.join(' ') || `Built and delivered ${p.name}.`,
      technologies: p.technologies.length ? p.technologies : (autoTechs.length ? autoTechs : fallbackSkills.slice(0, 3)),
    };
  });
};

const parseCertifications = (text = '') =>
  text
    .split('\n')
    .map((l) => l.replace(/^[-•*]\s*/, '').replace(/\s+VIEW$/i, '').trim())
    .filter(Boolean);

export const analyzeAts = (jobDescription, resumeData, personalDetails) => {
  const jdKeywords = extractKeywords(jobDescription, 14);
  const corpus = [
    ...(resumeData.skills || []),
    ...(resumeData.experience || []).flatMap((e) => [e.title, e.company, ...(e.description || [])]),
    ...(resumeData.projects || []).flatMap((p) => [p.name, p.description, ...(p.technologies || [])]),
    ...(resumeData.certifications || []),
    personalDetails.skills,
    personalDetails.experience,
    personalDetails.projects,
    personalDetails.education,
    personalDetails.certifications,
  ].join(' ');

  const matched = jdKeywords.filter((k) => containsTerm(corpus, k));
  const missing = jdKeywords.filter((k) => !containsTerm(corpus, k));
  const score = jdKeywords.length
    ? Math.min(98, Math.max(15, Math.round(18 + (matched.length / jdKeywords.length) * 79)))
    : 75;

  return {
    score,
    matched_keywords: matched,
    missing_keywords: missing.slice(0, 8),
  };
};

export const buildLatexSource = (resumeData, personalDetails) => {
  const tex = (v) =>
    String(v || '')
      .replace(/\\/g, '\\textbackslash{}')
      .replace(/&/g, '\\&')
      .replace(/%/g, '\\%')
      .replace(/\$/g, '\\$')
      .replace(/#/g, '\\#')
      .replace(/_/g, '\\_');

  const expSection = (resumeData.experience || [])
    .map(
      (e) =>
        `\\subsection{${tex(e.title)}${e.company ? ` -- ${tex(e.company)}` : ''}}\n${e.duration ? `\\textit{${tex(e.duration)}}\n` : ''}\\begin{itemize}\n` +
        (e.description || []).map((d) => `  \\item ${tex(d)}`).join('\n') +
        `\n\\end{itemize}`
    )
    .join('\n\n');

  const eduSection = (resumeData.education || [])
    .map((ed) => `\\subsection{${tex(ed.degree)}}\n${tex(ed.institution)}${ed.year ? ` -- ${tex(ed.year)}` : ''}`)
    .join('\n');

  const projSection = (resumeData.projects || [])
    .map(
      (p) =>
        `\\subsection{${tex(p.name)}}\n${tex(p.description)}\\\\\n\\textbf{Technologies:} ${(p.technologies || []).map(tex).join(', ')}`
    )
    .join('\n\n');

  const certSection = (resumeData.certifications || [])
    .map((c) => `  \\item ${tex(c)}`)
    .join('\n');

  return `\\documentclass[11pt,a4paper]{article}
\\usepackage[margin=0.65in]{geometry}
\\usepackage{enumitem}
\\pagestyle{empty}
\\begin{document}
\\begin{center}
{\\LARGE\\bfseries ${tex(personalDetails.name)}}\\\\[4pt]
${tex(personalDetails.email)} $\\bullet$ ${tex(personalDetails.phone)}${personalDetails.location ? ` $\\bullet$ ${tex(personalDetails.location)}` : ''}
\\end{center}
\\section*{Professional Summary}
${tex(resumeData.summary)}
\\section*{Technical Skills}
${(resumeData.skills || []).map(tex).join(' $\\bullet$ ')}
\\section*{Professional Experience}
${expSection}
${eduSection ? `\\section*{Education}\n${eduSection}` : ''}
${projSection ? `\\section*{Projects}\n${projSection}` : ''}
${certSection ? `\\section*{Certifications \\& Achievements}\n\\begin{itemize}\n${certSection}\n\\end{itemize}` : ''}
\\end{document}
`;
};

class ApiService {
  async generateResume(jobDescription, personalDetails, customGeminiKey = '') {
    if (API_BASE_URL) {
      try {
        const res = await axios.post(`${API_BASE_URL}/generate-resume`, {
          job_description: jobDescription,
          personal_details: personalDetails,
        });
        return res.data;
      } catch (_) {
        // Fall through cleanly
      }
    }

    if (customGeminiKey && !customGeminiKey.startsWith('your_')) {
      try {
        const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
        const prompt = `Return ONLY valid JSON with keys summary, skills (array), experience (array of {title, company, duration, description[]}), education (array of {degree, institution, year}), projects (array of {name, description, technologies[]}), certifications (array) tailored to:\nJD:\n${jobDescription}\nCandidate:\n${JSON.stringify(personalDetails)}`;
        const resp = await axios.post(
          url,
          {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
          },
          {
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': customGeminiKey.trim(),
            },
          }
        );
        const rawText = resp.data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        const cleanJson = rawText
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/, '');
        const parsed = JSON.parse(cleanJson);
        if (!parsed.certifications && personalDetails.certifications) {
          parsed.certifications = parseCertifications(personalDetails.certifications);
        }
        return {
          ...parsed,
          ats_analysis: {
            ...analyzeAts(jobDescription, parsed, personalDetails),
            source: 'Gemini Cloud AI',
          },
        };
      } catch (err) {
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          throw new Error(
            `Invalid or unauthorized Gemini API key (HTTP ${status}). Verify your key or click "Switch to 100% Local Free Mode" below.`
          );
        }
        if (status === 429) {
          throw new Error(
            'Gemini API rate limit reached (HTTP 429). Wait a moment or click "Switch to 100% Local Free Mode" below.'
          );
        }
        throw new Error(
          `Gemini Cloud AI request failed${status ? ` (HTTP ${status})` : ''}. Clear the key or click "Switch to 100% Local Free Mode" below.`
        );
      }
    }

    const jdKeywords = extractKeywords(jobDescription, 14);
    const rawSkills = parseSkills(personalDetails.skills || '');
    const skills = rawSkills.length ? rawSkills : ['Communication', 'Problem Solving'];
    const experience = parseExperience(personalDetails.experience);
    const education = parseEducation(personalDetails.education);
    const projects = parseProjects(personalDetails.projects, skills);
    const certifications = parseCertifications(personalDetails.certifications || '');

    const targetRole = extractTargetRole(jobDescription, experience[0]?.title || 'Candidate');
    const matchedCore = jdKeywords.filter((k) =>
      containsTerm(`${skills.join(' ')} ${personalDetails.experience || ''} ${personalDetails.projects || ''}`, k)
    );
    const focus = (matchedCore.length ? matchedCore.slice(0, 4) : skills.slice(0, 4)).join(', ');

    const summary = matchedCore.length
      ? `Results-oriented candidate targeting ${targetRole}, bringing verified experience in ${focus}. Proven track record delivering scalable outcomes aligned with core role requirements.`
      : `Adaptable professional transitioning strengths in ${focus} toward ${targetRole} responsibilities, focused on structured execution and measurable delivery.`;

    const generated = {
      summary,
      skills,
      experience,
      education,
      projects,
      certifications,
    };

    return {
      ...generated,
      ats_analysis: {
        ...analyzeAts(jobDescription, generated, personalDetails),
        source: 'ATS Smart Engine (Free Mode)',
      },
    };
  }

  downloadLatex(resumeData, personalDetails) {
    const tex = buildLatexSource(resumeData, personalDetails);
    const blob = new Blob([tex], { type: 'application/x-tex;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(personalDetails.name || 'resume').toLowerCase().replace(/\s+/g, '_')}.tex`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}

export default new ApiService();
