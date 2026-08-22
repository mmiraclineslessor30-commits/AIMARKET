from pathlib import Path
import json
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware


# ============================================================
# AIMARKET - AI MODEL MARKETPLACE
# Backend: FastAPI
# ============================================================

app = FastAPI(
    title="AIMARKET API",
    description="AI Model Marketplace recommendation API",
    version="1.0.0",
)


# ============================================================
# CORS
# Allows the deployed AIMARKET frontend to access this API.
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://aimarket-2.onrender.com",
        "http://localhost:3000",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# LOAD MODEL DATA
# ============================================================

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data" / "models.json"


def load_models() -> list[dict[str, Any]]:
    """
    Load AI model data from backend/data/models.json.
    Supports either:
      1. a JSON array
      2. {"models": [...]}
    """

    if not DATA_FILE.exists():
        return []

    try:
        with open(DATA_FILE, "r", encoding="utf-8") as file:
            data = json.load(file)

        if isinstance(data, list):
            return data

        if isinstance(data, dict):
            models = data.get("models", [])

            if isinstance(models, list):
                return models

        return []

    except (json.JSONDecodeError, OSError):
        return []


# ============================================================
# HELPERS
# ============================================================

def number(value: Any, default: float = 0.0) -> float:
    """Safely convert a value to a number."""

    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def model_id_value(model: dict[str, Any]) -> Any:
    """Return a model's ID."""

    return model.get(
        "id",
        model.get("model_id", "")
    )


def model_name(model: dict[str, Any]) -> str:
    """Return a model name."""

    return str(
        model.get(
            "name",
            model.get("model_name", "Unnamed Model")
        )
    )


def model_category(model: dict[str, Any]) -> str:
    """Return model category."""

    return str(
        model.get(
            "category",
            "General AI"
        )
    )


def model_task(model: dict[str, Any]) -> str:
    """Return model task description."""

    return str(
        model.get(
            "task",
            model.get(
                "description",
                "General AI tasks"
            )
        )
    )


def accuracy(model: dict[str, Any]) -> float:
    return number(
        model.get(
            "accuracy",
            model.get("accuracy_score", 0)
        )
    )


def latency(model: dict[str, Any]) -> float:
    return number(
        model.get(
            "latency_ms",
            model.get("latency", 0)
        )
    )


def cost(model: dict[str, Any]) -> float:
    return number(
        model.get(
            "cost_per_day",
            model.get(
                "daily_cost",
                model.get("cost", 0)
            )
        )
    )


def reliability(model: dict[str, Any]) -> float:
    return number(
        model.get(
            "reliability",
            model.get("reliability_score", 0)
        )
    )


def security(model: dict[str, Any]) -> float:
    return number(
        model.get(
            "security",
            model.get("security_score", 0)
        )
    )


def documentation(model: dict[str, Any]) -> float:
    return number(
        model.get(
            "documentation",
            model.get("documentation_score", 0)
        )
    )


def trust_score(model: dict[str, Any]) -> float:
    return number(
        model.get(
            "trust_score",
            model.get("trust", 0)
        )
    )


# ============================================================
# TASK MATCHING
# ============================================================

def calculate_task_match(
    model: dict[str, Any],
    requested_task: str
) -> float:

    requested = requested_task.lower().strip()

    if not requested:
        return 0.0

    searchable_text = " ".join(
        [
            model_name(model),
            model_category(model),
            model_task(model),
            str(model.get("description", "")),
            str(model.get("capabilities", "")),
            str(model.get("use_cases", "")),
        ]
    ).lower()

    requested_words = {
        word.strip(".,!?;:()[]{}")
        for word in requested.split()
        if len(word.strip(".,!?;:()[]{}")) > 2
    }

    if not requested_words:
        return 0.0

    matched_words = sum(
        1
        for word in requested_words
        if word in searchable_text
    )

    word_match_score = (
        matched_words / len(requested_words)
    ) * 100

    # Category/task keyword matching
    category = model_category(model).lower()
    task = model_task(model).lower()

    exact_task_bonus = 0

    if requested in task:
        exact_task_bonus = 30

    elif requested in searchable_text:
        exact_task_bonus = 20

    category_bonus = 0

    category_keywords = {
        "nlp": [
            "text",
            "language",
            "review",
            "sentiment",
            "classification",
            "nlp",
            "chat",
        ],
        "computer vision": [
            "image",
            "vision",
            "visual",
            "object",
            "face",
        ],
        "speech": [
            "speech",
            "audio",
            "voice",
            "transcription",
        ],
        "document ai": [
            "document",
            "pdf",
            "ocr",
            "invoice",
            "receipt",
        ],
        "finance": [
            "finance",
            "financial",
            "fraud",
            "stock",
            "banking",
        ],
        "healthcare": [
            "health",
            "medical",
            "clinical",
            "disease",
        ],
        "recommendation": [
            "recommendation",
            "recommend",
            "personalization",
        ],
        "generative ai": [
            "generate",
            "generation",
            "creative",
            "content",
            "generative",
        ],
    }

    for category_name, keywords in category_keywords.items():

        if category_name in category:

            if any(
                keyword in requested
                for keyword in keywords
            ):
                category_bonus = 20

            break

    score = min(
        100,
        word_match_score +
        exact_task_bonus +
        category_bonus
    )

    return score


# ============================================================
# RECOMMENDATION SCORE
# ============================================================

def calculate_recommendation_score(
    model: dict[str, Any],
    requested_task: str
) -> float:

    task_match = calculate_task_match(
        model,
        requested_task
    )

    acc = min(max(accuracy(model), 0), 100)

    rel = min(max(reliability(model), 0), 100)

    sec = min(max(security(model), 0), 100)

    docs = min(max(documentation(model), 0), 100)

    trust = min(max(trust_score(model), 0), 100)

    # Lower latency is better.
    latency_value = latency(model)

    if latency_value <= 0:
        latency_score = 50
    else:
        latency_score = max(
            0,
            min(
                100,
                100 - (latency_value / 20)
            )
        )

    # Lower cost is better.
    cost_value = cost(model)

    if cost_value <= 0:
        cost_score = 100
    else:
        cost_score = max(
            0,
            min(
                100,
                100 - (cost_value / 10)
            )
        )

    score = (
        task_match * 0.25 +
        acc * 0.20 +
        latency_score * 0.10 +
        cost_score * 0.10 +
        rel * 0.10 +
        sec * 0.10 +
        docs * 0.05 +
        trust * 0.10
    )

    return round(score, 2)


def enrich_model(
    model: dict[str, Any],
    requested_task: str | None = None
) -> dict[str, Any]:

    result = dict(model)

    # Normalize commonly used frontend fields.
    result["id"] = model_id_value(model)
    result["name"] = model_name(model)
    result["category"] = model_category(model)
    result["task"] = model_task(model)
    result["accuracy"] = accuracy(model)
    result["latency_ms"] = latency(model)
    result["cost_per_day"] = cost(model)
    result["reliability"] = reliability(model)
    result["security"] = security(model)
    result["documentation"] = documentation(model)
    result["trust_score"] = trust_score(model)

    if requested_task is not None:
        result["task_match"] = round(
            calculate_task_match(
                model,
                requested_task
            ),
            2
        )

        result["recommendation_score"] = (
            calculate_recommendation_score(
                model,
                requested_task
            )
        )

    return result


# ============================================================
# ROOT
# ============================================================

@app.get("/")
def root():
    return {
        "name": "AIMARKET",
        "message": "AI Model Marketplace API is running",
        "status": "online",
        "version": "1.0.0",
        "docs": "/docs",
        "endpoints": [
            "/health",
            "/models",
            "/models/{model_id}",
            "/recommend",
        ],
    }


# ============================================================
# HEALTH CHECK
# ============================================================

@app.get("/health")
def health():
    models = load_models()

    return {
        "status": "healthy",
        "service": "AIMARKET API",
        "models_loaded": len(models),
    }


# ============================================================
# GET ALL MODELS
# ============================================================

@app.get("/models")
def get_models():

    models = load_models()

    enriched_models = [
        enrich_model(model)
        for model in models
    ]

    return {
        "count": len(enriched_models),
        "models": enriched_models,
    }


# ============================================================
# GET ONE MODEL
# ============================================================

@app.get("/models/{model_id}")
def get_model(model_id: str):

    models = load_models()

    for model in models:

        current_id = str(
            model_id_value(model)
        )

        if current_id == str(model_id):

            return enrich_model(model)

    raise HTTPException(
        status_code=404,
        detail="Model not found"
    )


# ============================================================
# RECOMMENDATION ENDPOINT
#
# Example:
#
# /recommend?task=Fake%20Review%20Detection&budget=300
#
# ============================================================

@app.get("/recommend")
def recommend_models(
    task: str = Query(
        ...,
        description="The user's AI task"
    ),
    budget: float = Query(
        ...,
        ge=0,
        description="Maximum daily budget"
    ),
):

    models = load_models()

    eligible_models = []

    for model in models:

        model_cost = cost(model)

        # Exclude models above the user's budget.
        if model_cost > budget:
            continue

        enriched = enrich_model(
            model,
            task
        )

        eligible_models.append(enriched)

    # Sort highest recommendation score first.
    eligible_models.sort(
        key=lambda item:
            number(
                item.get(
                    "recommendation_score",
                    0
                )
            ),
        reverse=True
    )

    return {
        "task": task,
        "budget": budget,
        "count": len(eligible_models),
        "recommendations": eligible_models,
    }


# ============================================================
# OPTIONAL CATEGORY ENDPOINT
# ============================================================

@app.get("/categories")
def get_categories():

    models = load_models()

    categories = sorted(
        {
            model_category(model)
            for model in models
        }
    )

    return {
        "count": len(categories),
        "categories": categories,
    }


# ============================================================
# APPLICATION STATUS
# ============================================================

@app.get("/status")
def status():

    models = load_models()

    return {
        "application": "AIMARKET",
        "status": "online",
        "backend": "FastAPI",
        "models": len(models),
    }
