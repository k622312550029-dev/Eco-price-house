import os
import pandas as pd
import numpy as np

def generate_house_data(filename="data/house_prices.csv", num_samples=1500, random_seed=42):
    np.random.seed(random_seed)
    
    # Create data folder if it doesn't exist
    os.makedirs(os.path.dirname(filename), exist_ok=True)
    
    # Generate features
    area_sqm = np.random.uniform(40.0, 280.0, num_samples).round(1)
    bedrooms = np.random.randint(1, 6, num_samples)
    bathrooms = np.random.randint(1, 5, num_samples)
    # Ensure bedrooms >= bathrooms generally, or at least keep it realistic
    for i in range(num_samples):
        if bathrooms[i] > bedrooms[i] + 1:
            bathrooms[i] = bedrooms[i]
            
    eco_score = np.random.randint(10, 101, num_samples) # 10 to 100 eco rating
    green_space_dist_m = np.random.uniform(10.0, 1500.0, num_samples).round(1)
    city_center_dist_km = np.random.uniform(0.5, 30.0, num_samples).round(1)
    year_built = np.random.randint(1980, 2027, num_samples)
    
    # Base price calculation based on features
    # Price = Base + SizeValue + RoomsValue + EcoPremium - GreenDistancePenalty - CityCenterPenalty + AgePremium
    base_price = 100000
    size_coef = 1750      # $1750 per sqm
    bedroom_coef = 15000  # $15000 per bedroom
    bathroom_coef = 20000 # $20000 per bathroom
    eco_coef = 1500       # $1500 for each eco point (high incentive for green features)
    green_dist_coef = -35 # -$35 per meter away from park
    city_dist_coef = -5500 # -$5500 per km away from city center
    year_coef = 1200      # $1200 per year built (newer houses are more expensive)
    
    price = (
        base_price +
        (area_sqm * size_coef) +
        (bedrooms * bedroom_coef) +
        (bathrooms * bathroom_coef) +
        (eco_score * eco_coef) +
        (green_space_dist_m * green_dist_coef) +
        (city_center_dist_km * city_dist_coef) +
        ((year_built - 1980) * year_coef)
    )
    
    # Add random noise (representing other unmodeled factors like view, specific street, negotiator, etc.)
    noise = np.random.normal(0, 18000, num_samples)
    price = price + noise
    
    # Round price to nearest hundred and make sure minimum price is $60,000
    price = np.clip(price, 60000, None)
    price = np.round(price, -2).astype(int)
    
    # Create DataFrame
    df = pd.DataFrame({
        'area_sqm': area_sqm,
        'bedrooms': bedrooms,
        'bathrooms': bathrooms,
        'eco_score': eco_score,
        'green_space_dist_m': green_space_dist_m,
        'city_center_dist_km': city_center_dist_km,
        'year_built': year_built,
        'price_usd': price
    })
    
    # Save to CSV
    df.to_csv(filename, index=False)
    print(f"Dataset successfully generated with {num_samples} samples and saved to {filename}")
    
    # Print sample data and summary statistics
    print("\nFirst 5 rows:")
    print(df.head())
    print("\nSummary Statistics:")
    print(df.describe())

if __name__ == "__main__":
    generate_house_data()
