import re
from .typing import JobPosting  # type: ignore (import from schemas at runtime)

TITLE_RE = re.compile(r"(?i)(title|position)\s*:\s*(.*)")
REQ_RE = re.compile(r"(?i)(requirements|qualifications|must\s*have)[\s:]*([\s\S]*?)(?:\n\n|$)")
NICE_RE = re.compile(r"(?i)(nice\s*to\s*have|preferred)[\s:]*([\s\S]*?)(?:\n\n|$)")

BULLET_RE = re.compile(r"^[-*•]\s*(.+)$", re.MULTILINE)

KEYWORDS_HINT = [
    "security", "risk", "compliance", "python", "java", "react", "aws", "azure",
    "gcp", "docker", "kubernetes", "sql", "governance", "nist", "iso 27001",
]


def _extract_block(pattern: re.Pattern, text: str):
    m = pattern.search(text)
    if not m:
        return []
    block = m.group(2).strip()
    bullets = BULLET_RE.findall(block) or [line.strip() for line in block.splitlines() if line.strip()]
    return bullets


def parse_job(raw_text: str) -> dict:
    title_match = TITLE_RE.search(raw_text)
    title = title_match.group(2).strip() if title_match else None

    must_have = _extract_block(REQ_RE, raw_text)
    nice_to_have = _extract_block(NICE_RE, raw_text)

    # naive keyword scan
    kws = sorted({kw for kw in KEYWORDS_HINT if re.search(rf"\\b{re.escape(kw)}\\b", raw_text, re.I)})

    return {
        "raw_text": raw_text,
        "title": title,
        "must_have": must_have,
        "nice_to_have": nice_to_have,
        "keywords": kws,
    }