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
];

const extractKeywords = (jobDescription = '', limit = 14) => {
  const lower = jobDescription.toLowerCase();
  const matched = [];
  for (const term of KNOWN_TERMS) {
    if (lower.includes(term.toLowerCase())) {
      matched.push(term);
    }
  }
  return matched.slice(0, limit);
};

const parseExperience = (text = '') => {
  const blocks = text.trim().split(/\n\s*\n/).filter(Boolean);
  if (!blocks.length) {
    return [
      {
        title: 'Software Developer',
        company: 'Product & Web Engineering',
        duration: 'Recent',
        description: [
          'Architected and shipped full-stack features with focus on performance and clean APIs.',
          'Collaborated across design and backend teams to reduce latency and improve reliability.',
        ],
      },
    ];
  }
  return blocks.map((block) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const [title = 'Engineer', company = 'Technology Organization', duration = 'Present'] =
      (lines[0] || '').split('|').map((p) => p.trim());
    const bullets = lines
      .slice(1)
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);
    return {
      title,
      company,
      duration,
      description: bullets.length
        ? bullets
        : [`Delivered scalable solutions as ${title} at ${company}.`],
    };
  });
};

const parseEducation = (text = '') =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [degree = line, institution = 'University', year = ''] = line
        .split('|')
        .map((p) => p.trim());
      return { degree, institution, year };
    });

const parseProjects = (text = '', fallbackSkills = []) =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [name = line, description = `Built and deployed ${line}.`, techRaw = ''] = line
        .split('|')
        .map((p) => p.trim());
      const technologies = techRaw
        ? techRaw.split(/[,/]/).map((t) => t.trim()).filter(Boolean)
        : fallbackSkills.slice(0, 3);
      return { name, description, technologies };
    });

export const analyzeAts = (jobDescription, resumeData, personalDetails) => {
  const jdKeywords = extractKeywords(jobDescription, 14);
  const corpus = [
    resumeData.summary,
    ...(resumeData.skills || []),
    personalDetails.skills,
    personalDetails.experience,
    personalDetails.projects,
  ]
    .join(' ')
    .toLowerCase();

  const matched = jdKeywords.filter((k) => corpus.includes(k.toLowerCase()));
  const missing = jdKeywords.filter((k) => !corpus.includes(k.toLowerCase()));
  const score = jdKeywords.length
    ? Math.min(98, Math.max(56, Math.round(54 + (matched.length / jdKeywords.length) * 44)))
    : 84;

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
        `\\subsection{${tex(e.title)} -- ${tex(e.company)}}\n\\textit{${tex(e.duration)}}\n\\begin{itemize}\n` +
        (e.description || []).map((d) => `  \\item ${tex(d)}`).join('\n') +
        `\n\\end{itemize}`
    )
    .join('\n\n');

  const eduSection = (resumeData.education || [])
    .map((ed) => `\\subsection{${tex(ed.degree)}}\n${tex(ed.institution)} -- ${tex(ed.year)}`)
    .join('\n');

  const projSection = (resumeData.projects || [])
    .map(
      (p) =>
        `\\subsection{${tex(p.name)}}\n${tex(p.description)}\\\\\n\\textbf{Technologies:} ${(p.technologies || []).map(tex).join(', ')}`
    )
    .join('\n\n');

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
        // Fall through to free browser/Gemini mode cleanly
      }
    }

    if (customGeminiKey && !customGeminiKey.startsWith('your_')) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${customGeminiKey.trim()}`;
        const prompt = `Return ONLY valid JSON with keys summary, skills (array), experience (array of {title, company, duration, description[]}), education (array of {degree, institution, year}), projects (array of {name, description, technologies[]}) tailored to:\nJD:\n${jobDescription}\nCandidate:\n${JSON.stringify(personalDetails)}`;
        const resp = await axios.post(url, {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
        });
        const text = resp.data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        const parsed = JSON.parse(text);
        return {
          ...parsed,
          ats_analysis: {
            ...analyzeAts(jobDescription, parsed, personalDetails),
            source: 'Gemini 2.5 Flash',
          },
        };
      } catch (_) {
        // Fall back to deterministic free ATS engine below
      }
    }

    const jdKeywords = extractKeywords(jobDescription, 12);
    const rawSkills = (personalDetails.skills || '')
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const skills = rawSkills.length ? rawSkills : jdKeywords.slice(0, 8);
    const experience = parseExperience(personalDetails.experience);
    const education = parseEducation(personalDetails.education);
    const projects = parseProjects(personalDetails.projects, skills);
    const focus = (skills.slice(0, 4).length ? skills.slice(0, 4) : jdKeywords.slice(0, 4)).join(', ');
    const roleTitle = experience[0]?.title || 'Software Engineer';

    const generated = {
      summary: `Results-oriented ${roleTitle} specializing in ${focus}. Proven experience designing scalable systems, optimizing user workflows, and shipping reliable software aligned with core role requirements.`,
      skills: skills.slice(0, 14),
      experience,
      education,
      projects,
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
