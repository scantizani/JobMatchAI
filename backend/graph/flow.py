from typing import Dict, List
from pathlib import Path
from ..rag.vectorstore import SimpleStore
from ..rag.parse_job import parse_job

store = SimpleStore()
store.load_from_folder(Path(__file__).resolve().parents[2] / "data")

# ---- Agent steps (skeletons) ----

def step_parse_job(raw_text: str) -> Dict:
    return parse_job(raw_text)


def step_retrieve(job_dict: Dict) -> List[Dict]:
    query = " ".join(job_dict.get("must_have", []) + job_dict.get("keywords", [])) or job_dict.get("raw_text", "")
    results = store.similarity_search(query, k=6)
    return [{"id": rid, "text": txt} for rid, txt in results]


def step_match_skills(job: Dict, profile: Dict) -> Dict:
    job_kws = set([k.lower() for k in job.get("keywords", [])])
    prof_kws = set([s.lower() for s in profile.get("skills", [])])
    matched = sorted(job_kws.intersection(prof_kws))
    gaps = sorted(job_kws.difference(prof_kws))
    return {"matched": matched, "gaps": gaps}


def step_draft_resume(context_docs: List[Dict], job: Dict, profile: Dict) -> str:
    # Placeholder: formats a very simple resume using profile + hints
    lines = [f"# {profile.get('name','')} — Résumé", "\n## Summary", profile.get("summary", ""), "\n## Skills"]
    lines.append(", ".join(profile.get("skills", [])))
    lines.append("\n## Experience")
    for exp in profile.get("experiences", []):
        lines.append(f"\n**{exp['role']}**, {exp['company']} ({exp['period']})")
        for b in exp.get("bullets", [])[:4]:
            lines.append(f"- {b}")
    lines.append("\n> Context used:")
    for d in context_docs[:3]:
        lines.append(f"- {d['id']}")
    return "\n".join(lines)


def step_draft_cover(context_docs: List[Dict], job: Dict, profile: Dict) -> str:
    title = job.get("title") or "the role"
    body = (
        f"Dear Hiring Team,\n\n"
        f"I'm writing to express my interest in {title}. With experience in {', '.join(profile.get('skills', [])[:5])}, "
        f"I can contribute from day one. I have delivered results such as: \n"
    )
    # Pull 2 bullets from first experience as examples
    if profile.get("experiences"):
        for b in profile["experiences"][0].get("bullets", [])[:2]:
            body += f"- {b}\n"
    body += (
        "\nI’m excited about your requirements and would welcome the opportunity to discuss how my background fits your needs.\n\n"
        "Sincerely,\n" + profile.get("name", "")
    )
    # add sources footer (ids only, to keep skeleton light)
    body += "\n\n> Context used:\n" + "\n".join([f"- {d['id']}" for d in context_docs[:3]])
    return body


def generate(job_raw: str, profile: Dict) -> Dict:
    job = step_parse_job(job_raw)
    ctx = step_retrieve(job)
    _match = step_match_skills(job, profile)
    resume_md = step_draft_resume(ctx, job, profile)
    cover_md = step_draft_cover(ctx, job, profile)
    sources = [d["id"] for d in ctx]
    return {"resume_md": resume_md, "cover_md": cover_md, "sources": sources}