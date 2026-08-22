from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import json
import os

app = FastAPI(
    title="AIMARKET API",
    description="AI Model Marketplace API",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def load_models():
    file_path = os.path.join(
        os.path.dirname(os.path.dirname(__file__)),
        "data",
        "models.json"
    )

    try:
        with open(file_path, "r", encoding="utf-8") as file:
            return json.load(file)

    except FileNotFoundError:
        raise HTTPException(
            status_code=404,
            detail="models.json file not found"
        )

    except json.JSONDecodeError:
        raise HTTPException(
            status_code=500,
            detail="models.json contains invalid JSON"
        )


@app.get("/")
def home():
    return {
        "message": "Welcome to AIMARKET",
        "status": "running",
        "version": "2.0.0"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }


@app.get("/models")
def get_models():
    models = load_models()

    return {
        "count": len(models),
        "models": models
    }


@app.get("/models/{model_id}")
def get_model(model_id: int):

    models = load_models()

    for model in models:

        if model["id"] == model_id:
            return model

    raise HTTPException(
        status_code=404,
        detail="Model not found"
    )


def calculate_task_match(task, model):

    task = task.lower().strip()

    model_task = model.get("task", "").lower()
    model_category = model.get("category", "").lower()
    model_name = model.get("name", "").lower()

    if task == model_task:
        return 60, "Exact task match"

    if task in model_task:
        return 50, "Task matches the requested task"

    if task in model_category:
        return 40, "Task matches the model category"

    if task in model_name:
        return 35, "Task matches the model name"

    task_words = [
        word
        for word in task.split()
        if len(word) > 2
    ]

    matched_words = []

    for word in task_words:

        if word in model_task:
            matched_words.append(word)

        elif word in model_category:
            matched_words.append(word)

        elif word in model_name:
            matched_words.append(word)

    if matched_words:

        return (
            min(40, len(matched_words) * 15),
            "Related task keywords: " +
            ", ".join(matched_words)
        )

    return 0, "General model"


@app.get("/recommend")
def recommend(
    task: str,
    budget: float
):

    if not task.strip():

        raise HTTPException(
            status_code=400,
            detail="Task cannot be empty"
        )

    if budget <= 0:

        raise HTTPException(
            status_code=400,
            detail="Budget must be greater than 0"
        )

    models = load_models()

    recommendations = []

    for model in models:

        cost = float(
            model.get("cost_per_day", 0)
        )

        if cost > budget:
            continue

        match_score, match_reason = calculate_task_match(
            task,
            model
        )

        if match_score == 0:
            continue

        accuracy = float(
            model.get("accuracy", 0)
        )

        reliability = float(
            model.get("reliability", 0)
        )

        security = float(
            model.get("security", 0)
        )

        documentation = float(
            model.get("documentation", 0)
        )

        trust = float(
            model.get("trust_score", 0)
        )

        latency = float(
            model.get("latency_ms", 999999)
        )

        quality_score = (
            accuracy * 0.10
            + reliability * 0.05
            + security * 0.05
            + documentation * 0.05
            + trust * 0.05
        )

        speed_score = 0

        if latency <= 75:
            speed_score = 8

        elif latency <= 100:
            speed_score = 6

        elif latency <= 150:
            speed_score = 4

        elif latency <= 200:
            speed_score = 2

        budget_score = 0

        if cost <= budget * 0.50:
            budget_score = 8

        elif cost <= budget * 0.75:
            budget_score = 5

        elif cost <= budget:
            budget_score = 2

        recommendation_score = (
            match_score
            + quality_score
            + speed_score
            + budget_score
        )

        reasons = []

        if match_score >= 50:
            reasons.append(
                "Strong task match"
            )

        elif match_score >= 35:
            reasons.append(
                "Good task relevance"
            )

        if accuracy >= 95:
            reasons.append(
                "Excellent accuracy"
            )

        elif accuracy >= 92:
            reasons.append(
                "High accuracy"
            )

        if reliability >= 94:
            reasons.append(
                "Highly reliable"
            )

        if security >= 95:
            reasons.append(
                "Strong security"
            )

        if trust >= 94:
            reasons.append(
                "High trust score"
            )

        if latency <= 100:
            reasons.append(
                "Very low latency"
            )

        elif latency <= 150:
            reasons.append(
                "Good response speed"
            )

        if cost <= budget * 0.5:
            reasons.append(
                "Well within budget"
            )

        elif cost <= budget:
            reasons.append(
                "Within your budget"
            )

        if not reasons:
            reasons.append(
                match_reason
            )

        recommendations.append({

            "id": model["id"],

            "name": model["name"],

            "category": model["category"],

            "task": model["task"],

            "accuracy": model["accuracy"],

            "latency_ms": model["latency_ms"],

            "cost_per_day": model["cost_per_day"],

            "reliability": model["reliability"],

            "security": model["security"],

            "documentation": model["documentation"],

            "trust_score": model["trust_score"],

            "recommendation_score": round(
                recommendation_score,
                2
            ),

            "match_score": match_score,

            "match_reason": match_reason,

            "recommendation_reasons": reasons

        })

    recommendations.sort(
        key=lambda model:
            model["recommendation_score"],
        reverse=True
    )

    for index, model in enumerate(
        recommendations
    ):

        model["rank"] = index + 1

        if index == 0:
            model["best_match"] = True
        else:
            model["best_match"] = False

    return {

        "task": task.strip(),

        "budget": budget,

        "count": len(recommendations),

        "best_model":
            recommendations[0]
            if recommendations
            else None,

        "recommendations":
            recommendations

    }
