// backend/server.js — Strong prompting + retries + graceful fallback (200)
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { GoogleGenerativeAI } from '@google/generative-ai';

const app = express();
app.use(cors());
app.use(express.json());

// For quick diagnostic only (does not log the key itself)
console.log('Loaded GEMINI_API_KEY?', !!process.env.GEMINI_API_KEY);

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Models
const PRIMARY_MODEL  = 'gemini-1.5-flash';
const FALLBACK_MODEL = 'gemini-1.5-pro';

// Global system instruction (helps tone/structure)
const systemInstruction = `
You are an expert career writer. You craft compelling, ATS-friendly documents with:
- Clear structure, strong verbs, and measurable impact (numbers, % or time).
- Polished, upbeat, but professional tone.
- Cover Letters with 3 paragraphs + sign-off.
- Résumés with Summary, Skills, Experience (bullets w/ metrics), Education, Certifications, Tools.
Return exactly two Markdown blocks delimited by <RESUME_MD>...</RESUME_MD> and <COVER_MD>...</COVER_MD>.
No code fences. No HTML. English only.
`;

function getModel(name){
  return genAI.getGenerativeModel({
    model: name,
    systemInstruction,
  });
}

// Decoding configs
const cfgPrimary = { temperature: 0.6, topP: 0.9, topK: 40, maxOutputTokens: 2800 };
const cfgRetry   = { temperature: 0.9, topP: 0.95, topK: 40, maxOutputTokens: 3200 };

// ---------------- helpers ----------------
const normalize = s => (s||'').toLowerCase().replace(/[^a-z0-9+#.\- ]/g,' ').replace(/\s+/g,' ').trim();
const STOP = new Set('the and for with from that this have has are was were will your you our their a an to of in on as by at or be is it we i'.split(' '));
function jdKeywords(txt, cap=18){
  const out=[], seen=new Set();
  for (const w of normalize(txt).split(' ')){
    if(!w || w.length<3 || STOP.has(w) || seen.has(w)) continue;
    seen.add(w); out.push(w);
    if(out.length>=cap) break;
  }
  return out;
}
function extractRole(jd){
  const m = (jd||'').match(/\b(Information Security|Security|GRC|Governance|Risk|Compliance|Privacy|DevOps|Data|Software|Frontend|Backend|Full[- ]?Stack|Product|Project|Program|UX|UI|Design|QA|SRE).{0,40}?(Manager|Lead|Specialist|Engineer|Analyst|Consultant|Developer|Architect|Director)\b/i);
  return m ? m[0].replace(/\s+/g,' ').trim() : '';
}
function extractCompany(jd){
  for (const ln of (jd||'').split(/\n+/)){
    const m = ln.match(/\b(?:at|@)\s*([A-Z][A-Za-z0-9&.\- ]{1,40})/);
    if(m) return m[1].trim();
  }
  const m2 = (jd||'').match(/\b(?:Company|Employer|Organization)\s*:\s*([A-Z][A-Za-z0-9&.\- ]{1,40})/i);
  return m2 ? m2[1].trim() : '';
}

function buildPrompt({ jobText, profile, style, targetRole }) {
  const kws = jdKeywords(jobText).slice(0, 14);
  const role  = targetRole || extractRole(jobText) || '(infer from JD)';
  const company = extractCompany(jobText) || '(infer from JD)';
  const contact = [
    profile?.name ? `**${profile.name}**` : null,
    [profile?.phone, profile?.email, profile?.linkedin].filter(Boolean).join(' | ')
  ].filter(Boolean).join('  \n');

  const fewShot = `
EXAMPLE (format only):
<RESUME_MD>
**Jane Doe** (555) 555-1212 | jane@x.com | linkedin.com/in/janedoe

## Summary
Security & GRC leader who reduced audit findings by 38% and accelerated SOC 2 readiness from 9 to 4 months.

## Skills
- Governance & Compliance: ISO 27001, SOC 2, NIST
- Risk & Audit: ERM, policy, vendor risk, remediation
- Tools: Drata, Jira, Confluence, Splunk

## Experience
**GRC Lead — Acme Corp**
- Drove SOC 2 readiness in 4 months, cutting exceptions by 38%.
- Built risk program (NIST CSF) improving SLA adherence by 22%.
</RESUME_MD>

<COVER_MD>
Dear Hiring Manager,

I’m excited to apply for the GRC Lead role at Acme. I recently led SOC 2 readiness in 4 months and cut audit exceptions by 38% through pragmatic, right-sized controls.

In prior roles I built risk management programs aligned to NIST CSF, reduced assessment cycle time by 25%, and partnered with engineering to embed security into delivery. These outcomes map directly to your needs in policy, audits, and vendor risk.

I’d welcome the chance to discuss how I can help Acme strengthen governance while enabling delivery.

Sincerely,  
Jane Doe
</COVER_MD>`.trim();

  return `
${fewShot}

TASK
Create TWO Markdown sections with the EXACT delimiters below, tailored to the job and candidate.

DELIMITERS
<RESUME_MD>...</RESUME_MD>
<COVER_MD>...</COVER_MD>

CONTEXT
TARGET_ROLE: ${role}
TARGET_COMPANY: ${company}
STYLE: ${style || 'professional'}
JD_KEYWORDS: ${kws.join(', ')}

JOB DESCRIPTION:
"""
${jobText || ''}
"""

CANDIDATE PROFILE (JSON):
${JSON.stringify(profile || {}, null, 2)}

HARD REQUIREMENTS
- English only. ATS-friendly Markdown. No code fences or HTML.
- Start each output with the contact block once (if available):
${contact || '**Candidate**'}
- Résumé sections: Summary (2–3 lines, tailored) → Skills (grouped) → Experience (3–5 bullets/role, each: action + result + metric) → Education → Certifications → Tools.
- Cover Letter: ~140–180 words. P1 hook w/ company + role + 1 metric. P2 2–3 quantified proofs aligned to JD. P3 short CTA. Sign as ${profile?.name || 'Candidate'}.
`.trim();
}

function splitOutputs(text) {
  if (!text) return { resume_md:'', cover_md:'' };
  // Fixed: Changed '?' to '*' to capture all content between delimiters
  const res = text.match(/<RESUME_MD>\s*([\s\S]*?)\s*<\/RESUME_MD>/i);
  const cov = text.match(/<COVER_MD>\s*([\s\S]*?)\s*<\/COVER_MD>/i);
  return { resume_md: res ? res[1].trim() : '', cover_md: cov ? cov[1].trim() : '' };
}

function hasContactAtTop(md, profile){
  if(!md) return false;
  const head = md.split(/\n/).slice(0,6).join(' ');
  const name = (profile?.name||'').split(/\s+/)[0] || '';
  const checks = [
    // Fixed: Corrected regex to check for bold markdown (e.g., **text**)
    /\*\*.+\*\*/i,
    profile?.email && new RegExp(profile.email.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), 'i'),
    profile?.phone && new RegExp(profile.phone.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), 'i'),
    profile?.linkedin && /linkedin\.com\/in\//i,
    name && new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), 'i')
  ].filter(Boolean);
  return checks.some(re => re && re.test(head));
}

function localFallback({ profile }) {
  const name = profile?.name || 'Candidate';
  const contact = [
    // Fixed: Replaced invalid characters with standard backticks
    `**${name}**`,
    [profile?.phone, profile?.email, profile?.linkedin].filter(Boolean).join(' | ')
  ].filter(Boolean).join('  \n');

  const cover_md = `${contact ? contact + '\n\n' : ''}Dear Hiring Manager,

I am excited to apply for this position. My background aligns with the role, and I can contribute from day one.

Sincerely,  
${name}`;

  const resume_md = `${contact ? contact + '\n\n' : ''}## Summary
Professional focused on measurable outcomes aligned to business goals.

## Skills
- Role-relevant skills

## Experience
**Professional — Various**
- Delivered initiatives with clear metrics and impact.
`;

  return { resume_md, cover_md };
}

// --------------- routes ---------------
app.get('/health', (_, res) => res.json({ ok:true }));

async function callModelOnce(modelName, cfg, prompt){
  const model = getModel(modelName);
  const result = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }]}],
    generationConfig: cfg
  });
  const raw = typeof result?.response?.text === 'function'
    ? result.response.text()
    : (result?.response?.text || '');
  return raw?.trim() || '';
}

app.post('/generate', async (req, res) => {
  try {
    const { job, profile, style = 'professional', target_role } = req.body || {};
    const jobText = job?.raw_text || '';
    if (!jobText.trim()) return res.status(400).json({ error: 'missing_job_description' });

    const prompt = buildPrompt({ jobText, profile, style, targetRole: target_role });

    // try 'pro'
    let raw = await callModelOnce(PRIMARY_MODEL, cfgPrimary, prompt);
    let { resume_md, cover_md } = splitOutputs(raw);

    const tooShort = raw.length < 900 || (!resume_md && !cover_md);
    if (tooShort) {
      console.warn('[AI] Short/undelimited response — retrying (pro, higher temp)…');
      raw = await callModelOnce(PRIMARY_MODEL, cfgRetry, prompt);
      ({ resume_md, cover_md } = splitOutputs(raw));
    }
    if ((!resume_md && !cover_md)) {
      console.warn('[AI] Still missing delimiters — retrying on flash…');
      raw = await callModelOnce(FALLBACK_MODEL, cfgRetry, prompt);
      ({ resume_md, cover_md } = splitOutputs(raw));
    }

    if (!resume_md && !cover_md) {
      console.warn('[AI] Using local fallback (no delimiters).');
      return res.status(200).json({ ...localFallback({ profile }), _source: 'fallback', _reason: 'missing_delimiters' });
    }

    // inject header if missing
    const header = [
      profile?.name ? `**${profile.name}**` : null, // Fixed: Replaced invalid characters with standard backticks
      [profile?.phone, profile?.email, profile?.linkedin].filter(Boolean).join(' | ')
    ].filter(Boolean).join('  \n');

    if (header) {
      // Fixed: Replaced invalid characters with standard backticks
      if (!hasContactAtTop(resume_md, profile)) resume_md = `${header}\n\n${resume_md}`;
      if (!hasContactAtTop(cover_md,  profile)) cover_md  = `${header}\n\n${cover_md}`;
    }

    return res.status(200).json({ resume_md, cover_md, _source: 'ai' });
  } catch (err) {
    // This is the main error handler for the /generate route
    console.error('Gemini error (raw):', err);
    console.error('Gemini error (message):', err?.message);
    console.error('Gemini error (data):', err?.response?.data);
    const fb = localFallback({ profile: req.body?.profile });
    return res.status(200).json({ ...fb, _source: 'fallback', _reason: String(err?.message || err) });
  }
});

// 404 diagnostic (optional, helps detect wrong URL)
app.use((req, res) => {
  console.warn(`404 ${req.method} ${req.originalUrl}`); // Fixed: Replaced invalid characters with standard backticks
  res.status(404).json({ error: 'not_found', path: req.originalUrl });
});

app.listen(process.env.PORT || 8000, () => {
  console.log('Gemini backend running on port ' + (process.env.PORT || 8000));
});