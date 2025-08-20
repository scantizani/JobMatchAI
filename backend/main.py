import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from .schemas import GenerateRequest, GeneratedDoc
from .graph.flow import generate

load_dotenv()

ALLOWED = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")

app = FastAPI(title="JobMatchAI API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/generate", response_model=GeneratedDoc)
def post_generate(body: GenerateRequest):
    out = generate(body.job.raw_text, body.profile.model_dump())
    return GeneratedDoc(**out)

class RefineBody(BaseModel):
    text: str
    instruction: str

@app.post("/refine")
def refine(body: RefineBody):
    # placeholder: echo with instruction tag
    return {"text": f"[Refined with instruction: {body.instruction}]\n\n{body.text}"}