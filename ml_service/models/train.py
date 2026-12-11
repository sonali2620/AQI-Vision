"""
Master Model Training Pipeline for AQI Vision

Executes complete training workflow:
1. Clean & Validate Kaggle Dataset
2. Engineer Time-Series Features
3. Chronological Train / Validation / Test Splitting
4. Scale Features with RobustScaler
5. Train Models:
   - XGBoost Regressor
   - Random Forest Regressor
   - PyTorch LSTM
6. Calculate Evaluation Metrics
7. Initialize and Persist SHAP Explainer
8. Initialize and Persist LIME Explainer
9. Save Model Artifacts and Evaluation Metadata
"""

import os
import sys
import json
import logging

import pandas as pd
import numpy as np


# =========================================================
# PATH CONFIGURATION
# =========================================================

BASE_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..")
)

sys.path.insert(0, BASE_DIR)


# =========================================================
# PROJECT IMPORTS
# =========================================================

from preprocessing.cleaner import inspect_and_clean_data
from preprocessing.feature_engineering import engineer_features
from preprocessing.scaler import FeatureScaler

from models.tree_models import (
    AQIXGBoostModel,
    AQIRandomForestModel
)

from explainability.shap_explainer import (
    AQISHAPExplainer
)

from explainability.lime_explainer import (
    AQILIMEExplainer
)

from evaluation.evaluate import (
    evaluate_predictions,
    save_evaluation_report
)


# =========================================================
# OPTIONAL PYTORCH IMPORT
# =========================================================

try:
    from models.lstm_model import (
        AQILSTMModel,
        TORCH_AVAILABLE
    )
except Exception:
    TORCH_AVAILABLE = False


# =========================================================
# LOGGING
# =========================================================

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)

logger = logging.getLogger(__name__)


# =========================================================
# MAIN TRAINING PIPELINE
# =========================================================

def run_training_pipeline(
    dataset_path: str = None,
    artifacts_dir: str = None
):

    # =====================================================
    # PATHS
    # =====================================================

    if dataset_path is None:
        dataset_path = os.path.join(
            BASE_DIR,
            "data",
            "dataset",
            "city_day.csv"
        )

    if artifacts_dir is None:
        artifacts_dir = os.path.join(
            BASE_DIR,
            "saved_artifacts"
        )

    os.makedirs(
        artifacts_dir,
        exist_ok=True
    )

    logger.info("==================================================")
    logger.info("AQI VISION MODEL TRAINING PIPELINE")
    logger.info("==================================================")


    # =====================================================
    # PHASE 1: DATA CLEANING
    # =====================================================

    logger.info("==================================================")
    logger.info("PHASE 1: DATA CLEANING & SCHEMA VALIDATION")
    logger.info("==================================================")

    df = inspect_and_clean_data(
        dataset_path
    )

    logger.info(
        f"Dataset loaded successfully: {len(df)} rows"
    )


    # =====================================================
    # PHASE 2: FEATURE ENGINEERING
    # =====================================================

    logger.info("==================================================")
    logger.info("PHASE 2: FEATURE ENGINEERING")
    logger.info("==================================================")

    df = engineer_features(df)


    # =====================================================
    # FEATURE SELECTION
    # =====================================================

    pollutant_features = [
        col
        for col in [
            "pm25",
            "pm10",
            "no",
            "no2",
            "nox",
            "nh3",
            "co",
            "so2",
            "o3"
        ]
        if col in df.columns
    ]

    temporal_features = [
        "month",
        "day_of_week",
        "is_weekend",
        "season"
    ]

    ts_features = [
        col
        for col in [
            "aqi_lag1",
            "aqi_lag2",
            "aqi_lag3",
            "pm25_lag1",
            "pm10_lag1",
            "aqi_roll_mean_3d",
            "aqi_roll_mean_7d",
            "pm25_roll_mean_3d",
            "pm10_roll_mean_3d"
        ]
        if col in df.columns
    ]

    feature_columns = (
        pollutant_features
        + temporal_features
        + ts_features
    )

    target_column = "aqi"

    logger.info(
        f"Selected {len(feature_columns)} features:"
    )

    logger.info(
        feature_columns
    )


    # =====================================================
    # PHASE 3: CHRONOLOGICAL DATA SPLITTING
    # =====================================================

    logger.info("==================================================")
    logger.info(
        "PHASE 3: CHRONOLOGICAL TIME-SERIES DATA SPLITTING"
    )
    logger.info("==================================================")

    train_mask = (
        df["date"] < "2019-01-01"
    )

    val_mask = (
        (df["date"] >= "2019-01-01")
        &
        (df["date"] < "2020-01-01")
    )

    test_mask = (
        df["date"] >= "2020-01-01"
    )


    # =====================================================
    # FALLBACK SPLIT
    # =====================================================

    if (
        train_mask.sum() == 0
        or test_mask.sum() == 0
    ):

        logger.warning(
            "Fixed date split unavailable. "
            "Using chronological percentage split."
        )

        sorted_dates = (
            df["date"]
            .sort_values()
            .unique()
        )

        t1 = sorted_dates[
            int(len(sorted_dates) * 0.70)
        ]

        t2 = sorted_dates[
            int(len(sorted_dates) * 0.85)
        ]

        train_mask = (
            df["date"] < t1
        )

        val_mask = (
            (df["date"] >= t1)
            &
            (df["date"] < t2)
        )

        test_mask = (
            df["date"] >= t2
        )


    # =====================================================
    # CREATE DATASETS
    # =====================================================

    X_train = df.loc[
        train_mask,
        feature_columns
    ]

    y_train = df.loc[
        train_mask,
        target_column
    ]

    X_val = df.loc[
        val_mask,
        feature_columns
    ]

    y_val = df.loc[
        val_mask,
        target_column
    ]

    X_test = df.loc[
        test_mask,
        feature_columns
    ]

    y_test = df.loc[
        test_mask,
        target_column
    ]


    logger.info(
        f"Train split: {len(X_train)} samples "
        f"({train_mask.sum() / len(df) * 100:.1f}%)"
    )

    logger.info(
        f"Validation split: {len(X_val)} samples "
        f"({val_mask.sum() / len(df) * 100:.1f}%)"
    )

    logger.info(
        f"Test split: {len(X_test)} samples "
        f"({test_mask.sum() / len(df) * 100:.1f}%)"
    )


    # =====================================================
    # PHASE 4: ROBUST SCALING
    # =====================================================

    logger.info("==================================================")
    logger.info(
        "PHASE 4: ROBUST SCALING & ARTIFACT PERSISTENCE"
    )
    logger.info("==================================================")

    scaler = FeatureScaler(
        scaler_type="robust"
    )

    X_train_scaled = scaler.fit_transform(
        X_train,
        feature_columns
    )

    X_val_scaled = scaler.transform(
        X_val
    )

    X_test_scaled = scaler.transform(
        X_test
    )

    scaler_path = os.path.join(
        artifacts_dir,
        "scaler.joblib"
    )

    scaler.save(
        scaler_path
    )


    # =====================================================
    # PHASE 5: MODEL TRAINING
    # =====================================================

    logger.info("==================================================")
    logger.info(
        "PHASE 5: MODEL TRAINING & EVALUATION"
    )
    logger.info("==================================================")

    all_metrics = []


    # =====================================================
    # 5.1 XGBOOST
    # =====================================================

    logger.info(
        "--- Training XGBoost Regressor ---"
    )

    xgb_model = AQIXGBoostModel(
        n_estimators=300,
        learning_rate=0.04,
        max_depth=6
    )

    xgb_model.fit(
        X_train,
        y_train,
        X_val,
        y_val
    )

    xgb_test_preds = xgb_model.predict(
        X_test
    )

    xgb_metrics = evaluate_predictions(
        y_test,
        xgb_test_preds,
        model_name=xgb_model.model_name
    )

    all_metrics.append(
        xgb_metrics
    )

    xgb_path = os.path.join(
        artifacts_dir,
        "xgboost_model.joblib"
    )

    xgb_model.save(
        xgb_path
    )


    # =====================================================
    # 5.2 RANDOM FOREST
    # =====================================================

    logger.info(
        "--- Training Random Forest Regressor ---"
    )

    rf_model = AQIRandomForestModel(
        n_estimators=120,
        max_depth=12
    )

    rf_model.fit(
        X_train,
        y_train
    )

    rf_test_preds = rf_model.predict(
        X_test
    )

    rf_metrics = evaluate_predictions(
        y_test,
        rf_test_preds,
        model_name=rf_model.model_name
    )

    all_metrics.append(
        rf_metrics
    )

    rf_path = os.path.join(
        artifacts_dir,
        "rf_model.joblib"
    )

    rf_model.save(
        rf_path
    )


    # =====================================================
    # 5.3 PYTORCH LSTM
    # =====================================================

    if TORCH_AVAILABLE:

        try:

            logger.info(
                "--- Training PyTorch LSTM Model ---"
            )

            lstm_model = AQILSTMModel(
                input_size=len(feature_columns),
                hidden_size=64,
                num_layers=2
            )

            lstm_model.fit(
                X_train_scaled,
                y_train,
                epochs=25,
                batch_size=128
            )

            lstm_test_preds = lstm_model.predict(
                X_test_scaled
            )

            lstm_metrics = evaluate_predictions(
                y_test,
                lstm_test_preds,
                model_name=lstm_model.model_name
            )

            all_metrics.append(
                lstm_metrics
            )

            lstm_path = os.path.join(
                artifacts_dir,
                "lstm_model.pt"
            )

            lstm_model.save(
                lstm_path
            )

        except Exception as e:

            logger.error(
                f"PyTorch LSTM training encountered an error: {e}"
            )

    else:

        logger.warning(
            "PyTorch is not available. "
            "Skipping LSTM training."
        )


    # =====================================================
    # SAVE EVALUATION REPORT
    # =====================================================

    report_path = os.path.join(
        artifacts_dir,
        "metrics.json"
    )

    save_evaluation_report(
        all_metrics,
        report_path
    )


    # =====================================================
    # PHASE 6: SHAP EXPLAINER
    # =====================================================

    logger.info("==================================================")
    logger.info(
        "PHASE 6: INITIALIZING SHAP EXPLAINER"
    )
    logger.info("==================================================")

    shap_explainer = AQISHAPExplainer(
        model=xgb_model,
        feature_names=feature_columns
    )

    shap_path = os.path.join(
        artifacts_dir,
        "shap_explainer.joblib"
    )

    shap_explainer.save(
        shap_path
    )


    # =====================================================
    # TEST SHAP
    # =====================================================

    sample_instance = X_test.iloc[
        [0]
    ]

    sample_shap_explanation = (
        shap_explainer.explain_instance(
            sample_instance,
            predicted_aqi=xgb_test_preds[0]
        )
    )

    logger.info(
        "Sample SHAP Explanation Verified."
    )

    logger.info(
        f"SHAP Summary: "
        f"{sample_shap_explanation['summary_text']}"
    )


    # =====================================================
    # PHASE 7: LIME EXPLAINER
    # =====================================================

    logger.info("==================================================")
    logger.info(
        "PHASE 7: INITIALIZING LIME EXPLAINER"
    )
    logger.info("==================================================")


    # Use REAL X_train as LIME background data.
    #
    # This is important because LIME needs representative
    # feature distributions to generate local perturbations.

    lime_explainer = AQILIMEExplainer(
        model=xgb_model,
        feature_names=feature_columns,
        training_data=X_train
    )


    # =====================================================
    # SAVE LIME ARTIFACT
    # =====================================================

    lime_path = os.path.join(
        artifacts_dir,
        "lime_explainer.joblib"
    )

    lime_explainer.save(
        lime_path
    )


    # =====================================================
    # TEST LIME
    # =====================================================

    lime_explanation = (
        lime_explainer.explain_instance(
            sample_instance,
            predicted_aqi=xgb_test_preds[0],
            num_features=min(
                10,
                len(feature_columns)
            ),
            num_samples=1000
        )
    )

    logger.info(
        "Sample LIME Explanation Verified."
    )

    logger.info(
        f"LIME Summary: "
        f"{lime_explanation['summary_text']}"
    )


    # =====================================================
    # PHASE 8: MODEL METADATA
    # =====================================================

    logger.info("==================================================")
    logger.info(
        "PHASE 8: SAVING MODEL METADATA"
    )
    logger.info("==================================================")


    metadata = {

        "dataset_rows": len(df),

        "feature_count": len(
            feature_columns
        ),

        "feature_names": feature_columns,

        "pollutants": pollutant_features,

        "target": target_column,

        "primary_model":
            "XGBoost_AQI_Predictor",

        "primary_version":
            "aqi_xgboost_v1.0",

        "dl_model":
            "PyTorch_LSTM_AQI_Forecaster"
            if TORCH_AVAILABLE
            else None,

        "explainability": [
            "SHAP_TreeExplainer",
            "LIME_TabularExplainer"
        ],

        "artifacts": {
            "xgboost":
                "xgboost_model.joblib",

            "random_forest":
                "rf_model.joblib",

            "scaler":
                "scaler.joblib",

            "shap":
                "shap_explainer.joblib",

            "lime":
                "lime_explainer.joblib",

            "metrics":
                "metrics.json"
        },

        "date_trained":
            pd.Timestamp.now().strftime(
                "%Y-%m-%d %H:%M:%S"
            )
    }


    metadata_path = os.path.join(
        artifacts_dir,
        "model_metadata.json"
    )

    with open(
        metadata_path,
        "w",
        encoding="utf-8"
    ) as f:

        json.dump(
            metadata,
            f,
            indent=2
        )


    # =====================================================
    # COMPLETED
    # =====================================================

    logger.info("==================================================")
    logger.info(
        "MODEL TRAINING & ARTIFACT GENERATION COMPLETED"
    )
    logger.info("==================================================")

    logger.info(
        f"XGBoost artifact: {xgb_path}"
    )

    logger.info(
        f"SHAP artifact: {shap_path}"
    )

    logger.info(
        f"LIME artifact: {lime_path}"
    )

    return all_metrics


# =========================================================
# SCRIPT ENTRY POINT
# =========================================================

if __name__ == "__main__":

    run_training_pipeline()