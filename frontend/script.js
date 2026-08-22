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

    const task =
        document.getElementById("task").value.trim();

    const budget =
        document.getElementById("budget").value;

    const results =
        document.getElementById("results");


    if (!task) {

        results.innerHTML = `
            <div class="empty-state">
                <h3>Please enter an AI task</h3>
                <p>Example: Fake Review Detection</p>
            </div>
        `;

        return;
    }


    if (!budget) {

        results.innerHTML = `
            <div class="empty-state">
                <h3>Please enter your budget</h3>
                <p>Example: 300</p>
            </div>
        `;

        return;
    }


    results.innerHTML = `
        <div class="empty-state">
            <h3>Finding AI models...</h3>
            <p>Please wait.</p>
        </div>
    `;


    try {

        const url =
            `${API_URL}/recommend?task=${encodeURIComponent(task)}&budget=${encodeURIComponent(budget)}`;


        const response =
            await fetch(url);


        if (!response.ok) {

            throw new Error(
                "Recommendation request failed"
            );

        }


        const data =
            await response.json();


        currentRecommendations =
            data.recommendations || [];


        displayRecommendations(
            currentRecommendations
        );


    } catch (error) {

        console.error(error);


        results.innerHTML = `
            <div class="empty-state">

                <h3>
                    Backend connection failed
                </h3>

                <p>
                    The AI Market backend could not be reached.
                    Please try again.
                </p>

            </div>
        `;

    }

}


/* =========================================
   DISPLAY RECOMMENDATIONS
========================================= */

function displayRecommendations(models) {

    const results =
        document.getElementById("results");


    if (!models || models.length === 0) {

        results.innerHTML = `
            <div class="empty-state">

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


    let html =
        '<div class="model-grid">';


    models.forEach(model => {

        html += createModelCard(model);

    });


    html += "</div>";


    results.innerHTML = html;

}


/* =========================================
   CREATE MODEL CARD
========================================= */

function createModelCard(model) {

    const isSelected =
        selectedModels.some(
            selected =>
                selected.id === model.id
        );


    const favorite =
        isFavorite(model.id);


    const recommendationScore =
        model.recommendation_score !== undefined
            ? model.recommendation_score
            : "N/A";


    return `

        <div class="model-card">

            <h3>
                ${model.name}
            </h3>


            <span class="category">
                ${model.category}
            </span>


            <p>
                <strong>Task:</strong>
                ${model.task}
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

                View Details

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

    `;

}


/* =========================================
   FILTER AND SORT
========================================= */

function applyFilters() {

    let models =
        [...currentRecommendations];


    const category =
        document.getElementById(
            "categoryFilter"
        ).value;


    const sort =
        document.getElementById(
            "sortFilter"
        ).value;


    if (category !== "all") {

        models =
            models.filter(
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

    }


    else if (sort === "accuracy") {

        models.sort(
            (a, b) =>
                b.accuracy -
                a.accuracy
        );

    }


    else if (sort === "cost") {

        models.sort(
            (a, b) =>
                a.cost_per_day -
                b.cost_per_day
        );

    }


    else if (sort === "latency") {

        models.sort(
            (a, b) =>
                a.latency_ms -
                b.latency_ms
        );

    }


    else if (sort === "trust") {

        models.sort(
            (a, b) =>
                b.trust_score -
                a.trust_score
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
            data.models || [];


        displayAllModels(allModels);

    }


    catch (error) {

        console.error(error);


        container.innerHTML = `
            <div class="empty-state">

                <h3>
                    Could not load models
                </h3>

                <p>
                    The backend could not be reached.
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
                selected.id === modelId
        );


    if (existingIndex >= 0) {

        selectedModels.splice(
            existingIndex,
            1
        );

    }


    else {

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

}


function findModelById(modelId) {

    let model =
        allModels.find(
            item =>
                item.id === modelId
        );


    if (model) {

        return model;

    }


    model =
        currentRecommendations.find(
            item =>
                item.id === modelId
        );


    if (model) {

        return model;

    }


    model =
        favoriteModels.find(
            item =>
                item.id === modelId
        );


    return model;

}


/* =========================================
   UPDATE CARDS
========================================= */

function updateDisplayedCards() {

    if (
        currentRecommendations.length > 0
    ) {

        displayRecommendations(
            currentRecommendations
        );

    }


    if (
        allModels.length > 0
    ) {

        displayAllModels(
            allModels
        );

    }


    displayFavorites();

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
                    VS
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
                ${model.name}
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
            model =>
                model.category
        )
    );


    html += createComparisonRow(
        "Task",
        selectedModels.map(
            model =>
                model.task
        )
    );


    html += createComparisonRow(
        "Accuracy",
        selectedModels.map(
            model =>
                `${model.accuracy}%`
        )
    );


    html += createComparisonRow(
        "Latency",
        selectedModels.map(
            model =>
                `${model.latency_ms} ms`
        )
    );


    html += createComparisonRow(
        "Cost / Day",
        selectedModels.map(
            model =>
                `${model.cost_per_day}`
        )
    );


    html += createComparisonRow(
        "Reliability",
        selectedModels.map(
            model =>
                `${model.reliability}%`
        )
    );


    html += createComparisonRow(
        "Security",
        selectedModels.map(
            model =>
                `${model.security}%`
        )
    );


    html += createComparisonRow(
        "Documentation",
        selectedModels.map(
            model =>
                `${model.documentation}%`
        )
    );


    html += createComparisonRow(
        "Trust Score",
        selectedModels.map(
            model =>
                `${model.trust_score}%`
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


function createComparisonRow(
    label,
    values
) {

    let row = `

        <tr>

            <td>
                ${label}
            </td>

    `;


    values.forEach(value => {

        row += `

            <td>
                ${value}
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
            ${model.name}
        </h2>


        <p class="details-task">
            ${model.task}
        </p>


        <span class="category">
            ${model.category}
        </span>


        <div class="details-grid">


            <div class="detail-item">

                <span>
                    Model ID
                </span>

                <strong>
                    #${model.id}
                </strong>

            </div>


            <div class="detail-item">

                <span>
                    Category
                </span>

                <strong>
                    ${model.category}
                </strong>

            </div>


            <div class="detail-item">

                <span>
                    Accuracy
                </span>

                <strong>
                    ${model.accuracy}%
                </strong>

            </div>


            <div class="detail-item">

                <span>
                    Latency
                </span>

                <strong>
                    ${model.latency_ms} ms
                </strong>

            </div>


            <div class="detail-item">

                <span>
                    Daily Cost
                </span>

                <strong>
                    ${model.cost_per_day}
                </strong>

            </div>


            <div class="detail-item">

                <span>
                    Reliability
                </span>

                <strong>
                    ${model.reliability}%
                </strong>

            </div>


            <div class="detail-item">

                <span>
                    Security
                </span>

                <strong>
                    ${model.security}%
                </strong>

            </div>


            <div class="detail-item">

                <span>
                    Documentation
                </span>

                <strong>
                    ${model.documentation}%
                </strong>

            </div>


            <div class="detail-item">

                <span>
                    Trust Score
                </span>

                <strong>
                    ${model.trust_score}%
                </strong>

            </div>


        </div>


        <div class="details-score">

            Recommendation Score:
            ${recommendationScore}

        </div>

    `;


    modal.style.display = "flex";

}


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
            model.id === modelId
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
                favorite.id === modelId
        );


    if (existingIndex >= 0) {

        favoriteModels.splice(
            existingIndex,
            1
        );

    }


    else {

        favoriteModels.push(model);

    }


    localStorage.setItem(
        "aimarketFavorites",
        JSON.stringify(favoriteModels)
    );


    updateDisplayedCards();

    displayFavorites();

}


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
   CLOSE MODAL BY CLICKING OUTSIDE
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
   ESC KEY CLOSES MODAL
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
   START FAVORITES
========================================= */

document.addEventListener(
    "DOMContentLoaded",
    function() {

        displayFavorites();

    }
);


/* =========================================
   SEARCH MODELS
========================================= */

function searchModels() {

    const searchInput =
        document.getElementById("modelSearch");


    if (!searchInput) {

        return;

    }


    const search =
        searchInput.value.trim().toLowerCase();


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
                String(model.name || "").toLowerCase();


            const category =
                String(model.category || "").toLowerCase();


            const task =
                String(model.task || "").toLowerCase();


            return (
                name.includes(search) ||
                category.includes(search) ||
                task.includes(search)
            );

        });


    displayAllModels(filteredModels);

}
