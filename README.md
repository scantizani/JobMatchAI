# COMP-377 – Lab Assignment 5
**Extend a Full-Stack Agentic RAG Chatbot**

**Authors:** Silvana Rondina

---

## Overview
This project extends the RAG (Retrieval-Augmented Generation) chatbot developed in **Lab 4** into a **full-stack agentic application** using **LangGraph** with memory and multi-turn reasoning.

The backend is built with **Flask** and integrates:
- Gemini API (Google Generative AI) for LLM responses
- FAISS vector store for semantic retrieval
- LangGraph for agentic workflow with memory
- A memory summary system to keep conversation context concise

The frontend is built with **React (Vite)** and provides:
- A chat-style interface
- Real-time responses from the backend
- Source display chips for retrieved documents
- Memory summary display

---

## Features
- **Agentic logic:** `retrieve → generate → reflect` graph flow using LangGraph.
- **Memory:** compact memory summary carried between turns.
- **Multi-turn conversation:** maintains relevant history in each interaction.
- **Source citation:** shows document sources as chips in the UI.
- **Full-stack:** React + Flask integration via `/api/chat`.
- **Customizable:** easily change provider/model in `.env` files.

---

## Tech Stack
**Backend:**
- Python 3.10+
- Flask
- Flask-CORS
- LangChain
- LangGraph
- Google Generative AI API
- FAISS

**Frontend:**
- React 18
- Vite
- Vanilla CSS-in-JS

---

## Project Structure
```
SilvanaRondina_COMP377Lab5/
│
├── backend/
│   ├── app.py
│   ├── rag_graph.py
│   ├── vectorstore.py
│   ├── requirements.txt
│   ├── .env.template
│   └── data/
│       └── *.txt (knowledge base documents)
│
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── .env.example
    └── src/
        ├── api.js
        ├── App.jsx
        └── main.jsx
```

---

## ⚙️ Installation & Setup

### 1) Backend
```bash
cd backend
python -m venv venv
# Activate:
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate

pip install -r requirements.txt

# Copy and edit environment variables
cp .env.template .env

# Example .env.template content:
# MODEL_PROVIDER=gemini
# GEMINI_API_KEY=REPLACE_ME
# GEMINI_MODEL=gemini-1.5-flash
# EMBEDDING_MODEL=text-embedding-004
# DATA_DIR=./data
# INDEX_DIR=./index
# PORT=8000

# Add your .txt documents to backend/data/
python app.py
```
Backend will start at: **http://localhost:8000**

---

### 2) Frontend
```bash
cd frontend
npm install

# Copy example env and set backend URL if needed
cp .env.example .env

# Example .env.example content:
# VITE_API_BASE=http://localhost:8000

npm run dev
```
Frontend will start at: **http://localhost:5173**

---

## Usage
1. Open `http://localhost:5173` in your browser.
2. Ask questions related to the `.txt` documents stored in `backend/data/`.
3. The chatbot will retrieve the most relevant chunks, generate an answer, and cite sources.
4. Sources appear as small chips under the assistant’s last response.
5. Memory summary is displayed at the bottom of the chat input area.

---

## Demonstration Video (Required for Submission)
Your 3–5 minute video should:
1. Introduce team members (**Silvana Cantizani Rondina**).
2. Explain architecture (React → Flask → LangGraph → FAISS → Gemini).
3. Show `.txt` documents in `data/`.
4. Demonstrate:
   - Asking a direct question from the documents.
   - Asking a follow-up question to test memory.
   - Showing source chips in the UI.
   - Clearing memory and starting a new conversation.
5. Briefly show `.env.template` and explain key variables.

---

## Submission Notes
- Zip the **entire project folder** as:  
  `SilvanaRondina_COMP377Lab5.zip`
- Do **NOT** include `venv/` or your `.env` file with real keys.
- Include `.env.template` in your ZIP.

---

## Requirements Checklist
- [x] Agentic logic with LangGraph (memory / multi-step)
- [x] Backend Flask with RAG + LangGraph
- [x] Frontend React chat UI
- [x] Source citation in UI
- [x] `.env.template` included
- [x] Modular code structure
- [ ] 3–5 min demonstration video
