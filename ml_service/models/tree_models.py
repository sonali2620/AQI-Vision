"""
Tree-Based Regressor Models for AQI Prediction
Includes:
- XGBoost Regressor (configured for air quality forecasting)
- Random Forest Regressor (ensemble baseline)
"""

import os
import joblib
import numpy as np
from sklearn.ensemble import RandomForestRegressor
import xgboost as xgb
import logging

logger = logging.getLogger(__name__)

class AQIXGBoostModel:
    def __init__(self, n_estimators=250, learning_rate=0.05, max_depth=6, random_state=42):
        self.model_name = "XGBoost_AQI_Predictor"
        self.version = "aqi_xgboost_v1.0"
        self.model = xgb.XGBRegressor(
            n_estimators=n_estimators,
            learning_rate=learning_rate,
            max_depth=max_depth,
            subsample=0.85,
            colsample_bytree=0.85,
            reg_alpha=0.1,
            reg_lambda=1.0,
            random_state=random_state,
            objective="reg:squarederror",
            n_jobs=-1
        )
        self.features = []

    def fit(self, X_train, y_train, X_val=None, y_val=None):
        self.features = list(X_train.columns) if hasattr(X_train, "columns") else []
        eval_set = [(X_val, y_val)] if X_val is not None and y_val is not None else None
        
        logger.info(f"Training {self.model_name} on {X_train.shape[0]} samples with {len(self.features)} features...")
        if eval_set:
            self.model.fit(X_train, y_train, eval_set=eval_set, verbose=False)
        else:
            self.model.fit(X_train, y_train)
        logger.info(f"{self.model_name} training complete.")

    def predict(self, X):
        preds = self.model.predict(X)
        return np.clip(preds, 0.0, 500.0)

    def save(self, filepath: str):
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        joblib.dump({"model": self.model, "features": self.features, "version": self.version, "name": self.model_name}, filepath)
        logger.info(f"Saved {self.model_name} to {filepath}")

    @classmethod
    def load(cls, filepath: str):
        data = joblib.load(filepath)
        instance = cls()
        instance.model = data["model"]
        instance.features = data["features"]
        instance.version = data.get("version", "aqi_xgboost_v1.0")
        instance.model_name = data.get("name", "XGBoost_AQI_Predictor")
        return instance


class AQIRandomForestModel:
    def __init__(self, n_estimators=150, max_depth=12, random_state=42):
        self.model_name = "RandomForest_AQI_Predictor"
        self.version = "aqi_rf_v1.0"
        self.model = RandomForestRegressor(
            n_estimators=n_estimators,
            max_depth=max_depth,
            min_samples_split=4,
            min_samples_leaf=2,
            random_state=random_state,
            n_jobs=-1
        )
        self.features = []

    def fit(self, X_train, y_train):
        self.features = list(X_train.columns) if hasattr(X_train, "columns") else []
        logger.info(f"Training {self.model_name} on {X_train.shape[0]} samples...")
        self.model.fit(X_train, y_train)
        logger.info(f"{self.model_name} training complete.")

    def predict(self, X):
        preds = self.model.predict(X)
        return np.clip(preds, 0.0, 500.0)

    def save(self, filepath: str):
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        joblib.dump({"model": self.model, "features": self.features, "version": self.version, "name": self.model_name}, filepath)
        logger.info(f"Saved {self.model_name} to {filepath}")

    @classmethod
    def load(cls, filepath: str):
        data = joblib.load(filepath)
        instance = cls()
        instance.model = data["model"]
        instance.features = data["features"]
        instance.version = data.get("version", "aqi_rf_v1.0")
        instance.model_name = data.get("name", "RandomForest_AQI_Predictor")
        return instance
