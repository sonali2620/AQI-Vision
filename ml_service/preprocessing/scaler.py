"""
Feature Scaling Module for AQI Prediction
Uses RobustScaler or StandardScaler to normalize features while remaining resilient to extreme smog events.
Supports model artifact serialization and loading.
"""

import os
import joblib
import pandas as pd
from sklearn.preprocessing import RobustScaler, StandardScaler
import logging

logger = logging.getLogger(__name__)

class FeatureScaler:
    def __init__(self, scaler_type: str = "robust"):
        self.scaler_type = scaler_type
        if scaler_type == "robust":
            self.scaler = RobustScaler()
        else:
            self.scaler = StandardScaler()
        self.feature_names = []

    def fit_transform(self, df: pd.DataFrame, feature_cols: list) -> pd.DataFrame:
        self.feature_names = feature_cols
        scaled_vals = self.scaler.fit_transform(df[feature_cols])
        scaled_df = df.copy()
        scaled_df[feature_cols] = scaled_vals
        return scaled_df

    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        if not self.feature_names:
            raise ValueError("Scaler has not been fitted yet.")
        scaled_vals = self.scaler.transform(df[self.feature_names])
        scaled_df = df.copy()
        scaled_df[self.feature_names] = scaled_vals
        return scaled_df

    def save(self, filepath: str):
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        joblib.dump({"scaler": self.scaler, "feature_names": self.feature_names, "type": self.scaler_type}, filepath)
        logger.info(f"Scaler saved to {filepath}")

    @classmethod
    def load(cls, filepath: str):
        data = joblib.load(filepath)
        instance = cls(scaler_type=data.get("type", "robust"))
        instance.scaler = data["scaler"]
        instance.feature_names = data["feature_names"]
        logger.info(f"Scaler loaded from {filepath}")
        return instance
