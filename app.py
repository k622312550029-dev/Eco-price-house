import os
import json
import joblib
import pandas as pd
from flask import Flask, request, jsonify, render_template

app = Flask(__name__)

# Paths
MODEL_PATHS = {
    'Linear Regression': "model/Linear_Regression.joblib",
    'Random Forest Regressor': "model/Random_Forest_Regressor.joblib",
    'Gradient Boosting Regressor': "model/Gradient_Boosting_Regressor.joblib"
}
SCALER_PATH = "model/scaler.joblib"
METRICS_PATH = "model/model_metrics.json"

def ensure_model_is_trained():
    # If any model file doesn't exist, generate data and train
    missing_models = any(not os.path.exists(path) for path in MODEL_PATHS.values())
    if missing_models or not os.path.exists(SCALER_PATH) or not os.path.exists(METRICS_PATH):
        print("Model components missing. Automatically generating data and training...")
        
        # Check if data exists, if not generate it
        if not os.path.exists("data/house_prices.csv"):
            from generate_data import generate_house_data
            generate_house_data()
            
        from train_model import train_and_select_model
        train_and_select_model()

# Ensure model is ready when app starts
ensure_model_is_trained()

# Load models, scaler, and metrics
models = {name: joblib.load(path) for name, path in MODEL_PATHS.items()}
scaler = joblib.load(SCALER_PATH)
with open(METRICS_PATH, 'r') as f:
    metrics = json.load(f)

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json()
        
        # Extract features and selected algorithm
        algorithm = data.get('algorithm', 'Linear Regression')
        
        area_sqm = float(data.get('area_sqm'))
        bedrooms = int(data.get('bedrooms'))
        bathrooms = int(data.get('bathrooms'))
        eco_score = int(data.get('eco_score'))
        green_space_dist_m = float(data.get('green_space_dist_m'))
        city_center_dist_km = float(data.get('city_center_dist_km'))
        year_built = int(data.get('year_built'))
        
        # Order of columns matching the training features
        features = pd.DataFrame([{
            'area_sqm': area_sqm,
            'bedrooms': bedrooms,
            'bathrooms': bathrooms,
            'eco_score': eco_score,
            'green_space_dist_m': green_space_dist_m,
            'city_center_dist_km': city_center_dist_km,
            'year_built': year_built
        }])
        
        # Scale features
        features_scaled = scaler.transform(features)
        
        # Select model and predict
        selected_model = models.get(algorithm, models['Linear Regression'])
        prediction = selected_model.predict(features_scaled)[0]
        
        # Add some comparative insights for premium UX
        avg_price = metrics.get('average_price', 300000)
        percentage_difference = ((prediction - avg_price) / avg_price) * 100
        
        # Generate an Eco Badge rating: A+ (>=90), A (>=80), B (>=60), C (>=40), D (<40)
        if eco_score >= 90:
            eco_badge = "A+"
            eco_badge_desc = "Excellent Sustainability"
        elif eco_score >= 80:
            eco_badge = "A"
            eco_badge_desc = "High Sustainability"
        elif eco_score >= 60:
            eco_badge = "B"
            eco_badge_desc = "Good Eco Features"
        elif eco_score >= 40:
            eco_badge = "C"
            eco_badge_desc = "Moderate Eco Features"
        else:
            eco_badge = "D"
            eco_badge_desc = "Low Sustainability"
            
        return jsonify({
            'success': True,
            'predicted_price': float(round(prediction, -2)), # round to nearest hundred and convert to float
            'eco_badge': eco_badge,
            'eco_badge_desc': eco_badge_desc,
            'percentage_diff_from_avg': round(percentage_difference, 1),
            'average_price': avg_price
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@app.route('/api/metrics', methods=['GET'])
def get_metrics():
    return jsonify(metrics)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
