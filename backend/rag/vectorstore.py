from pathlib import Path
from typing import List, Tuple

# Placeholder VectorStore interface to keep the skeleton simple.
# You can swap this out for FAISS/Chroma when wiring embeddings.

class SimpleStore:
    def __init__(self):
        self.docs: List[Tuple[str, str]] = []  # (id, text)

    def load_from_folder(self, folder: Path):
        for p in folder.rglob("*.md"):
            self.docs.append((str(p), p.read_text(encoding="utf-8")))

    def similarity_search(self, query: str, k: int = 5) -> List[Tuple[str, str]]:
        # naive: rank by shared words count
        qset = set(query.lower().split())
        ranked = sorted(self.docs, key=lambda d: len(qset.intersection(set(d[1].lower().split()))), reverse=True)
        return ranked[:k]