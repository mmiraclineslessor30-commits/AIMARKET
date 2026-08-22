const API_URL = "https://aimarket-1-9ocj.onrender.com";

let currentRecommendations = [];
let allModels = [];
let selectedModels = [];

let favoriteModels = JSON.parse(
    localStorage.getItem("aimarketFavorites") || "[]"
);


/* =========================================
   GET RECOMMENDATIONS
========================================= */

async function getRecommendations() {

    const taskElement = document.getElementById("task");
    const budgetElement = document.getElementById("budget");
    const results = document.getElementById("results");

    if (!taskElement || !budgetElement || !results) {
        console.error("Required frontend elements are missing.");
        return;
    }

    const task = taskElement.value.trim();
    const budget = Number(budgetElement.value);

    if (!task) {

        results.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">⚠️</div>
                <h3>Please enter an AI task</h3>
                <p>Example: Fake Review Detection</p>
            </div>
        `;

        return;
    }

    if (!budget || budget <= 0) {

        results.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">💰</div>
                <h3>Please enter a valid budget</h3>
                <p>Example: 300</p>
            </div>
        `;

        return;
    }

    results.innerHTML = `
        <div class="empty-state">
            <div class="empty-icon">🔎</div>
            <h3>Finding the best AI models...</h3>
            <p>Analyzing task, budget, performance and trust.</p>
        </div>
    `;

    try {

        const url =
            `${API_URL}/recommend?task=${encodeURIComponent(task)}&budget=${encodeURIComponent(budget)}`;

        const response = await fetch(url);

        if (!response.ok) {

            let message = "Recommendation request failed.";

            try {
                const errorData = await response.json();

                if (errorData.detail) {
                    message = errorData.detail;
                }

            } catch (error) {
                console.error(error);
            }

            throw new Error(message);
        }

        const data = await response.json();

        currentRecommendations =
            Array.isArray(data.recommendations)
                ? data.recommendations
                : [];

        displayRecommendations(currentRecommendations);

    } catch (error) {

        console.error("Recommendation error:", error);

        results.innerHTML = `
            <div class="empty-state">

                <div class="empty-icon">❌</div>

                <h3>
                    Could not get recommendations
                </h3>

                <p>
                    ${escapeHtml(error.message)}
                </p>

                <p style="margin-top:10px;">
                    Make sure FastAPI is running at
                    http://127.0.0.1:8000
                </p>

            </div>
        `;
    }
}


/* =========================================
   DISPLAY RECOMMENDATIONS
========================================= */

function displayRecommendations(models) {

    const results = document.getElementById("results");

    if (!results) {
        return;
    }

    if (!models || models.length === 0) {

        results.innerHTML = `
            <div class="empty-state">

                <div class="empty-icon">😔</div>

                <h3>
                    No matching models found
                </h3>

                <p>
                    Try increasing your budget or
                    changing the task.
                </p>

            </div>
        `;

        return;
    }

    const bestModel = models[0];

    let html = "";

    html += `
        <div style="
            background:linear-gradient(135deg,#eff6ff,#f0fdf4);
            padding:22px;
            border-radius:16px;
            margin-bottom:22px;
            border:1px solid #dbeafe;
        ">

            <div style="
                color:#166534;
                font-weight:800;
                margin-bottom:5px;
            ">
                🏆 BEST MATCH
            </div>

            <h3 style="font-size:25px;">
                ${escapeHtml(bestModel.name)}
            </h3>

            <p style="color:#475569;">
                Best recommendation based on your task,
                budget and model quality.
            </p>

        </div>
    `;

    html += `<div class="model-grid">`;

    models.forEach((model, index) => {

        html += createModelCard(
            model,
            index === 0
        );

    });

    html += `</div>`;

    results.innerHTML = html;
}


/* =========================================
   CREATE MODEL CARD
========================================= */

function createModelCard(model, isBest = false) {

    const isSelected =
        selectedModels.some(
            selected =>
                Number(selected.id) === Number(model.id)
        );

    const favorite =
        isFavorite(model.id);

    const recommendationScore =
        model.recommendation_score !== undefined
            ? Number(model.recommendation_score).toFixed(2)
            : "N/A";

    let badge = "";

    if (isBest) {

        badge = `
            <div class="best-match-badge">
                🏆 BEST MATCH
            </div>
        `;
    }

    return `

        <div class="model-card">

            ${badge}

            <h3>
                ${escapeHtml(model.name)}
            </h3>

            <span class="category">
                ${escapeHtml(model.category)}
            </span>

            <p>
                <strong>Task:</strong>
                ${escapeHtml(model.task)}
            </p>

            <p>
                <strong>Accuracy:</strong>
                ${model.accuracy}%
            </p>

            <p>
                <strong>Latency:</strong>
                ${model.latency_ms} ms
            </p>

            <p>
                <strong>Cost:</strong>
                ${model.cost_per_day} / day
            </p>

            <p>
                <strong>Reliability:</strong>
                ${model.reliability}%
            </p>

            <p>
                <strong>Security:</strong>
                ${model.security}%
            </p>

            <p>
                <strong>Documentation:</strong>
                ${model.documentation}%
            </p>

            <p>
                <strong>Trust:</strong>
                ${model.trust_score}%
            </p>

            <div class="score">
                Recommendation Score:
                ${recommendationScore}
            </div>

            <div class="model-actions">

                <button
                    class="favorite-button ${favorite ? "active" : ""}"
                    onclick="toggleFavorite(${model.id})"
                >
                    ${
                        favorite
                            ? "★ Remove Favorite"
                            : "☆ Add to Favorites"
                    }
                </button>

                <button
                    class="compare-button"
                    onclick="showModelDetails(${model.id})"
                >
                    👁 View Details
                </button>

                <button
                    class="compare-button"
                    onclick="toggleCompare(${model.id})"
                >
                    ${
                        isSelected
                            ? "✓ Remove from Compare"
                            : "＋ Add to Compare"
                    }
                </button>

            </div>

        </div>

    `;
}


/* =========================================
   FILTER AND SORT
========================================= */

function applyFilters() {

    let models = [...currentRecommendations];

    const categoryElement =
        document.getElementById("categoryFilter");

    const sortElement =
        document.getElementById("sortFilter");

    const category =
        categoryElement
            ? categoryElement.value
            : "all";

    const sort =
        sortElement
            ? sortElement.value
            : "score";

    if (category !== "all") {

        models = models.filter(
            model =>
                model.category === category
        );
    }

    if (sort === "score") {

        models.sort(
            (a, b) =>
                (b.recommendation_score || 0) -
                (a.recommendation_score || 0)
        );

    } else if (sort === "accuracy") {

        models.sort(
            (a, b) =>
                b.accuracy - a.accuracy
        );

    } else if (sort === "cost") {

        models.sort(
            (a, b) =>
                a.cost_per_day - b.cost_per_day
        );

    } else if (sort === "latency") {

        models.sort(
            (a, b) =>
                a.latency_ms - b.latency_ms
        );

    } else if (sort === "trust") {

        models.sort(
            (a, b) =>
                b.trust_score - a.trust_score
        );
    }

    displayRecommendations(models);
}


/* =========================================
   LOAD ALL MODELS
========================================= */

async function loadAllModels() {

    const container =
        document.getElementById(
            "all-model-results"
        );

    if (!container) {
        return;
    }

    container.innerHTML = `
        <div class="empty-state">
            <div class="empty-icon">⏳</div>
            <h3>Loading models...</h3>
            <p>Please wait.</p>
        </div>
    `;

    try {

        const response =
            await fetch(
                `${API_URL}/models`
            );

        if (!response.ok) {
            throw new Error(
                "Unable to load models"
            );
        }

        const data =
            await response.json();

        allModels =
            Array.isArray(data.models)
                ? data.models
                : [];

        displayAllModels(allModels);

        updateDashboardStats();

    } catch (error) {

        console.error(error);

        container.innerHTML = `
            <div class="empty-state">

                <div class="empty-icon">❌</div>

                <h3>
                    Could not load models
                </h3>

                <p>
                    Make sure FastAPI is running.
                </p>

            </div>
        `;
    }
}


/* =========================================
   DISPLAY ALL MODELS
========================================= */

function displayAllModels(models) {

    const container =
        document.getElementById(
            "all-model-results"
        );

    if (!container) {
        return;
    }

    if (!models.length) {

        container.innerHTML = `
            <div class="empty-state">
                <h3>No models available</h3>
            </div>
        `;

        return;
    }

    let html =
        '<div class="model-grid">';

    models.forEach(model => {

        html += createModelCard(model);

    });

    html += "</div>";

    container.innerHTML = html;
}


/* =========================================
   SEARCH MODELS
========================================= */

function searchModels() {

    const searchInput =
        document.getElementById(
            "modelSearch"
        );

    if (!searchInput) {
        return;
    }

    const search =
        searchInput.value
            .trim()
            .toLowerCase();

    if (!allModels.length) {

        loadAllModels();

        return;
    }

    if (!search) {

        displayAllModels(allModels);

        return;
    }

    const filteredModels =
        allModels.filter(model => {

            const name =
                String(model.name || "")
                    .toLowerCase();

            const category =
                String(model.category || "")
                    .toLowerCase();

            const task =
                String(model.task || "")
                    .toLowerCase();

            return (
                name.includes(search) ||
                category.includes(search) ||
                task.includes(search)
            );
        });

    displayAllModels(filteredModels);
}


/* =========================================
   COMPARE MODELS
========================================= */

function toggleCompare(modelId) {

    const model =
        findModelById(modelId);

    if (!model) {

        alert(
            "Model information not found."
        );

        return;
    }

    const existingIndex =
        selectedModels.findIndex(
            selected =>
                Number(selected.id) ===
                Number(modelId)
        );

    if (existingIndex >= 0) {

        selectedModels.splice(
            existingIndex,
            1
        );

    } else {

        if (selectedModels.length >= 4) {

            alert(
                "You can compare up to 4 models."
            );

            return;
        }

        selectedModels.push(model);
    }

    updateDisplayedCards();

    displayComparison();

    updateDashboardStats();
}


/* =========================================
   FIND MODEL
========================================= */

function findModelById(modelId) {

    let model =
        allModels.find(
            item =>
                Number(item.id) ===
                Number(modelId)
        );

    if (model) {
        return model;
    }

    model =
        currentRecommendations.find(
            item =>
                Number(item.id) ===
                Number(modelId)
        );

    if (model) {
        return model;
    }

    model =
        favoriteModels.find(
            item =>
                Number(item.id) ===
                Number(modelId)
        );

    return model;
}


/* =========================================
   UPDATE CARDS
========================================= */

function updateDisplayedCards() {

    if (currentRecommendations.length > 0) {

        displayRecommendations(
            currentRecommendations
        );
    }

    if (allModels.length > 0) {

        displayAllModels(
            allModels
        );
    }

    displayFavorites();

    updateDashboardStats();
}


/* =========================================
   DISPLAY COMPARISON
========================================= */

function displayComparison() {

    const container =
        document.getElementById(
            "comparison"
        );

    if (!container) {
        return;
    }

    if (selectedModels.length === 0) {

        container.innerHTML = `

            <div class="empty-state">

                <div class="empty-icon">
                    ⚖️
                </div>

                <h3>
                    No models selected
                </h3>

                <p>
                    Select models above to compare them.
                </p>

            </div>

        `;

        return;
    }

    let html = `

        <div class="comparison-wrapper">

            <table class="comparison-table">

                <thead>

                    <tr>

                        <th>
                            Metric
                        </th>
    `;

    selectedModels.forEach(model => {

        html += `
            <th>
                ${escapeHtml(model.name)}
            </th>
        `;
    });

    html += `

                    </tr>

                </thead>

                <tbody>

    `;

    html += createComparisonRow(
        "Category",
        selectedModels.map(
            model => model.category
        )
    );

    html += createComparisonRow(
        "Task",
        selectedModels.map(
            model => model.task
        )
    );

    html += createComparisonRow(
        "Accuracy",
        selectedModels.map(
            model => `${model.accuracy}%`
        )
    );

    html += createComparisonRow(
        "Latency",
        selectedModels.map(
            model => `${model.latency_ms} ms`
        )
    );

    html += createComparisonRow(
        "Cost / Day",
        selectedModels.map(
            model => model.cost_per_day
        )
    );

    html += createComparisonRow(
        "Reliability",
        selectedModels.map(
            model => `${model.reliability}%`
        )
    );

    html += createComparisonRow(
        "Security",
        selectedModels.map(
            model => `${model.security}%`
        )
    );

    html += createComparisonRow(
        "Documentation",
        selectedModels.map(
            model => `${model.documentation}%`
        )
    );

    html += createComparisonRow(
        "Trust Score",
        selectedModels.map(
            model => `${model.trust_score}%`
        )
    );

    html += createComparisonRow(
        "Recommendation Score",
        selectedModels.map(
            model =>
                model.recommendation_score !== undefined
                    ? model.recommendation_score
                    : "N/A"
        )
    );

    html += `

                </tbody>

            </table>

        </div>

    `;

    container.innerHTML = html;
}


/* =========================================
   COMPARISON ROW
========================================= */

function createComparisonRow(
    label,
    values
) {

    let row = `

        <tr>

            <td>
                <strong>
                    ${escapeHtml(label)}
                </strong>
            </td>

    `;

    values.forEach(value => {

        row += `

            <td>
                ${escapeHtml(String(value))}
            </td>

        `;
    });

    row += "</tr>";

    return row;
}


/* =========================================
   MODEL DETAILS
========================================= */

function showModelDetails(modelId) {

    const model =
        findModelById(modelId);

    if (!model) {

        alert(
            "Model information not found."
        );

        return;
    }

    const modal =
        document.getElementById(
            "modelModal"
        );

    const details =
        document.getElementById(
            "modelDetails"
        );

    if (!modal || !details) {

        alert(
            "Model details section is missing."
        );

        return;
    }

    const recommendationScore =
        model.recommendation_score !== undefined
            ? model.recommendation_score
            : "N/A";

    details.innerHTML = `

        <h2 class="details-title">
            ${escapeHtml(model.name)}
        </h2>

        <p class="details-task">
            ${escapeHtml(model.task)}
        </p>

        <span class="category">
            ${escapeHtml(model.category)}
        </span>

        <div class="details-grid">

            <div class="detail-item">
                <span>Model ID</span>
                <strong>#${model.id}</strong>
            </div>

            <div class="detail-item">
                <span>Category</span>
                <strong>${escapeHtml(model.category)}</strong>
            </div>

            <div class="detail-item">
                <span>Accuracy</span>
                <strong>${model.accuracy}%</strong>
            </div>

            <div class="detail-item">
                <span>Latency</span>
                <strong>${model.latency_ms} ms</strong>
            </div>

            <div class="detail-item">
                <span>Daily Cost</span>
                <strong>${model.cost_per_day}</strong>
            </div>

            <div class="detail-item">
                <span>Reliability</span>
                <strong>${model.reliability}%</strong>
            </div>

            <div class="detail-item">
                <span>Security</span>
                <strong>${model.security}%</strong>
            </div>

            <div class="detail-item">
                <span>Documentation</span>
                <strong>${model.documentation}%</strong>
            </div>

            <div class="detail-item">
                <span>Trust Score</span>
                <strong>${model.trust_score}%</strong>
            </div>

        </div>

        <div class="details-score">

            🏆 Recommendation Score:
            ${recommendationScore}

        </div>

    `;

    modal.style.display = "flex";
}


/* =========================================
   CLOSE DETAILS
========================================= */

function closeModelDetails() {

    const modal =
        document.getElementById(
            "modelModal"
        );

    if (modal) {

        modal.style.display = "none";
    }
}


/* =========================================
   FAVORITES
========================================= */

function isFavorite(modelId) {

    return favoriteModels.some(
        model =>
            Number(model.id) ===
            Number(modelId)
    );
}


function toggleFavorite(modelId) {

    const model =
        findModelById(modelId);

    if (!model) {

        alert(
            "Model information not found."
        );

        return;
    }

    const existingIndex =
        favoriteModels.findIndex(
            favorite =>
                Number(favorite.id) ===
                Number(modelId)
        );

    if (existingIndex >= 0) {

        favoriteModels.splice(
            existingIndex,
            1
        );

    } else {

        favoriteModels.push(model);
    }

    localStorage.setItem(
        "aimarketFavorites",
        JSON.stringify(favoriteModels)
    );

    updateDisplayedCards();

    displayFavorites();

    updateDashboardStats();
}


/* =========================================
   DISPLAY FAVORITES
========================================= */

function displayFavorites() {

    const container =
        document.getElementById(
            "favorite-results"
        );

    if (!container) {
        return;
    }

    if (favoriteModels.length === 0) {

        container.innerHTML = `

            <div class="empty-state">

                <div class="empty-icon">
                    ⭐
                </div>

                <h3>
                    No favorite models yet
                </h3>

                <p>
                    Click the Favorite button on a model
                    to save it here.
                </p>

            </div>

        `;

        return;
    }

    let html =
        '<div class="model-grid">';

    favoriteModels.forEach(model => {

        html += createModelCard(model);

    });

    html += "</div>";

    container.innerHTML = html;
}


/* =========================================
   DASHBOARD STATISTICS
========================================= */

function updateDashboardStats() {

    const favoriteCount =
        document.getElementById(
            "favoriteCount"
        );

    const compareCount =
        document.getElementById(
            "compareCount"
        );

    const totalModels =
        document.getElementById(
            "totalModels"
        );

    const bestModel =
        document.getElementById(
            "bestModel"
        );

    if (favoriteCount) {

        favoriteCount.textContent =
            favoriteModels.length;
    }

    if (compareCount) {

        compareCount.textContent =
            selectedModels.length;
    }

    if (totalModels) {

        totalModels.textContent =
            allModels.length;
    }

    if (
        bestModel &&
        allModels.length > 0
    ) {

        const best =
            [...allModels].sort(
                (a, b) =>
                    b.trust_score -
                    a.trust_score
            )[0];

        bestModel.textContent =
            best.name;
    }
}


/* =========================================
   ESCAPE HTML
========================================= */

function escapeHtml(value) {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


/* =========================================
   CLOSE MODAL WHEN CLICKING OUTSIDE
========================================= */

window.addEventListener(
    "click",
    function(event) {

        const modal =
            document.getElementById(
                "modelModal"
            );

        if (
            modal &&
            event.target === modal
        ) {

            closeModelDetails();
        }
    }
);


/* =========================================
   ESCAPE KEY
========================================= */

document.addEventListener(
    "keydown",
    function(event) {

        if (event.key === "Escape") {

            closeModelDetails();
        }
    }
);


/* =========================================
   INITIALIZE
========================================= */

document.addEventListener(
    "DOMContentLoaded",
    function() {

        displayFavorites();

        displayComparison();

        loadAllModels();

        updateDashboardStats();

    }
);
