# JobMatchAI

AI-powered application that generates tailored, ATS-friendly résumés and cover letters based on job descriptions.

---

## Overview

JobMatchAI helps job seekers quickly create professional application materials by leveraging AI to analyze job descriptions and generate optimized résumés and cover letters.

Instead of manually rewriting documents for each application, users can input their information once and generate customized outputs in seconds.

---

## Features

- Generate ATS-friendly résumés  
- Create tailored cover letters for specific roles  
- AI-powered content optimization  
- Clean and intuitive user interface  
- Real-time document generation  

---

## Tech Stack

- **Frontend:** React, Vite  
- **Backend:** Python (FastAPI / Flask)  
- **AI Integration:** OpenAI / Gemini (configurable)  

---

## How to Run

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

pip install -r requirements.txt
cp .env.template .env

uvicorn main:app --reload --port 8000
