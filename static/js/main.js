/* -------------------------------------------------------------
   EcoHabitat JS Controller
   Handles form submission, API requests, animations,
   and real-time interactive SVG updates.
------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements - Inputs
    const form = document.getElementById('predictor-form');
    const areaInput = document.getElementById('area_sqm');
    const ecoInput = document.getElementById('eco_score');
    const greenSpaceInput = document.getElementById('green_space_dist_m');
    const cityCenterInput = document.getElementById('city_center_dist_km');
    const yearInput = document.getElementById('year_built');
    
    // DOM Elements - Value Displays
    const areaVal = document.getElementById('area-val');
    const ecoVal = document.getElementById('eco-val');
    const greenSpaceVal = document.getElementById('green-dist-val');
    const cityCenterVal = document.getElementById('city-dist-val');
    const yearVal = document.getElementById('year-val');
    
    // DOM Elements - Outputs
    const priceOutput = document.getElementById('price-output');
    const comparisonSub = document.getElementById('comparison-sub');
    const comparisonText = document.getElementById('comparison-text');
    const ecoBadgeCard = document.getElementById('eco-badge-card');
    const ecoBadgeVal = document.getElementById('eco-badge-val');
    const ecoBadgeDesc = document.getElementById('eco-badge-desc');
    
    // DOM Elements - Metadata & Charts
    const r2ScoreBadge = document.getElementById('r2-score-badge');
    const modelNameDisplay = document.getElementById('model-name');
    const datasetSizeDisplay = document.getElementById('dataset-size');
    const maeScoreDisplay = document.getElementById('mae-score');
    const importanceList = document.getElementById('importance-list');
    
    // DOM Elements - Interactive SVG
    const houseBody = document.getElementById('house-body');
    const houseRoof = document.getElementById('house-roof');
    const solarPanels = document.getElementById('solar-panels');
    const windTurbine = document.getElementById('wind-turbine');
    const turbineBlades = document.getElementById('turbine-blades');
    const extraTree = document.getElementById('extra-tree');
    
    // Keep track of current values for real-time calculations
    let currentPrice = 450000;
    
    // User-friendly mappings for feature columns
    const featureLabels = {
        'area_sqm': 'Living Area (sqm)',
        'bedrooms': 'Bedrooms Count',
        'bathrooms': 'Bathrooms Count',
        'eco_score': 'Sustainability Rating',
        'green_space_dist_m': 'Distance to Green Spaces',
        'city_center_dist_km': 'Distance to City Center',
        'year_built': 'Year Built'
    };

    // 1. Initialise Button Groups (Bedrooms & Bathrooms)
    setupButtonGroup('bedrooms-group', 'bedrooms');
    setupButtonGroup('bathrooms-group', 'bathrooms');
    
    function setupButtonGroup(groupId, hiddenInputId) {
        const group = document.getElementById(groupId);
        const hiddenInput = document.getElementById(hiddenInputId);
        const buttons = group.querySelectorAll('.btn-select');
        
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                buttons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                hiddenInput.value = btn.dataset.val;
            });
        });
    }

    // 2. Real-time Input Listeners (Updates text & SVG graphics only - No auto-predict)
    areaInput.addEventListener('input', () => {
        areaVal.textContent = `${areaInput.value} m²`;
        updateHouseSVG();
    });
    
    ecoInput.addEventListener('input', () => {
        ecoVal.textContent = `${ecoInput.value}/100`;
        updateHouseSVG();
    });
    
    greenSpaceInput.addEventListener('input', () => {
        greenSpaceVal.textContent = greenSpaceInput.value >= 1000 
            ? `${(greenSpaceInput.value / 1000).toFixed(1)} km` 
            : `${greenSpaceInput.value} m`;
        updateHouseSVG();
    });
    
    cityCenterInput.addEventListener('input', () => {
        cityCenterVal.textContent = `${cityCenterInput.value} km`;
    });
    
    yearInput.addEventListener('input', () => {
        yearVal.textContent = yearInput.value;
        updateHouseSVG();
    });

    // 3. Interactive SVG Visualizer Functions
    function updateHouseSVG() {
        // A. Scale House Size dynamically based on Area (sqm)
        // Original: width=160, x=120, roof center=200
        const area = parseFloat(areaInput.value);
        const minArea = 40, maxArea = 280;
        const minWidth = 110, maxWidth = 210;
        
        const width = minWidth + ((area - minArea) / (maxArea - minArea)) * (maxWidth - minWidth);
        const x = 200 - (width / 2);
        
        houseBody.setAttribute('width', width);
        houseBody.setAttribute('x', x);
        
        // Update roof points to match house body boundaries
        // Original roof center: 200. Roof overhangs body by 15px on each side
        const roofOverhang = 15;
        const roofLeft = x - roofOverhang;
        const roofRight = x + width + roofOverhang;
        houseRoof.setAttribute('points', `${roofLeft},120 200,50 ${roofRight},120`);
        
        // Adjust windows positions to stay centered on the house body
        const leftWindow = document.querySelector('#windows-group rect:nth-child(1)');
        const rightWindow = document.querySelector('#windows-group rect:nth-child(2)');
        
        // Position windows relative to body margins
        if (leftWindow && rightWindow) {
            const margin = 20;
            const windowWidth = 28;
            leftWindow.setAttribute('x', x + margin);
            rightWindow.setAttribute('x', x + width - margin - windowWidth);
        }
        
        // B. Sustainability: Solar Panels & Wind Turbine visibility
        const ecoScore = parseInt(ecoInput.value);
        
        // Solar panels appear at Eco Score >= 60
        if (ecoScore >= 60) {
            solarPanels.style.opacity = 1;
            // Align solar panels to new roof width
            const leftSolar = document.querySelector('#solar-panels polygon:nth-child(1)');
            const rightSolar = document.querySelector('#solar-panels polygon:nth-child(2)');
            if (leftSolar && rightSolar) {
                // Approximate positions along the sloped roof
                leftSolar.setAttribute('points', `${x + 15},110 ${200 - 10},70 ${200 - 10},110`);
                rightSolar.setAttribute('points', `${200 + 10},110 ${200 + 10},70 ${x + width - 15},110`);
            }
        } else {
            solarPanels.style.opacity = 0;
        }
        
        // Wind turbine appears at Eco Score >= 80
        if (ecoScore >= 80) {
            windTurbine.style.opacity = 1;
            turbineBlades.classList.add('spinning');
        } else {
            windTurbine.style.opacity = 0;
            turbineBlades.classList.remove('spinning');
        }
        
        // C. Nature: Trees density based on green space distance
        const greenDist = parseInt(greenSpaceInput.value);
        // If parks are close, trees are lush and green
        if (greenDist <= 250) {
            extraTree.style.opacity = 1;
        } else if (greenDist <= 600) {
            extraTree.style.opacity = 0.5;
        } else {
            extraTree.style.opacity = 0.1;
        }
        
        // D. Year Built: Change house style colors (Modern houses are clean grey/white, older are warmer tones)
        const year = parseInt(yearInput.value);
        const houseGradient = document.getElementById('houseGrad');
        if (houseGradient) {
            const stops = houseGradient.querySelectorAll('stop');
            if (year >= 2018) {
                // Ultra-modern cool gray
                stops[0].setAttribute('stop-color', '#F5F7FA');
                stops[1].setAttribute('stop-color', '#E4E8F0');
            } else if (year >= 2000) {
                // Classic crisp white
                stops[0].setAttribute('stop-color', '#FFFFFF');
                stops[1].setAttribute('stop-color', '#ECEFF1');
            } else {
                // Warm retro stucco/brick tone
                stops[0].setAttribute('stop-color', '#FFF9C4');
                stops[1].setAttribute('stop-color', '#FFF59D');
            }
        }
    }

    // 4. API Model Valuation Request
    function calculateValuation() {
        performPredictFetch();
    }
    
    function performPredictFetch() {
        const algorithmChoice = document.getElementById('algorithm').value;
        const payload = {
            algorithm: algorithmChoice,
            area_sqm: parseFloat(areaInput.value),
            bedrooms: parseInt(document.getElementById('bedrooms').value),
            bathrooms: parseInt(document.getElementById('bathrooms').value),
            eco_score: parseInt(ecoInput.value),
            green_space_dist_m: parseFloat(greenSpaceInput.value),
            city_center_dist_km: parseFloat(cityCenterInput.value),
            year_built: parseInt(yearInput.value)
        };
        
        fetch('/api/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                animatePrice(data.predicted_price);
                updateEcoBadge(data.eco_badge, data.eco_badge_desc);
                updateComparison(data.percentage_diff_from_avg);
            } else {
                console.error("Valuation calculation failed: ", data.error);
            }
        })
        .catch(err => console.error("Error connecting to prediction server: ", err));
    }

    // Algorithm selection listener to dynamically update AI Stats display on dropdown change
    const algoSelect = document.getElementById('algorithm');
    algoSelect.addEventListener('change', () => {
        if (modelMetrics) {
            updateModelUI(algoSelect.value);
        }
    });
    
    // Smooth price counter animation
    function animatePrice(targetPrice) {
        const duration = 800; // ms
        const startTime = performance.now();
        const startPrice = currentPrice;
        
        function updateCounter(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Ease out cubic
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            
            const stepPrice = Math.round(startPrice + (targetPrice - startPrice) * easeProgress);
            priceOutput.textContent = stepPrice.toLocaleString('en-US');
            
            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            } else {
                currentPrice = targetPrice;
                priceOutput.textContent = targetPrice.toLocaleString('en-US');
            }
        }
        
        requestAnimationFrame(updateCounter);
    }
    
    // Eco Badge design states
    function updateEcoBadge(badge, desc) {
        ecoBadgeVal.textContent = badge;
        ecoBadgeDesc.textContent = desc;
        
        // Remove old badge classes
        ecoBadgeCard.style.background = '';
        
        // Apply matching color configurations
        let gradient = 'var(--badge-b)'; // default
        if (badge === 'A+') {
            gradient = 'var(--badge-aplus)';
        } else if (badge === 'A') {
            gradient = 'var(--badge-a)';
        } else if (badge === 'B') {
            gradient = 'var(--badge-b)';
        } else if (badge === 'C') {
            gradient = 'var(--badge-c)';
        } else if (badge === 'D') {
            gradient = 'var(--badge-d)';
        }
        
        ecoBadgeCard.style.background = gradient;
    }
    
    // Comparison display states
    function updateComparison(percentageDiff) {
        comparisonSub.className = 'price-compare-sub';
        
        if (percentageDiff > 0) {
            comparisonSub.classList.add('above');
            comparisonText.textContent = `+${percentageDiff}% above market average`;
            comparisonSub.querySelector('i').className = 'fa-solid fa-arrow-trend-up';
        } else if (percentageDiff < 0) {
            comparisonSub.classList.add('below');
            comparisonText.textContent = `${percentageDiff}% below market average`;
            comparisonSub.querySelector('i').className = 'fa-solid fa-arrow-trend-down';
        } else {
            comparisonText.textContent = `Equal to market average`;
            comparisonSub.querySelector('i').className = 'fa-solid fa-check-double';
        }
    }

    // Global metrics store
    let modelMetrics = null;

    // 5. Fetch ML Model Metadata on load
    function fetchModelMetrics() {
        fetch('/api/metrics')
        .then(response => response.json())
        .then(metrics => {
            modelMetrics = metrics;
            
            // Initialise UI stats with selected dropdown model
            const currentAlgo = document.getElementById('algorithm').value;
            updateModelUI(currentAlgo);
        })
        .catch(err => {
            console.error("Could not load model metrics: ", err);
            importanceList.innerHTML = `<div class="loading-spinner">Error loading AI stats. Ensure server is running.</div>`;
        });
    }

    function updateModelUI(selectedAlgo) {
        if (!modelMetrics || !modelMetrics[selectedAlgo]) return;
        
        const algoStats = modelMetrics[selectedAlgo];
        
        // Update UI elements with selected model statistics
        r2ScoreBadge.textContent = `${(algoStats.r2_score * 100).toFixed(1)}%`;
        modelNameDisplay.textContent = algoStats.algorithm_name;
        datasetSizeDisplay.textContent = `${modelMetrics.dataset_size.toLocaleString()} houses`;
        maeScoreDisplay.textContent = `$${Math.round(algoStats.mae).toLocaleString()}`;
        
        // Build feature importances chart
        buildFeatureChart(algoStats.feature_importances);
    }
    
    function buildFeatureChart(importances) {
        importanceList.innerHTML = '';
        
        // Sort features by importance score descending
        const sortedFeatures = Object.entries(importances).sort((a, b) => b[1] - a[1]);
        
        // Find max importance score to scale progress widths
        const maxScore = sortedFeatures[0][1];
        
        sortedFeatures.forEach(([feature, score]) => {
            const friendlyName = featureLabels[feature] || feature;
            const percentage = maxScore > 0 ? (score / maxScore) * 100 : 0;
            const relativeValue = (score * 100).toFixed(1);
            
            const row = document.createElement('div');
            row.className = 'feature-bar-row';
            
            // Highlight sustainability items with blue color coding
            if (feature === 'eco_score' || feature === 'green_space_dist_m') {
                row.classList.add('eco-highlight');
            }
            
            row.innerHTML = `
                <span class="feat-label">${friendlyName}</span>
                <div class="feat-bar-bg">
                    <div class="feat-bar-fill" style="width: 0%"></div>
                </div>
                <span class="feat-pct">${relativeValue}%</span>
            `;
            
            importanceList.appendChild(row);
            
            // Trigger animation in next frame
            setTimeout(() => {
                const fillBar = row.querySelector('.feat-bar-fill');
                if (fillBar) {
                    fillBar.style.width = `${percentage}%`;
                }
            }, 100);
        });
    }

    // 6. Handle Form Submit (Predict when clicked)
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        calculateValuation();
    });

    // Run Initialisations
    updateHouseSVG();
    fetchModelMetrics();
    // Do NOT auto-predict on load, let output start as a placeholder until the user clicks calculate
});
