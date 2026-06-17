import os
import json
import pandas as pd
import numpy as np
import joblib
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.metrics import r2_score, mean_absolute_error, root_mean_squared_error

def train_and_select_model(data_path="data/house_prices.csv", model_dir="model"):
    # Ensure model directory exists
    os.makedirs(model_dir, exist_ok=True)
    
    # Load data
    if not os.path.exists(data_path):
        raise FileNotFoundError(f"Dataset not found at {data_path}. Please run generate_data.py first.")
        
    df = pd.read_csv(data_path)
    
    # Define features and target
    feature_cols = [
        'area_sqm', 
        'bedrooms', 
        'bathrooms', 
        'eco_score', 
        'green_space_dist_m', 
        'city_center_dist_km', 
        'year_built'
    ]
    target_col = 'price_usd'
    
    X = df[feature_cols]
    y = df[target_col]
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # Fit and evaluate models
    models = {
        'Linear Regression': LinearRegression(),
        'Random Forest Regressor': RandomForestRegressor(n_estimators=100, random_state=42),
        'Gradient Boosting Regressor': GradientBoostingRegressor(n_estimators=100, random_state=42)
    }
    
    # Save the scaler
    scaler_path = os.path.join(model_dir, "scaler.joblib")
    joblib.dump(scaler, scaler_path)
    print(f"Scaler saved to {scaler_path}")
    
    # Store metrics for all models
    all_metrics = {
        'dataset_size': len(df),
        'average_price': round(float(df[target_col].mean()), 2)
    }
    
    print("Training, evaluating, and saving models...")
    for name, model in models.items():
        # Train model
        model.fit(X_train_scaled, y_train)
        
        # Predict on test set
        y_pred = model.predict(X_test_scaled)
        
        # Evaluate
        r2 = r2_score(y_test, y_pred)
        mae = mean_absolute_error(y_test, y_pred)
        rmse = root_mean_squared_error(y_test, y_pred)
        
        print(f"{name}:")
        print(f"  R2 Score: {r2:.4f}")
        print(f"  MAE: ${mae:.2f}")
        print(f"  RMSE: ${rmse:.2f}")
        
        # Save this specific model
        model_filename = name.replace(" ", "_") + ".joblib"
        model_path = os.path.join(model_dir, model_filename)
        joblib.dump(model, model_path)
        print(f"  Model saved to {model_path}")
        
        # Extract feature importances
        feature_importances = {}
        if hasattr(model, 'feature_importances_'):
            importances = model.feature_importances_
            for col, imp in zip(feature_cols, importances):
                feature_importances[col] = float(imp)
        elif hasattr(model, 'coef_'):
            coefs = np.abs(model.coef_)
            total_coef = sum(coefs)
            normalized_coefs = coefs / total_coef if total_coef > 0 else coefs
            for col, imp in zip(feature_cols, normalized_coefs):
                feature_importances[col] = float(imp)
                
        # Store metrics in the output dictionary
        all_metrics[name] = {
            'algorithm_name': name,
            'r2_score': round(r2, 4),
            'mae': round(mae, 2),
            'rmse': round(rmse, 2),
            'feature_importances': feature_importances
        }
            
    # Save metrics JSON
    metrics_path = os.path.join(model_dir, "model_metrics.json")
    with open(metrics_path, 'w') as f:
        json.dump(all_metrics, f, indent=4)
    print(f"All model metrics saved to {metrics_path}")

if __name__ == "__main__":
    # Note: scikit-learn splitter train_test_split takes random_state, not random_seed. 
    # Let me make a correction in the code content above! 
    # Let's write it with random_state=42.
    train_and_select_model()
