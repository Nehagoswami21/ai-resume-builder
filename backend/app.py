import json
import streamlit as st
from gemini import GeminiResumeGenerator
from latex_engine import LaTeXEngine

st.set_page_config(
    page_title="ResuLLMe - AI Resume Studio",
    page_icon="⚡",
    layout="wide",
)

SAMPLE_PRESETS = {
    "Full-Stack Engineer": {
        "name": "Neha Goswami",
        "email": "neha.goswami@example.com",
        "phone": "+91-98765-43210",
        "location": "Pune, India",
        "linkedin": "linkedin.com/in/nehagoswami21",
        "experience": (
            "Full-Stack Software Engineer | TechNova Labs | 2024 - Present\n"
            "- Built high-throughput React and FastAPI microservices serving 25K+ monthly active users.\n"
            "- Reduced average REST API latency by 38% via PostgreSQL indexing and Redis caching.\n"
            "- Automated CI/CD deployments to Vercel and Render with zero-downtime release pipelines."
        ),
        "education": "B.Tech in Computer Science | Savitribai Phule Pune University | 2024",
        "skills": "Python, FastAPI, React, TypeScript, PostgreSQL, Docker, Tailwind CSS, Git, REST APIs",
        "projects": (
            "CogniSuite AI Studio | Multi-tool workspace integrating Gemini API for synthetic data and code analysis | React, FastAPI, Gemini API\n"
            "Customer Support Portal | Real-time ticket triage dashboard with AI draft replies and role-based auth | React, SQLAlchemy, FastAPI"
        ),
        "job_description": (
            "We are hiring a Full-Stack Software Engineer proficient in Python, React, TypeScript, FastAPI or Flask, "
            "PostgreSQL, Docker, and REST APIs. Responsibilities include building scalable web applications, optimizing "
            "database performance, collaborating across product teams, and shipping reliable CI/CD deployments."
        ),
    },
    "AI / ML Engineer": {
        "name": "Aarav Sharma",
        "email": "aarav.sharma@example.com",
        "phone": "+91-98111-22334",
        "location": "Bengaluru, India",
        "linkedin": "linkedin.com/in/aarav-ml",
        "experience": (
            "AI Engineer | NeuralCraft Systems | 2023 - Present\n"
            "- Designed RAG pipelines using Python, embeddings, and Gemini LLMs cutting support lookup time by 52%.\n"
            "- Deployed FastAPI inference microservices with structured JSON evaluation harnesses."
        ),
        "education": "B.E. in Artificial Intelligence & Data Science | BMS College | 2023",
        "skills": "Python, LLM, Gemini, RAG, FastAPI, PyTorch, Pandas, NumPy, Docker, SQL",
        "projects": (
            "ResuLLMe ATS Engine | Automated resume tailoring pipeline with keyword extraction and PDF generation | Python, Gemini, Streamlit"
        ),
        "job_description": (
            "Looking for an AI/ML Engineer experienced with Python, LLM orchestration, RAG pipelines, Gemini API, "
            "FastAPI microservices, Docker, and automated evaluation metrics."
        ),
    },
    "Data Analyst": {
        "name": "Riya Kulkarni",
        "email": "riya.kulkarni@example.com",
        "phone": "+91-97654-11223",
        "location": "Mumbai, India",
        "linkedin": "linkedin.com/in/riyakulkarni",
        "experience": (
            "Data Analyst | MetricPulse Commerce | 2024 - Present\n"
            "- Authored automated SQL & Python ETL pipelines tracking retention cohorts across 120K+ orders.\n"
            "- Built executive KPI dashboards in Power BI improving inventory forecasting accuracy by 19%."
        ),
        "education": "B.Sc. in Statistics & Data Analytics | Mumbai University | 2024",
        "skills": "SQL, Python, Pandas, Power BI, Excel, PostgreSQL, Tableau, A/B Testing",
        "projects": (
            "Revenue Cohort Tracker | Automated retention & churn scorecard with anomaly alerts | SQL, Python, Power BI"
        ),
        "job_description": (
            "Seeking a Data Analyst fluent in SQL, Python, Pandas, Excel, and Power BI or Tableau to build cohort analytics, "
            "automated reporting pipelines, and actionable business intelligence dashboards."
        ),
    },
}

SPATIAL_CSS = """
<style>
  .stApp {
    background: radial-gradient(circle at 75% 15%, rgba(29, 78, 216, 0.24), transparent 45%),
                radial-gradient(circle at 18% 82%, rgba(14, 165, 233, 0.16), transparent 42%),
                linear-gradient(160deg, #090d16 0%, #0f1626 55%, #0a1120 100%) !important;
    color: #e2e8f0 !important;
  }
  [data-testid="stSidebar"] {
    background: rgba(10, 15, 28, 0.85) !important;
    border-right: 1px solid rgba(255, 255, 255, 0.1) !important;
  }
  [data-testid="stSidebar"] * {
    color: #e2e8f0;
  }
  .glass-banner {
    background: rgba(15, 23, 42, 0.5);
    backdrop-filter: blur(18px);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 16px;
    padding: 18px 22px;
    margin-bottom: 18px;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 18px 42px -12px rgba(0, 0, 0, 0.55);
  }
  .ats-card {
    background: rgba(15, 23, 42, 0.55);
    border: 1px solid rgba(56, 189, 248, 0.35);
    border-radius: 14px;
    padding: 16px 18px;
    margin-bottom: 16px;
  }
  .kw-pill {
    display: inline-block;
    padding: 3px 9px;
    margin: 2px 4px 2px 0;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
  }
  .kw-match {
    background: rgba(16, 185, 129, 0.16);
    border: 1px solid rgba(52, 211, 153, 0.4);
    color: #6ee7b7;
  }
  .kw-miss {
    background: rgba(245, 158, 11, 0.16);
    border: 1px solid rgba(251, 191, 36, 0.4);
    color: #fcd34d;
  }
  div.stButton > button[kind="primary"] {
    background: linear-gradient(90deg, #0ea5e9, #3b82f6, #4f46e5) !important;
    border: 1px solid rgba(255, 255, 255, 0.22) !important;
    color: #ffffff !important;
    font-weight: 600 !important;
    border-radius: 12px !important;
    box-shadow: 0 6px 22px -4px rgba(56, 189, 248, 0.55) !important;
  }
  div.stDownloadButton > button {
    border-radius: 10px !important;
    border: 1px solid rgba(56, 189, 248, 0.4) !important;
    background: rgba(15, 23, 42, 0.7) !important;
    color: #e0f2fe !important;
    font-weight: 600 !important;
  }
  input, textarea, select {
    background-color: rgba(15, 23, 42, 0.75) !important;
    color: #f8fafc !important;
  }
</style>
"""


@st.cache_resource
def init_components():
    return GeminiResumeGenerator(), LaTeXEngine()


def _apply_preset(preset_name: str):
    preset = SAMPLE_PRESETS[preset_name]
    for field, val in preset.items():
        st.session_state[f"field_{field}"] = val


def main():
    st.markdown(SPATIAL_CSS, unsafe_allow_html=True)
    gemini_gen, latex_engine = init_components()

    # Initialize default empty state keys once
    defaults = {
        "name": "", "email": "", "phone": "", "location": "", "linkedin": "",
        "experience": "", "education": "", "skills": "", "projects": "",
        "job_description": "",
    }
    for k, v in defaults.items():
        st.session_state.setdefault(f"field_{k}", v)

    st.markdown(
        """
        <div class="glass-banner">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div>
              <div style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">
                ⚡ ResuLLMe — Spatial AI Resume Studio
              </div>
              <div style="font-size:13px;color:#94a3b8;margin-top:2px;">
                ATS Keyword Scoring • Smart Resume Tailoring • Instant PDF &amp; LaTeX Export
              </div>
            </div>
            <div style="font-size:12px;font-weight:600;color:#7dd3fc;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.35);padding:5px 12px;border-radius:999px;">
              Free Tier Ready • PDF + .tex Export
            </div>
          </div>
        </div>
        """,
        unsafe_allow_html=True,
    )

    with st.sidebar:
        st.markdown("### ⚡ Quick Demo Presets")
        p1, p2, p3 = st.columns(3)
        if p1.button("Full-Stack", use_container_width=True):
            _apply_preset("Full-Stack Engineer")
            st.rerun()
        if p2.button("AI / ML", use_container_width=True):
            _apply_preset("AI / ML Engineer")
            st.rerun()
        if p3.button("Data", use_container_width=True):
            _apply_preset("Data Analyst")
            st.rerun()

        st.markdown("---")
        st.markdown("### Candidate Details")
        name = st.text_input("Full Name *", key="field_name", placeholder="Neha Goswami")
        email = st.text_input("Email *", key="field_email", placeholder="neha@example.com")
        phone = st.text_input("Phone *", key="field_phone", placeholder="+91-98765-43210")
        location = st.text_input("Location", key="field_location", placeholder="Pune, India")
        linkedin = st.text_input("LinkedIn", key="field_linkedin", placeholder="linkedin.com/in/nehagoswami21")

        st.markdown("### Background")
        experience = st.text_area(
            "Work Experience",
            key="field_experience",
            placeholder="Job Title | Company | Duration\n- Achievement 1...",
            height=110,
        )
        skills = st.text_area(
            "Skills (comma separated)",
            key="field_skills",
            placeholder="Python, FastAPI, React, PostgreSQL...",
            height=68,
        )
        education = st.text_area(
            "Education",
            key="field_education",
            placeholder="Degree | University | Year",
            height=68,
        )
        projects = st.text_area(
            "Projects",
            key="field_projects",
            placeholder="Project Name | Impact summary | Tech1, Tech2",
            height=95,
        )

        with st.expander("Optional Gemini API Key"):
            custom_gemini_key = st.text_input(
                "Gemini API Key (leave blank for free built-in ATS mode)",
                type="password",
                placeholder="AIza...",
            )

    col_left, col_right = st.columns([1, 1.25], gap="large")

    with col_left:
        st.markdown("#### Target Role & Job Description")
        template_style = st.selectbox(
            "Resume Template",
            ["Modern Executive", "Classic LaTeX", "Minimal Tech"],
        )
        job_description = st.text_area(
            "Paste Job Description *",
            key="field_job_description",
            height=290,
            placeholder="Paste the complete job description here...",
        )

        if st.button("🚀 Generate Tailored Resume", type="primary", use_container_width=True):
            if not all([name.strip(), email.strip(), phone.strip(), job_description.strip()]):
                st.error("Please fill in Full Name, Email, Phone, and Job Description (*).")
            else:
                personal_details = {
                    "name": name.strip(),
                    "email": email.strip(),
                    "phone": phone.strip(),
                    "location": location.strip(),
                    "linkedin": linkedin.strip(),
                    "experience": experience.strip(),
                    "education": education.strip(),
                    "skills": skills.strip(),
                    "projects": projects.strip(),
                }
                with st.spinner("Tailoring resume & analyzing ATS match..."):
                    resume_data = gemini_gen.generate_resume_content(
                        job_description,
                        personal_details,
                        api_key_override=custom_gemini_key,
                    )
                    st.session_state.resume_data = resume_data
                    st.session_state.personal_details = personal_details
                st.success(f"Generated via {resume_data.get('ats_analysis', {}).get('source', 'ATS Engine')}!")

    with col_right:
        st.markdown("#### Live Preview & ATS Intelligence")
        if "resume_data" in st.session_state:
            data = st.session_state.resume_data
            details = st.session_state.personal_details
            ats = data.get("ats_analysis", {})
            score = ats.get("score", 80)

            matched_html = "".join(
                f"<span class='kw-pill kw-match'>✓ {kw}</span>" for kw in ats.get("matched_keywords", [])
            )
            missing_html = "".join(
                f"<span class='kw-pill kw-miss'>+ {kw}</span>" for kw in ats.get("missing_keywords", [])
            )

            st.markdown(
                f"""
                <div class="ats-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <span style="font-size:13px;font-weight:700;color:#ffffff;">ATS Compatibility Score</span>
                    <span style="font-size:20px;font-weight:800;color:#38bdf8;">{score}%</span>
                  </div>
                  <div style="height:8px;background:rgba(255,255,255,0.1);border-radius:999px;overflow:hidden;margin-bottom:10px;">
                    <div style="height:100%;width:{score}%;background:linear-gradient(90deg,#38bdf8,#6366f1,#10b981);"></div>
                  </div>
                  <div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">Matched Keywords:</div>
                  <div>{matched_html or "<span style='font-size:11px;color:#cbd5e1;'>Add skills matching the JD</span>"}</div>
                  {f"<div style='font-size:11px;color:#94a3b8;margin-top:8px;margin-bottom:4px;'>Consider Adding:</div><div>{missing_html}</div>" if missing_html else ""}
                </div>
                """,
                unsafe_allow_html=True,
            )

            dl1, dl2 = st.columns(2)
            try:
                pdf_bytes = latex_engine.generate_pdf(data, details)
                dl1.download_button(
                    "📥 Download PDF",
                    data=pdf_bytes,
                    file_name=f"{details['name'].lower().replace(' ', '_')}_resume.pdf",
                    mime="application/pdf",
                    use_container_width=True,
                )
            except Exception as exc:
                dl1.error(f"PDF export unavailable: {exc}")

            tex_source = latex_engine.generate_latex_source(data, details)
            dl2.download_button(
                "📄 Download LaTeX (.tex)",
                data=tex_source,
                file_name=f"{details['name'].lower().replace(' ', '_')}_resume.tex",
                mime="application/x-tex",
                use_container_width=True,
            )

            tab_preview, tab_tex, tab_json = st.tabs(["Visual Preview", "LaTeX Source", "JSON"])
            with tab_preview:
                html_preview = latex_engine.generate_preview_html(data, details, template_style=template_style)
                st.markdown(html_preview, unsafe_allow_html=True)
            with tab_tex:
                st.code(tex_source, language="latex")
            with tab_json:
                st.code(json.dumps(data, indent=2), language="json")
        else:
            st.markdown(
                """
                <div class="glass-banner" style="text-align:center;padding:56px 24px;">
                  <div style="font-size:16px;font-weight:700;color:#ffffff;margin-bottom:6px;">
                    Your tailored ATS resume &amp; match scorecard will appear here
                  </div>
                  <div style="font-size:13px;color:#94a3b8;">
                    Click a <strong>Quick Demo Preset</strong> in the left sidebar or paste your own details &amp; job description, then press <strong>Generate Tailored Resume</strong>.
                  </div>
                </div>
                """,
                unsafe_allow_html=True,
            )


if __name__ == "__main__":
    main()
