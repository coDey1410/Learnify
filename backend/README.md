# LearnLog Backend

FastAPI backend for LearnLog daily learning tracker and public knowledge graph.

## Setup

### Virtual Environment
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -e ".[dev]"
```

### Running Locally
```bash
uvicorn app.main:app --reload
```

