# E-Commerce Support Resolution Copilot

An AI-powered customer support platform for e-commerce teams, built with a **RAG (Retrieval-Augmented Generation)** pipeline using **Google Gemini**.

---

## 🏗️ Architecture

```
New Ticket
    │
    ▼
RAG Pipeline ──→ Knowledge Base (FAQs + Product Docs + Resolved Tickets)
    │                     │
    │        Semantic Search (Gemini text-embedding-004)
    │                     │
    ▼                     ▼
Gemini 1.5 Flash ←── Top-3 Relevant Sources
    │
    ▼
AI Investigation (Root Cause + Priority + Resolution)
    │
    ▼
Agent Reply Draft (editable before sending)
```

## 🛠️ Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React.js, Vite |
| Backend | FastAPI, SQLAlchemy |
| AI | Google Gemini 1.5 Flash + text-embedding-004 |
| Vector Search | Cosine Similarity (upgradeable to ChromaDB) |
| Database | SQLite (local) / PostgreSQL (production) |
| Auth | JWT — Role-based (User / Agent) |

---

## 🚀 Running Locally

### Backend

```bash
cd backend
pip install -r requirements.txt

# Add your local environment variables
cp .env.example .env
# Then edit .env and set SECRET_KEY (required). GEMINI_API_KEY is optional for real AI.

python3 -m uvicorn app.main:app --reload --port 8000
```

Backend runs at: http://localhost:8000  
Swagger docs at: http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:3000

---

## 🔑 Default Login

| Role | Username | Password |
|------|----------|----------|
| Agent | `agent` | `agent123` |
| User | `user` | `user123` |

---

## 🤖 How the RAG Pipeline Works

1. **Agent uploads FAQs/docs** → Knowledge Base page
2. Documents are **chunked** (150 words, 20-word overlap)
3. Each chunk is **embedded** using `Gemini text-embedding-004` (768-dim vectors)
4. When a **new ticket arrives**, the description is embedded and compared against all chunks using **cosine similarity**
5. Top-3 most relevant sources are **injected into the Gemini prompt** as context
6. Gemini generates a **grounded investigation** citing which sources it used
7. When a ticket is **resolved**, it's automatically indexed into the knowledge base for future retrieval

---

## 📁 Project Structure

```
e-commerce support/
├── backend/
│   ├── app/
│   │   ├── api/           # FastAPI routers
│   │   │   ├── tickets.py
│   │   │   ├── knowledge.py
│   │   │   ├── analytics.py
│   │   │   └── auth.py
│   │   ├── db/            # SQLAlchemy models + schemas
│   │   ├── services/
│   │   │   ├── rag_service.py      # RAG pipeline (chunking + embeddings + search)
│   │   │   ├── ai_service.py       # Gemini 1.5 Flash integration
│   │   │   └── ticket_service.py   # Business logic
│   │   └── main.py        # App entry point + FAQ seeding
│   └── requirements.txt
└── frontend/
    └── src/
        ├── pages/
        │   ├── Dashboard.jsx
        │   ├── TicketQueue.jsx
        │   ├── TicketDetails.jsx    # Shows AI analysis + RAG sources
        │   ├── KnowledgeBase.jsx    # Upload FAQs and product docs
        │   ├── Analytics.jsx
        │   ├── MyTickets.jsx        # User-facing ticket list
        │   └── CreateTicket.jsx
        └── services/api.js
```

---

## 🔑 Features

### Agent
- View and manage all support tickets
- See AI investigation: root cause, priority, suggested resolution
- See which knowledge base sources the AI used (RAG transparency)
- Generate AI reply drafts → edit → send to customer
- Upload FAQs and product documents to the knowledge base
- Analytics dashboard: ticket volume, type breakdown, trends

### Customer (User)
- Submit tickets for: Payment, Refund, Order, Technical, Account issues
- Track own tickets and view agent replies

---

## ⚙️ Environment Variables

Create `backend/.env`:

```
SECRET_KEY=replace_with_a_long_random_secret
GEMINI_API_KEY=your_gemini_api_key_here   # Get free at aistudio.google.com
DATABASE_URL=postgresql://...              # Optional: leave blank for SQLite
```
