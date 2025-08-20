import React, { useEffect, useState } from "react";
import { generateDocs } from "./api"; // uses your backend or local fallback
import "./styles.css";
import { marked } from "marked";
import html2pdf from "html2pdf.js";
import DOMPurify from "dompurify"; // if you installed it

// Convert markdown -> safe HTML string
function mdToHtml(md = "") {
  const raw = marked.parse(md ?? "", { breaks: true });
  return DOMPurify.sanitize(raw);
}

// Build a styled A4 page for PDF
function buildPdfPage({ title, name, contact, htmlSections }) {
  const wrap = document.createElement("div");
  wrap.className = "pdf-root";
  wrap.innerHTML = `
    <header class="pdf-header">
      <div class="pdf-name">${name || "Candidate"}</div>
      ${
        contact
          ? `<div class="pdf-contact">${contact}</div>`
          : ""
      }
    </header>
    ${htmlSections
      .map(({ heading, html }) => `
        <section class="pdf-sec">
          <h2>${heading}</h2>
          <hr/>
          <div class="pdf-body">${html}</div>
        </section>
      `).join("")}
  `;
  return wrap;
}

// Download a DOM node as PDF (A4 portrait)
async function downloadPdf(node, filename) {
  const opt = {
    margin:       [10, 10, 10, 10],    // mm
    filename,
    image:        { type: "jpeg", quality: 0.98 },
    html2canvas:  { scale: 2, useCORS: true },
    jsPDF:        { unit: "mm", format: "a4", orientation: "portrait" },
    pagebreak:    { mode: ["css", "legacy"] },
  };
  await html2pdf().set(opt).from(node).save();
}

/* Small theme hook: persists to localStorage and sets <html data-theme="..."> */
function useTheme() {
  const getInitial = () => {
    const saved = localStorage.getItem("jm-theme");
    if (saved) return saved;
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    return prefersDark ? "dark" : "light"; // default
  };
  const [theme, setTheme] = useState(getInitial);
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("jm-theme", theme);
  }, [theme]);
  return [theme, setTheme];
}

export default function App() {
  // Inputs
  const [job, setJob] = useState("");
  const [name, setName] = useState("");
  const [summary, setSummary] = useState("");
  const [skills, setSkills] = useState("");
  const [experiences, setExperiences] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [linkedin, setLinkedin] = useState("");

  // Outputs
  const [resume, setResume] = useState("");
  const [cover, setCover] = useState("");
  const [loading, setLoading] = useState(false);

  // Theme
  const [theme, setTheme] = useTheme();

  async function onGenerate() {
    setLoading(true);
    try {
      // Parse skills and experiences from free text
      const skillList = skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const expList = experiences
        .split(/\n\s*\n/) // blank line separates blocks
        .map((block) => {
          const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
          const [role = "", company = "", period = "", ...rest] = lines;
          const bullets = rest.map((b) => b.replace(/^-+\s*/, "")).filter(Boolean);
          return { role, company, period, bullets };
        })
        .filter((e) => e.role || e.company || e.bullets?.length);

      const profile = {
        name,
        summary,
        skills: skillList,
        experiences: expList,
        email,
        phone,
        linkedin,
      };

      const body = { job: { raw_text: job }, profile, style: "professional" };
      const out = await generateDocs(body);
      setResume(out.resume_md || "");
      setCover(out.cover_md || "");
    } catch (e) {
      alert(`Oops: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="wrap">
      {/* Top bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
        <div>
          <h1>JobMatchAI</h1>
          <p className="lead">Generate tailored ATS-friendly résumé and cover letter for any job description.</p>
        </div>

        {/* Theme switcher */}
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <label htmlFor="theme" style={{ fontSize: 12, opacity: 0.85 }}>Theme</label>
          <select
            id="theme"
            className="input"
            style={{ width: 180, height: 36 }}
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="black">Black (AMOLED)</option>
          </select>
        </div>
      </div>

      {/* Inputs */}
      <div className="row">
        <div className="card">
          <label>Job Description</label>
          <textarea
            className="textarea"
            placeholder="Paste the job description here…"
            value={job}
            onChange={(e) => setJob(e.target.value)}
          />
        </div>

        <div className="card">
          <div className="row" style={{ gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label>Name</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" />
            </div>
            <div>
              <label>Email</label>
              <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" />
            </div>
            <div>
              <label>Phone</label>
              <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (555) 123-4567" />
            </div>
            <div>
              <label>LinkedIn</label>
              <input className="input" value={linkedin} onChange={(e) => setLinkedin(e.target.value)} placeholder="https://linkedin.com/in/you" />
            </div>
          </div>

          <label style={{ marginTop: 8 }}>Professional Summary</label>
          <textarea
            className="textarea"
            placeholder="2–3 lines about your value proposition…"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />

          <label>Skills (comma-separated)</label>
          <input
            className="input"
            placeholder="e.g., React, TypeScript, SOC 2, ISO 27001"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
          />

          <label>Experience blocks (one per section)</label>
          <textarea
            className="textarea"
            placeholder={`Role
Company
Period
- achievement with metric
- achievement with metric

Role
Company
Period
- another bullet
- another bullet`}
            value={experiences}
            onChange={(e) => setExperiences(e.target.value)}
          />

          <div className="actions">
            <button className="btn" onClick={onGenerate} disabled={loading || !job.trim()}>
              {loading ? "Generating…" : "Generate"}
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setResume("");
                setCover("");
              }}
            >
              Clear Output
            </button>
          </div>
        </div>
      </div>

      {/* Outputs */}
      <div className="panels">
        <div className="panel">
          <h2>Résumé (Markdown)</h2>
          <pre className="paper">{resume}</pre>
        </div>
        <div className="panel">
          <h2>Cover Letter (Markdown)</h2>
          <pre className="paper">{cover}</pre>
        </div>
      </div>
    </div>
  );
}
