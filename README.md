# JobMatchAI

## Overview
JobMatchAI is a full-stack application that generates ATS-friendly résumés and tailored cover letters using AI. 
Users can input their information through a simple and intuitive interface, and the system will automatically format the documents for job applications.

## Team Members
- Silvana Rondina  
- Tsz Ching Lai  
- Maria Ivy Guese  

## Prerequisites
- Python 3.11+
- Node.js 18+
- npm or yarn

---

## Backend Setup
```bash
# Navigate to backend folder
cd backend

# Create and activate virtual environment
python -m venv .venv && source .venv/bin/activate  # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment variables template
cp .env.template .env

# Add API keys if/when you integrate LLMs
# Run backend
uvicorn main:app --reload --port 8000
```

---

## Frontend Setup
```bash
# Navigate to frontend folder
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev

# The app will run on http://localhost:5173 by default
```

---

## Notes
- Ensure both backend and frontend servers are running simultaneously for full functionality.
- API keys are required for LLM features (see `.env.template` for details).
- Compatible with modern browsers.
