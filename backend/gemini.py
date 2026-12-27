import json
import os
import re
import requests
from dotenv import load_dotenv

load_dotenv()

GEMINI_MODELS = ("gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash")

STOPWORDS = {
    "about", "above", "across", "after", "against", "along", "also", "among",
    "and", "any", "are", "around", "because", "been", "before", "being",
    "between", "both", "build", "building", "but", "can", "company", "could",
    "create", "data", "degree", "design", "develop", "developer", "development",
    "does", "each", "engineer", "engineering", "experience", "for", "from",
    "good", "great", "have", "having", "help", "here", "high", "including",
    "into", "job", "just", "knowledge", "like", "looking", "make", "more",
    "most", "must", "need", "new", "not", "our", "out", "over", "own",
    "part", "people", "per", "platform", "position", "preferred", "product",
    "products", "projects", "required", "requirements", "responsibilities",
    "role", "should", "skills", "software", "solutions", "strong", "support",
    "system", "systems", "team", "teams", "tech", "technical", "that", "the",
    "their", "them", "then", "there", "these", "they", "this", "those",
    "through", "time", "tools", "under", "using", "very", "want", "well",
    "what", "when", "where", "which", "while", "who", "will", "with", "within",
    "work", "working", "would", "years", "you", "your",
}

KNOWN_TECH_TERMS = [
    "python", "javascript", "typescript", "react", "next.js", "node.js",
    "fastapi", "flask", "django", "streamlit", "java", "spring boot", "c++",
    "sql", "postgresql", "mysql", "mongodb", "redis", "docker", "kubernetes",
    "aws", "gcp", "azure", "ci/cd", "git", "github", "rest api", "graphql",
    "microservices", "tailwind", "html", "css", "machine learning", "deep learning",
    "nlp", "llm", "gemini", "rag", "pandas", "numpy", "scikit-learn",
    "pytorch", "tensorflow", "power bi", "tableau", "excel", "agile", "scrum",
    "testing", "pytest", "linux", "vercel", "render", "vite", "latex",
]


def _extract_jd_keywords(job_description: str, limit: int = 16):
    text = (job_description or "").lower()
    found = []
    seen = set()

    for term in KNOWN_TECH_TERMS:
        pattern = r"(?<![a-z0-9])" + re.escape(term) + r"(?![a-z0-9])"
        if re.search(pattern, text) and term not in seen:
            seen.add(term)
            found.append(term.upper() if term in {"sql", "aws", "gcp", "nlp", "llm", "rag", "css", "html"} else term.title())

    tokens = re.findall(r"[a-zA-Z][a-zA-Z0-9+.#/-]{2,}", text)
    freq = {}
    for tok in tokens:
        clean = tok.strip(".,;:()[]{}")
        if len(clean) >= 3 and clean not in STOPWORDS and clean not in seen:
            freq[clean] = freq.get(clean, 0) + 1

    for word, _ in sorted(freq.items(), key=lambda kv: (-kv[1], kv[0])):
        if len(found) >= limit:
            break
        seen.add(word)
        found.append(word.capitalize())

    return found[:limit]


def analyze_ats_match(job_description: str, resume_payload: dict, raw_details: dict):
    jd_keywords = _extract_jd_keywords(job_description, limit=14)
    corpus_parts = [
        resume_payload.get("summary", ""),
        " ".join(resume_payload.get("skills", [])),
        raw_details.get("skills", ""),
        raw_details.get("experience", ""),
        raw_details.get("projects", ""),
    ]
    for exp in resume_payload.get("experience", []):
        corpus_parts.append(exp.get("title", ""))
        corpus_parts.extend(exp.get("description", []))
    for proj in resume_payload.get("projects", []):
        corpus_parts.append(proj.get("name", ""))
        corpus_parts.append(proj.get("description", ""))
        corpus_parts.extend(proj.get("technologies", []))

    corpus = " ".join(str(p) for p in corpus_parts)
    contains_kw = lambda kw: bool(
        re.search(r"(?<![a-z0-9])" + re.escape(kw.lower()) + r"(?![a-z0-9])", corpus, flags=re.IGNORECASE)
    )
    matched = [kw for kw in jd_keywords if contains_kw(kw)]
    missing = [kw for kw in jd_keywords if not contains_kw(kw)]

    if not jd_keywords:
        score = 75
    else:
        ratio = len(matched) / len(jd_keywords)
        score = min(98, max(15, int(round(18 + ratio * 79))))

    return {
        "score": score,
        "matched_keywords": matched[:10],
        "missing_keywords": missing[:8],
        "total_keywords": len(jd_keywords),
    }


def _parse_json_response(content: str) -> dict:
    cleaned = (content or "").strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", cleaned)
        if match:
            return json.loads(match.group(0))
        raise


def _parse_experience_block(text: str):
    entries = []
    blocks = [b.strip() for b in re.split(r"\n\s*\n", (text or "").strip()) if b.strip()]
    if not blocks:
        return [
            {
                "title": "Software Developer",
                "company": "Project & Product Engineering",
                "duration": "Recent",
                "description": [
                    "Designed and shipped scalable full-stack web applications with clean REST APIs.",
                    "Collaborated across product and engineering teams to improve latency and reliability.",
                ],
            }
        ]

    for block in blocks:
        lines = [ln.strip() for ln in block.splitlines() if ln.strip()]
        header = lines[0]
        parts = [p.strip() for p in header.split("|")]
        title = parts[0] if parts else header
        company = parts[1] if len(parts) > 1 else "Technology Organization"
        duration = parts[2] if len(parts) > 2 else "Present"
        bullets = [ln.lstrip("-•* ").strip() for ln in lines[1:] if ln.lstrip("-•* ").strip()]
        if not bullets:
            bullets = [
                f"Delivered production solutions as {title} at {company}.",
                "Improved code maintainability, performance, and cross-functional delivery velocity.",
            ]
        entries.append(
            {
                "title": title,
                "company": company,
                "duration": duration,
                "description": bullets,
            }
        )
    return entries


def _parse_education_block(text: str):
    items = []
    for line in (text or "").splitlines():
        clean = line.strip()
        if not clean:
            continue
        parts = [p.strip() for p in clean.split("|")]
        items.append(
            {
                "degree": parts[0],
                "institution": parts[1] if len(parts) > 1 else "University",
                "year": parts[2] if len(parts) > 2 else "",
            }
        )
    return items


def _parse_projects_block(text: str, default_skills):
    projects = []
    for line in (text or "").splitlines():
        clean = line.strip()
        if not clean:
            continue
        parts = [p.strip() for p in clean.split("|")]
        tech_raw = parts[2] if len(parts) > 2 else ""
        techs = [t.strip() for t in re.split(r"[,/]", tech_raw) if t.strip()] or default_skills[:3]
        projects.append(
            {
                "name": parts[0],
                "description": parts[1] if len(parts) > 1 else f"Built and deployed {parts[0]} with modern engineering practices.",
                "technologies": techs,
            }
        )
    return projects


class GeminiResumeGenerator:
    def __init__(self):
        self.env_api_key = (os.getenv("GEMINI_API_KEY") or "").strip()

    def _call_gemini_rest(self, prompt: str, api_key: str) -> dict:
        last_error = None
        for model in GEMINI_MODELS:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {
                    "temperature": 0.4,
                    "responseMimeType": "application/json",
                },
            }
            try:
                resp = requests.post(
                    url,
                    json=payload,
                    headers={"x-goog-api-key": api_key},
                    timeout=25,
                )
                if resp.status_code == 200:
                    body = resp.json()
                    text = body["candidates"][0]["content"]["parts"][0]["text"]
                    return _parse_json_response(text)
                last_error = f"{model}: HTTP {resp.status_code}"
            except Exception as exc:
                last_error = f"{model}: {exc}"
        raise RuntimeError(last_error or "Gemini API unavailable")

    def _build_local_ats_resume(self, job_description: str, personal_details: dict) -> dict:
        jd_keywords = _extract_jd_keywords(job_description, limit=12)
        raw_skills = [
            s.strip()
            for s in re.split(r"[,;\n]+", personal_details.get("skills", ""))
            if s.strip()
        ]
        skills = raw_skills or jd_keywords[:8] or ["Python", "React", "REST APIs", "SQL"]

        # Elevate JD-matching skills first for ATS ranking
        jd_lower = {k.lower() for k in jd_keywords}
        skills_sorted = sorted(skills, key=lambda s: (0 if s.lower() in jd_lower else 1, s.lower()))

        experience = _parse_experience_block(personal_details.get("experience", ""))
        education = _parse_education_block(personal_details.get("education", ""))
        projects = _parse_projects_block(personal_details.get("projects", ""), skills_sorted)

        top_focus = ", ".join((skills_sorted[:4] or jd_keywords[:4]))
        target_role = experience[0]["title"] if experience else "Software Engineer"
        matched_hint = ", ".join([k for k in jd_keywords if k.lower() in " ".join(skills_sorted).lower()][:3]) or top_focus

        summary = (
            f"Results-driven {target_role} with hands-on expertise in {top_focus}. "
            f"Proven track record building reliable, scalable applications tailored to core requirements "
            f"including {matched_hint}, with strong focus on clean architecture and measurable impact."
        )

        return {
            "summary": summary,
            "skills": skills_sorted[:35],
            "experience": experience,
            "education": education,
            "projects": projects,
        }

    def generate_resume_content(self, job_description, personal_details, api_key_override=None):
        """Generate ATS-optimized resume content via Gemini REST API with free local ATS fallback."""
        api_key = (api_key_override or self.env_api_key or "").strip()
        prompt = f"""
Create an ATS-optimized, metric-focused resume based on the Job Description and Candidate Details below.

Job Description:
{job_description}

Candidate Details:
{json.dumps(personal_details, indent=2)}

Return ONLY valid JSON with this exact schema:
{{
  "summary": "2-3 sentence tailored professional summary incorporating job keywords naturally",
  "skills": ["skill1", "skill2", "skill3"],
  "experience": [
    {{
      "title": "Job Title",
      "company": "Company Name",
      "duration": "Start - End",
      "description": ["Action-verb achievement 1", "Action-verb achievement 2"]
    }}
  ],
  "education": [
    {{
      "degree": "Degree Name",
      "institution": "Institution Name",
      "year": "Year"
    }}
  ],
  "projects": [
    {{
      "name": "Project Name",
      "description": "Concise impact-focused description with relevant technologies",
      "technologies": ["tech1", "tech2"]
    }}
  ]
}}
"""
        source = "ATS Smart Engine (Free Mode)"
        data = None
        if api_key and not api_key.startswith("your_"):
            try:
                data = self._call_gemini_rest(prompt, api_key)
                source = "Gemini AI"
            except Exception:
                data = None

        if data is None:
            data = self._build_local_ats_resume(job_description, personal_details)

        ats = analyze_ats_match(job_description, data, personal_details)
        ats["source"] = source
        data["ats_analysis"] = ats
        return data
