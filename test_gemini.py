import os
from pathlib import Path
from dotenv import load_dotenv
import google.generativeai as genai

# Always load the .env that sits next to THIS file (independente de onde executar)
load_dotenv(dotenv_path=Path(__file__).resolve().parent / ".env")

# Configure Gemini
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

# Use a valid model name (ex.: gemini-1.5-flash ou gemini-1.5-pro)
MODEL = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")

model = genai.GenerativeModel(MODEL)
resp = model.generate_content("Hello! Give me a quick test answer.")
print(resp.text)