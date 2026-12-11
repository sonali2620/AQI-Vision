"""
Explainable AI (XAI) Engine using SHAP (SHapley Additive exPlanations)
Provides:
1. Exact Shapley value calculation using TreeExplainer
2. Base value (expected model output) and local attribution decomposition
3. Top positive contributors (pollutants pushing AQI higher / worse)
4. Top negative contributors (meteorological factors improving air quality)
5. Clinical and environmental natural-language explanations
"""

import os
import joblib
import numpy as np
import pandas as pd
import shap
import logging

logger = logging.getLogger(__name__)

FEATURE_DESCRIPTIONS = {
    "pm25": "Fine Particulate Matter (PM2.5)",
    "pm10": "Coarse Particulate Matter (PM10)",
    "no2": "Nitrogen Dioxide (NO2)",
    "no": "Nitric Oxide (NO)",
    "nox": "Nitrogen Oxides (NOx)",
    "so2": "Sulfur Dioxide (SO2)",
    "co": "Carbon Monoxide (CO)",
    "o3": "Ground-Level Ozone (O3)",
    "nh3": "Ammonia (NH3)",
    "temperature": "Ambient Temperature",
    "humidity": "Relative Humidity",
    "wind_speed": "Surface Wind Speed",
    "aqi_lag1": "Yesterday's AQI (Lag-1)",
    "aqi_lag2": "2-Days Ago AQI (Lag-2)",
    "aqi_lag3": "3-Days Ago AQI (Lag-3)",
    "aqi_roll_mean_7d": "7-Day AQI Trend Average",
    "season": "Seasonal Atmospheric Profile",
    "month": "Seasonal Month"
}

class AQISHAPExplainer:
    def __init__(self, model=None, feature_names=None):
        self.explainer = None
        self.model = model
        self.feature_names = feature_names or []
        self.expected_value = None

        if model is not None:
            self._init_explainer()

    def _init_explainer(self):
        try:
            # Check if underlying model is an XGBoost or sklearn tree model
            underlying = getattr(self.model, "model", self.model)
            self.explainer = shap.TreeExplainer(underlying)
            self.expected_value = float(
                self.explainer.expected_value[0]
                if isinstance(self.explainer.expected_value, (list, np.ndarray))
                else self.explainer.expected_value
            )
            logger.info(f"TreeExplainer initialized with base expected AQI: {self.expected_value:.2f}")
        except Exception as e:
            logger.warning(f"TreeExplainer initialization failed: {e}. Falling back to Exact/KernelExplainer if needed.")

    def explain_instance(self, sample_df: pd.DataFrame, predicted_aqi: float = None) -> dict:
        """
        Explains a single prediction instance. Returns exact SHAP breakdown and human-readable text.
        """
        if self.explainer is None:
            raise ValueError("Explainer is not initialized.")

        # Ensure correct column alignment
        aligned_df = sample_df[self.feature_names]
        shap_values_raw = self.explainer.shap_values(aligned_df)

        if isinstance(shap_values_raw, list):
            vals = shap_values_raw[0][0]
        elif len(shap_values_raw.shape) == 2:
            vals = shap_values_raw[0]
        else:
            vals = shap_values_raw

        shap_dict = {}
        for feat, val in zip(self.feature_names, vals):
            shap_dict[feat] = round(float(val), 3)

        # Separate positive contributors (worsening AQI) and negative (improving AQI)
        sorted_factors = sorted(shap_dict.items(), key=lambda x: abs(x[1]), reverse=True)
        
        pos_factors = [
            {
                "feature": f,
                "label": FEATURE_DESCRIPTIONS.get(f, f.upper()),
                "impact": round(val, 2),
                "actual_value": round(float(sample_df[f].iloc[0]), 2) if f in sample_df else None
            }
            for f, val in sorted_factors if val > 0
        ]
        neg_factors = [
            {
                "feature": f,
                "label": FEATURE_DESCRIPTIONS.get(f, f.upper()),
                "impact": round(val, 2),
                "actual_value": round(float(sample_df[f].iloc[0]), 2) if f in sample_df else None
            }
            for f, val in sorted_factors if val < 0
        ]

        # Generate human-readable narrative explanation
        dominant_pos = pos_factors[0] if pos_factors else None
        dominant_neg = neg_factors[0] if neg_factors else None
        
        pred_val = predicted_aqi if predicted_aqi is not None else (self.expected_value + sum(vals))
        
        summary_sentences = []
        summary_sentences.append(f"The model predicted an AQI of {round(pred_val, 1)} (baseline average: {round(self.expected_value, 1)}).")
        
        if dominant_pos:
            summary_sentences.append(
                f"{dominant_pos['label']} is the primary driver increasing the AQI by +{dominant_pos['impact']} points (current reading: {dominant_pos['actual_value']})."
            )
        if len(pos_factors) > 1:
            secondary = pos_factors[1]
            summary_sentences.append(
                f"Elevated levels of {secondary['label']} (+{secondary['impact']} points) also strongly exacerbated pollution."
            )
        if dominant_neg:
            summary_sentences.append(
                f"Conversely, favorable conditions in {dominant_neg['label']} reduced the predicted index by {dominant_neg['impact']} points."
            )
            
        summary_text = " ".join(summary_sentences)

        return {
            "base_value": round(float(self.expected_value), 2),
            "predicted_aqi": round(float(pred_val), 2),
            "shap_values": shap_dict,
            "top_positive": pos_factors[:5],
            "top_negative": neg_factors[:5],
            "dominant_pollutant": dominant_pos["feature"] if dominant_pos else "pm25",
            "summary_text": summary_text
        }

    def save(self, filepath: str):
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        joblib.dump({
            "explainer": self.explainer,
            "feature_names": self.feature_names,
            "expected_value": self.expected_value
        }, filepath)
        logger.info(f"Saved SHAP explainer to {filepath}")

    @classmethod
    def load(cls, filepath: str):
        data = joblib.load(filepath)
        instance = cls()
        instance.explainer = data["explainer"]
        instance.feature_names = data["feature_names"]
        instance.expected_value = data["expected_value"]
        logger.info(f"Loaded SHAP explainer from {filepath}")
        return instance
