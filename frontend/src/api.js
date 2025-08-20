// src/api.js — try backend first, fallback to a local high-quality template

function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

// ---------- helpers for local fallback ----------
const stop = new Set(["the","and","for","with","from","that","this","have","has","are","was","were","will","your","you","our","their","a","an","to","of","in","on","as","by","at","or","be","is","it","we","i"]);
const norm = s => (s||"").toLowerCase().replace(/[^a-z0-9+#.\- ]/g,"").trim();

function extractCompany(jobText){
  const lines = (jobText||"").split(/\n+/);
  for (const ln of lines){
    const m = ln.match(/\b(at|@)\s*([A-Z][A-Za-z0-9&.\- ]{1,40})/);
    if (m) return m[2].trim();
  }
  const m2 = (jobText||"").match(/\b(?:Company|Employer|Organization)\s*:\s*([A-Z][A-Za-z0-9&.\- ]{1,40})/i);
  return m2 ? m2[1].trim() : "";
}
function extractRole(jobText){
  const m = (jobText||"").match(/\b(Frontend|Backend|Full[- ]?Stack|Software|Data|Security|DevOps).*?(Engineer|Developer|Specialist|Manager)\b/i);
  return m ? m[0].replace(/\s+/g," ").trim() : "";
}
function keywords(text){
  return Array.from(new Set(norm(text).split(/\s+/).filter(w => w && w.length>2 && !stop.has(w))));
}
function intersect(a,b){ const B = new Set(b); return a.filter(x=>B.has(x)); }
function sentenceCase(s){ return !s ? s : s[0].toUpperCase()+s.slice(1); }

// Local, higher-quality template (no backend needed)
function localCoverAndResume(payload){
  const { job, profile, style="professional", target_role } = payload || {};
  const jd = job?.raw_text || "";
  const company = extractCompany(jd);
  const role = target_role || extractRole(jd) || "the role";
  const jdKeys = keywords(jd);
  const skillSet = (profile?.skills||[]).map(s=>norm(s));
  const matches = intersect(skillSet, jdKeys);
  const top3 = matches.slice(0,3).map(sentenceCase);

  const tones = {
    professional: { hi: "Dear Hiring Manager", vibe: "I’m excited to apply", close: "Sincerely" },
    warm:         { hi: "Hello",                vibe: "I’m genuinely excited to apply", close: "Warm regards" },
    concise:      { hi: "Dear Hiring Team",     vibe: "I’m applying", close: "Best regards" },
    confident:    { hi: "Dear Hiring Team",     vibe: "I’m confident I’ll excel", close: "Kind regards" }
  };
  const t = tones[style] || tones.professional;
  const hookLine = company ? `${t.vibe} for the ${role} at ${company}.` : `${t.vibe} for ${role}.`;

  const skillsLine = top3.length
    ? `My background in ${top3.join(", ")} aligns with the role’s requirements.`
    : `My background closely aligns with the role’s requirements.`;

  const firstExp = (profile?.experiences||[])[0] || {};
  const example = (firstExp.bullets||[])[0] || "";
  const exampleLine = example ? `For example, ${example.replace(/^-+\s*/,'').replace(/\.$/,'')}.` : ``;

  const name = profile?.name || "Candidate";

  const cover_md = [
    `${t.hi},`,
    "",
    hookLine,
    "",
    `${skillsLine} I build user experiences with care for accessibility, performance, and maintainability. ${exampleLine}`,
    "",
    `I’d welcome the chance to discuss how I can contribute to ${company || "your team"} and deliver impact from day one.`,
    "",
    `${t.close},`,
    name
  ].join("\n");

  const expBlocks = (profile?.experiences||[]).map(exp=>{
    const bullets = (exp.bullets||[]).map(b=>`- ${b.replace(/^-+\s*/,'')}`).join("\n");
    return `**${exp.role || ""} — ${exp.company || ""} (${exp.period || ""})**\n${bullets}`;
  }).join("\n\n");

  const resume_md = [
    `# ${name}`,
    "",
    `${profile?.summary || ""}`,
    "",
    "## Skills",
    ...(profile?.skills||[]).map(s => `- ${s}`),
    "",
    "## Experience",
    expBlocks
  ].join("\n");

  return { resume_md, cover_md };
}

// ---------- public API ----------
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export async function generateDocs(payload) {
  // Try backend first
  if (API_URL) {
    try {
      const res = await fetch(`${API_URL}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.resume_md || json?.cover_md) return json;
        console.warn("Backend responded without expected fields; using local fallback.");
      } else {
        console.warn(`Backend HTTP ${res.status}; using local fallback.`);
      }
    } catch (err) {
      console.warn("Backend unreachable; using local fallback.", err);
    }
  }
  // Fallback
  await wait(300);
  return localCoverAndResume(payload);
}
