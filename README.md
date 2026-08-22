# AIMARKET – AI Model Marketplace

AIMARKET is an AI Model Marketplace that helps users discover, evaluate, compare, and select suitable AI models based on their task requirements and budget.

## Project Overview

Choosing an appropriate AI model can be difficult because users need to consider multiple factors such as accuracy, latency, cost, reliability, security, documentation, and trust.

AIMARKET addresses this problem through a centralized platform that provides ranked AI model recommendations based on user requirements.

## Key Features

- AI model recommendations
- Budget-based model filtering
- Task-based recommendation scoring
- Model search
- Category filtering
- Model sorting
- Model details
- Favorites
- Model comparison
- REST API
- Health monitoring

## Recommendation System

The recommendation engine evaluates eligible models using:

- Task matching
- Accuracy
- Latency
- Cost
- Reliability
- Security
- Documentation
- Trust score

Models that exceed the user's budget are excluded before ranking.

## Technology Stack

### Frontend

- HTML
- CSS
- JavaScript

### Backend

- Python
- FastAPI
- Uvicorn

### Data

- JSON

### Storage

- Browser Local Storage for favorites

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| GET / | Application status |
| GET /health | Backend health check |
| GET /models | Get all models |
| GET /models/{model_id} | Get a specific model |
| GET /recommend | Get model recommendations |

## Project Structure

```text
AIMARKET/
├── backend/
│   ├── main.py
│   └── data/
│       └── models.json
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
└── README.md
