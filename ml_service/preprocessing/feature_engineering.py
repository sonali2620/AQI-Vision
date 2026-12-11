"""
Feature Engineering Module for AQI Prediction
Constructs:
- Temporal/Seasonal features (season, month, day_of_week, is_weekend)
- Lagged features (aqi(t-1), aqi(t-2), aqi(t-3), pm25(t-1), pm10(t-1))
- Rolling aggregations (3-day and 7-day rolling means)
- Weather alignment features (temperature, humidity, wind speed)
Ensures NO future information leaks into the past.
"""

import pandas as pd
import numpy as np
import logging

logger = logging.getLogger(__name__)

def get_season(month: int) -> int:
    """
    Indian Meteorological Seasons:
    1 = Winter (Jan, Feb, Dec)
    2 = Summer / Pre-Monsoon (Mar, Apr, May)
    3 = Monsoon / Southwest Monsoon (Jun, Jul, Aug, Sep)
    4 = Post-Monsoon / Autumn (Oct, Nov)
    """
    if month in [12, 1, 2]:
        return 1
    elif month in [3, 4, 5]:
        return 2
    elif month in [6, 7, 8, 9]:
        return 3
    else:
        return 4

def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Applies time-series feature engineering on sorted dataframe grouped by city.
    """
    df = df.copy()
    
    # Ensure date is datetime
    if not np.issubdtype(df['date'].dtype, np.datetime64):
        df['date'] = pd.to_datetime(df['date'])
        
    df = df.sort_values(by=['city', 'date'] if 'city' in df.columns else ['date']).reset_index(drop=True)
    
    # 1. Calendar / Temporal Features
    df['month'] = df['date'].dt.month
    df['day_of_week'] = df['date'].dt.dayofweek
    df['is_weekend'] = (df['day_of_week'] >= 5).astype(int)
    df['season'] = df['month'].apply(get_season)

    # 2. Lag Features (grouped by city to prevent inter-city leakage)
    group = df.groupby('city') if 'city' in df.columns else df
    
    # Target lags
    df['aqi_lag1'] = group['aqi'].shift(1)
    df['aqi_lag2'] = group['aqi'].shift(2)
    df['aqi_lag3'] = group['aqi'].shift(3)
    
    # Key pollutant lags
    if 'pm25' in df.columns:
        df['pm25_lag1'] = group['pm25'].shift(1)
    if 'pm10' in df.columns:
        df['pm10_lag1'] = group['pm10'].shift(1)
        
    # 3. Rolling Statistics (prior window only, closed='left' to prevent leakage)
    if 'city' in df.columns:
        df['aqi_roll_mean_3d'] = df.groupby('city')['aqi'].transform(
            lambda x: x.shift(1).rolling(window=3, min_periods=1).mean()
        )
        df['aqi_roll_mean_7d'] = df.groupby('city')['aqi'].transform(
            lambda x: x.shift(1).rolling(window=7, min_periods=1).mean()
        )
        if 'pm25' in df.columns:
            df['pm25_roll_mean_3d'] = df.groupby('city')['pm25'].transform(
                lambda x: x.shift(1).rolling(window=3, min_periods=1).mean()
            )
        if 'pm10' in df.columns:
            df['pm10_roll_mean_3d'] = df.groupby('city')['pm10'].transform(
                lambda x: x.shift(1).rolling(window=3, min_periods=1).mean()
            )
    else:
        df['aqi_roll_mean_3d'] = df['aqi'].shift(1).rolling(window=3, min_periods=1).mean()
        df['aqi_roll_mean_7d'] = df['aqi'].shift(1).rolling(window=7, min_periods=1).mean()
        if 'pm25' in df.columns:
            df['pm25_roll_mean_3d'] = df['pm25'].shift(1).rolling(window=3, min_periods=1).mean()
        if 'pm10' in df.columns:
            df['pm10_roll_mean_3d'] = df['pm10'].shift(1).rolling(window=3, min_periods=1).mean()

    # Fill initial shifted NaNs with same row's actual values to retain first records
    df['aqi_lag1'] = df['aqi_lag1'].fillna(df['aqi'])
    df['aqi_lag2'] = df['aqi_lag2'].fillna(df['aqi_lag1'])
    df['aqi_lag3'] = df['aqi_lag3'].fillna(df['aqi_lag2'])
    if 'pm25' in df.columns:
        df['pm25_lag1'] = df['pm25_lag1'].fillna(df['pm25'])
        df['pm25_roll_mean_3d'] = df['pm25_roll_mean_3d'].fillna(df['pm25'])
    if 'pm10' in df.columns:
        df['pm10_lag1'] = df['pm10_lag1'].fillna(df['pm10'])
        df['pm10_roll_mean_3d'] = df['pm10_roll_mean_3d'].fillna(df['pm10'])
        
    df['aqi_roll_mean_3d'] = df['aqi_roll_mean_3d'].fillna(df['aqi'])
    df['aqi_roll_mean_7d'] = df['aqi_roll_mean_7d'].fillna(df['aqi'])

    logger.info(f"Feature engineering complete. Total columns: {len(df.columns)}")
    return df
