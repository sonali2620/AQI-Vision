"""
Model Evaluation Module for AQI Prediction
Computes academic performance metrics:
- Mean Absolute Error (MAE)
- Mean Squared Error (MSE)
- Root Mean Squared Error (RMSE)
- Coefficient of Determination (R²)
Exports results to JSON for verification and dashboard display.
"""

import os
import json
import numpy as np
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import logging

logger = logging.getLogger(__name__)

def evaluate_predictions(y_true, y_pred, model_name: str = "Model") -> dict:
    """
    Computes standard regression evaluation metrics.
    """
    y_true = np.array(y_true)
    y_pred = np.array(y_pred)

    mae = float(mean_absolute_error(y_true, y_pred))
    mse = float(mean_squared_error(y_true, y_pred))
    rmse = float(np.sqrt(mse))
    r2 = float(r2_score(y_true, y_pred))

    metrics = {
        "model_name": model_name,
        "sample_count": len(y_true),
        "mae": round(mae, 3),
        "mse": round(mse, 3),
        "rmse": round(rmse, 3),
        "r2_score": round(r2, 4)
    }

    logger.info(f"[{model_name}] MAE: {mae:.2f} | RMSE: {rmse:.2f} | R²: {r2:.4f}")
    return metrics

def save_evaluation_report(all_metrics: list, filepath: str):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(all_metrics, f, indent=2)
    logger.info(f"Evaluation report saved to {filepath}")
