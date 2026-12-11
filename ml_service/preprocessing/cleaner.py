"""
Data Cleaner and Preprocessor for AQI Vision
Handles:
1. Schema verification and column renaming
2. Missing value handling
3. Outlier detection and IQR-based winsorization/capping
4. Chronological sorting
"""

import pandas as pd
import numpy as np
import logging

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

# Expected standard pollutant and feature columns
POLLUTANT_COLUMNS = ['pm25', 'pm10', 'no', 'no2', 'nox', 'nh3', 'co', 'so2', 'o3']
TARGET_COLUMN = 'aqi'

def inspect_and_clean_data(file_path: str) -> pd.DataFrame:
    """
    Loads raw/cleaned CSV, validates schema, converts dates, sorts chronologically,
    and applies robust outlier treatment without discarding valid severe events.
    """
    logger.info(f"Loading dataset from {file_path}")
    df = pd.read_csv(file_path)
    
    # Standardize column names to lowercase
    df.columns = [col.strip().lower() for col in df.columns]
    
    # Identify date column
    date_col = None
    for candidate in ['date', 'datetime', 'timestamp']:
        if candidate in df.columns:
            date_col = candidate
            break
            
    if date_col is None:
        raise ValueError("No date/datetime column found in dataset.")
        
    df['date'] = pd.to_datetime(df[date_col])
    
    # Sort chronologically by city and date
    if 'city' in df.columns:
        df = df.sort_values(by=['city', 'date']).reset_index(drop=True)
    else:
        df = df.sort_values(by=['date']).reset_index(drop=True)
        
    # Check for target AQI column
    if TARGET_COLUMN not in df.columns:
        # Fallback: calculate sub-index AQI if missing
        if 'pm25' in df.columns:
            logger.warning("Target 'aqi' not found. Approximating from PM2.5.")
            df[TARGET_COLUMN] = df['pm25'] * 1.5
        else:
            raise ValueError(f"Required target column '{TARGET_COLUMN}' missing.")

    # Remove strict duplicate rows
    initial_len = len(df)
    subset_cols = [c for c in ['city', 'date'] if c in df.columns]
    if subset_cols:
        df = df.drop_duplicates(subset=subset_cols).reset_index(drop=True)
    else:
        df = df.drop_duplicates().reset_index(drop=True)
    dropped_dups = initial_len - len(df)
    if dropped_dups > 0:
        logger.info(f"Dropped {dropped_dups} duplicate records.")

    # Numerical feature columns present in dataframe
    numeric_cols = [col for col in POLLUTANT_COLUMNS if col in df.columns]
    
    # Impute missing values with group median (by city) or global median
    for col in numeric_cols + [TARGET_COLUMN]:
        if df[col].isnull().sum() > 0:
            if 'city' in df.columns:
                df[col] = df.groupby('city')[col].transform(lambda x: x.fillna(x.median()))
            df[col] = df[col].fillna(df[col].median())

    # Treat negative or physically impossible values
    for col in numeric_cols:
        df[col] = df[col].clip(lower=0.0)
    df[TARGET_COLUMN] = df[TARGET_COLUMN].clip(lower=0.0, upper=500.0)

    # IQR Outlier Capping (Winsorization at Q3 + 3*IQR to preserve genuine severe smog events)
    for col in numeric_cols:
        q25 = df[col].quantile(0.25)
        q75 = df[col].quantile(0.75)
        iqr = q75 - q25
        upper_cap = q75 + 3.0 * iqr
        df[col] = df[col].clip(upper=min(upper_cap, 1000.0))

    logger.info(f"Dataset cleaned successfully. Rows: {len(df)}, Columns: {list(df.columns)}")
    return df

if __name__ == "__main__":
    import os
    data_path = os.path.join(os.path.dirname(__file__), "..", "data", "dataset", "city_day.csv")
    cleaned_df = inspect_and_clean_data(data_path)
    print(cleaned_df.head(2))
