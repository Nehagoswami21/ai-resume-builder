import html
import os
import shutil
import subprocess
import tempfile
from jinja2 import Environment, FileSystemLoader

try:
    from fpdf import FPDF
except ImportError:
    FPDF = None


def tex_escape(value) -> str:
    text = str(value or "")
    replacements = [
        ("\\", r"\textbackslash{}"),
        ("&", r"\&"),
        ("%", r"\%"),
        ("$", r"\$"),
        ("#", r"\#"),
        ("_", r"\_"),
        ("{", r"\{"),
        ("}", r"\}"),
        ("~", r"\textasciitilde{}"),
        ("^", r"\textasciicircum{}"),
    ]
    for old, new in replacements:
        text = text.replace(old, new)
    return text


def _pdf_safe_text(value: str) -> str:
    text = str(value or "")
    swaps = {
        "•": "-",
        "—": "-",
        "–": "-",
        "’": "'",
        "‘": "'",
        "“": '"',
        "”": '"',
        "…": "...",
    }
    for k, v in swaps.items():
        text = text.replace(k, v)
    return text.encode("latin-1", "replace").decode("latin-1")


class LaTeXEngine:
    def __init__(self):
        self.template_dir = os.path.join(os.path.dirname(__file__), "templates")
        self.env = Environment(loader=FileSystemLoader(self.template_dir))
        self.env.filters["tex"] = tex_escape

    def generate_latex_source(self, resume_data: dict, personal_details: dict) -> str:
        template = self.env.get_template("resume.tex.j2")
        template_data = {**personal_details, **resume_data}
        return template.render(template_data)

    def _build_fpdf(self, resume_data: dict, personal_details: dict) -> bytes:
        pdf = FPDF()
        pdf.set_auto_page_break(auto=True, margin=14)
        pdf.add_page()

        # Header
        pdf.set_font("Helvetica", "B", 18)
        pdf.set_text_color(15, 23, 42)
        pdf.cell(0, 9, _pdf_safe_text(personal_details.get("name", "Candidate")), ln=True, align="C")

        contact_parts = [
            personal_details.get("email", ""),
            personal_details.get("phone", ""),
            personal_details.get("location", ""),
            personal_details.get("linkedin", ""),
        ]
        contact_line = " | ".join(p.strip() for p in contact_parts if p and p.strip())
        pdf.set_font("Helvetica", "", 9.5)
        pdf.set_text_color(71, 85, 105)
        pdf.multi_cell(0, 5, _pdf_safe_text(contact_line), align="C")
        pdf.ln(3)

        def section_heading(title: str):
            pdf.set_font("Helvetica", "B", 11.5)
            pdf.set_text_color(30, 64, 175)
            pdf.cell(0, 7, _pdf_safe_text(title.upper()), ln=True)
            y = pdf.get_y()
            pdf.set_draw_color(148, 163, 184)
            pdf.line(10, y, 200, y)
            pdf.ln(2.5)

        if resume_data.get("summary"):
            section_heading("Professional Summary")
            pdf.set_font("Helvetica", "", 10)
            pdf.set_text_color(30, 41, 59)
            pdf.multi_cell(0, 5, _pdf_safe_text(resume_data["summary"]))
            pdf.ln(3)

        if resume_data.get("skills"):
            section_heading("Technical Skills")
            pdf.set_font("Helvetica", "", 10)
            pdf.set_text_color(30, 41, 59)
            pdf.multi_cell(0, 5, _pdf_safe_text(", ".join(resume_data["skills"])))
            pdf.ln(3)

        if resume_data.get("experience"):
            section_heading("Professional Experience")
            for exp in resume_data["experience"]:
                pdf.set_font("Helvetica", "B", 10.5)
                pdf.set_text_color(15, 23, 42)
                role_line = f"{exp.get('title', '')} - {exp.get('company', '')}"
                pdf.cell(0, 5.5, _pdf_safe_text(role_line), ln=True)
                if exp.get("duration"):
                    pdf.set_font("Helvetica", "I", 9)
                    pdf.set_text_color(100, 116, 139)
                    pdf.cell(0, 4.5, _pdf_safe_text(exp["duration"]), ln=True)
                pdf.set_font("Helvetica", "", 9.5)
                pdf.set_text_color(30, 41, 59)
                for desc in exp.get("description", []):
                    pdf.multi_cell(0, 4.8, _pdf_safe_text(f"- {desc}"))
                pdf.ln(2)

        if resume_data.get("projects"):
            section_heading("Projects")
            for proj in resume_data["projects"]:
                pdf.set_font("Helvetica", "B", 10)
                pdf.set_text_color(15, 23, 42)
                pdf.cell(0, 5.5, _pdf_safe_text(proj.get("name", "")), ln=True)
                pdf.set_font("Helvetica", "", 9.5)
                pdf.set_text_color(30, 41, 59)
                pdf.multi_cell(0, 4.8, _pdf_safe_text(proj.get("description", "")))
                techs = proj.get("technologies") or []
                if techs:
                    pdf.set_font("Helvetica", "I", 9)
                    pdf.set_text_color(71, 85, 105)
                    pdf.multi_cell(0, 4.5, _pdf_safe_text(f"Technologies: {', '.join(techs)}"))
                pdf.ln(2)

        if resume_data.get("education"):
            section_heading("Education")
            for edu in resume_data["education"]:
                pdf.set_font("Helvetica", "B", 10)
                pdf.set_text_color(15, 23, 42)
                pdf.cell(0, 5.5, _pdf_safe_text(edu.get("degree", "")), ln=True)
                pdf.set_font("Helvetica", "", 9.5)
                pdf.set_text_color(71, 85, 105)
                inst = f"{edu.get('institution', '')} - {edu.get('year', '')}".strip(" -")
                pdf.cell(0, 4.8, _pdf_safe_text(inst), ln=True)
                pdf.ln(1.5)

        output = pdf.output(dest="S")
        return bytes(output) if isinstance(output, (bytes, bytearray)) else output.encode("latin-1")

    def generate_pdf(self, resume_data: dict, personal_details: dict) -> bytes:
        """Generate PDF using pdflatex when installed, otherwise pure-Python FPDF2."""
        if shutil.which("pdflatex"):
            try:
                latex_content = self.generate_latex_source(resume_data, personal_details)
                with tempfile.TemporaryDirectory() as temp_dir:
                    tex_file = os.path.join(temp_dir, "resume.tex")
                    pdf_file = os.path.join(temp_dir, "resume.pdf")
                    with open(tex_file, "w", encoding="utf-8") as f:
                        f.write(latex_content)
                    result = subprocess.run(
                        ["pdflatex", "-interaction=nonstopmode", "-output-directory", temp_dir, tex_file],
                        capture_output=True,
                        text=True,
                        timeout=25,
                    )
                    if result.returncode == 0 and os.path.exists(pdf_file):
                        with open(pdf_file, "rb") as f:
                            return f.read()
            except Exception:
                pass

        if FPDF is not None:
            return self._build_fpdf(resume_data, personal_details)

        raise RuntimeError("No PDF engine installed (install fpdf2 or pdflatex).")

    def generate_preview_html(self, resume_data: dict, personal_details: dict, template_style: str = "Modern Executive") -> str:
        esc = lambda v: html.escape(str(v or ""))

        accent = "#1d4ed8"
        font_stack = "'Inter', 'Segoe UI', system-ui, sans-serif"
        if template_style == "Classic LaTeX":
            accent = "#1e3a8a"
            font_stack = "'Georgia', 'Times New Roman', serif"
        elif template_style == "Minimal Tech":
            accent = "#0f766e"
            font_stack = "'Inter', 'Segoe UI', system-ui, sans-serif"

        contact_items = [
            esc(personal_details.get("email")),
            esc(personal_details.get("phone")),
            esc(personal_details.get("location")),
        ]
        contact_line = " &bull; ".join(c for c in contact_items if c)
        linkedin = esc(personal_details.get("linkedin"))

        skills_html = "".join(
            f"<span style='display:inline-block;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:6px;padding:3px 9px;margin:2px 4px 2px 0;font-size:12px;color:#0f172a;'>{esc(s)}</span>"
            for s in resume_data.get("skills", [])
        )

        exp_html = ""
        for exp in resume_data.get("experience", []):
            bullets = "".join(f"<li style='margin-bottom:4px;'>{esc(b)}</li>" for b in exp.get("description", []))
            exp_html += (
                f"<div style='margin-bottom:12px;'>"
                f"<div style='display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:6px;'>"
                f"<strong style='font-size:14px;color:#0f172a;'>{esc(exp.get('title'))} &mdash; {esc(exp.get('company'))}</strong>"
                f"<span style='font-size:12px;color:#64748b;font-style:italic;'>{esc(exp.get('duration'))}</span>"
                f"</div>"
                f"<ul style='margin:5px 0 0 18px;padding:0;font-size:13px;color:#334155;'>{bullets}</ul>"
                f"</div>"
            )

        proj_html = ""
        for proj in resume_data.get("projects", []):
            techs = ", ".join(esc(t) for t in proj.get("technologies", []))
            proj_html += (
                f"<div style='margin-bottom:10px;'>"
                f"<strong style='font-size:13.5px;color:#0f172a;'>{esc(proj.get('name'))}</strong>"
                f"<p style='margin:3px 0;font-size:13px;color:#334155;'>{esc(proj.get('description'))}</p>"
                + (f"<p style='margin:0;font-size:12px;color:#475569;'><strong>Stack:</strong> {techs}</p>" if techs else "")
                + "</div>"
            )

        edu_html = ""
        for edu in resume_data.get("education", []):
            year = esc(edu.get("year"))
            edu_html += (
                f"<div style='margin-bottom:6px;display:flex;justify-content:space-between;flex-wrap:wrap;'>"
                f"<span><strong style='color:#0f172a;font-size:13.5px;'>{esc(edu.get('degree'))}</strong> &mdash; <span style='color:#334155;font-size:13px;'>{esc(edu.get('institution'))}</span></span>"
                f"<span style='color:#64748b;font-size:12px;'>{year}</span>"
                f"</div>"
            )

        section_title = lambda label: (
            f"<h2 style='font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;"
            f"color:{accent};border-bottom:1.5px solid {accent};padding-bottom:3px;margin:16px 0 8px 0;'>{label}</h2>"
        )

        return f"""
        <div style="background:#ffffff;color:#0f172a;border-radius:14px;padding:28px 30px;font-family:{font_stack};line-height:1.5;box-shadow:0 20px 50px -15px rgba(0,0,0,0.65);">
          <div style="text-align:center;border-bottom:1px solid #e2e8f0;padding-bottom:14px;margin-bottom:14px;">
            <h1 style="margin:0;font-size:24px;font-weight:800;color:#0f172a;letter-spacing:-0.02em;">{esc(personal_details.get('name'))}</h1>
            <p style="margin:5px 0 0 0;font-size:12.5px;color:#475569;">{contact_line}</p>
            {f"<p style='margin:3px 0 0 0;font-size:12.5px;color:{accent};'>{linkedin}</p>" if linkedin else ""}
          </div>
          {section_title("Professional Summary") + f"<p style='font-size:13px;color:#334155;margin:0;'>{esc(resume_data.get('summary'))}</p>" if resume_data.get("summary") else ""}
          {section_title("Technical Skills") + f"<div>{skills_html}</div>" if skills_html else ""}
          {section_title("Professional Experience") + exp_html if exp_html else ""}
          {section_title("Projects") + proj_html if proj_html else ""}
          {section_title("Education") + edu_html if edu_html else ""}
        </div>
        """
