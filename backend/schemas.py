from pydantic import BaseModel
from typing import List, Optional

class JobPosting(BaseModel):
    raw_text: str
    title: Optional[str] = None
    must_have: List[str] = []
    nice_to_have: List[str] = []
    keywords: List[str] = []

class Experience(BaseModel):
    role: str
    company: str
    period: str
    bullets: List[str] = []

class UserProfile(BaseModel):
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    summary: Optional[str] = None
    experiences: List[Experience] = []
    skills: List[str] = []

class GenerateRequest(BaseModel):
    job: JobPosting
    profile: UserProfile
    style: Optional[str] = "concise"

class GeneratedDoc(BaseModel):
    resume_md: str
    cover_md: str
    sources: List[str]