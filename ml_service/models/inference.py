"""
Unified Inference & Explanation Service

Provides:
- Real-time XGBoost AQI prediction
- 24-hour AQI forecast
- SHAP feature attribution
- LIME local explanation
- Feature mapping from raw external API payloads
"""

import os
import sys
import logging
from datetime import datetime

import numpy as np
import pandas as pd

# ============================================================
# PATH CONFIGURATION
# ============================================================

BASE_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..")
)

if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)


# ============================================================
# PROJECT IMPORTS
# ============================================================

from models.tree_models import AQIXGBoostModel
from models.cnn_feature_extractor import SatelliteCNNExtractor
from explainability.shap_explainer import AQISHAPExplainer
from explainability.lime_explainer import AQILIMEExplainer
from preprocessing.feature_engineering import get_season
import joblib


logger = logging.getLogger(__name__)


# ============================================================
# AQI CATEGORY
# ============================================================

def get_aqi_category(aqi: float) -> str:
    """
    CPCB AQI categories:

    0 - 50       Good
    51 - 100     Satisfactory
    101 - 200    Moderate
    201 - 300    Poor
    301 - 400    Very Poor
    401 - 500    Severe
    """

    if aqi <= 50:
        return "Good"

    elif aqi <= 100:
        return "Satisfactory"

    elif aqi <= 200:
        return "Moderate"

    elif aqi <= 300:
        return "Poor"

    elif aqi <= 400:
        return "Very Poor"

    else:
        return "Severe"


# ============================================================
# AQI INFERENCE ENGINE
# ============================================================

class AQIInferenceEngine:

    def __init__(self, artifacts_dir: str = None):

        # ----------------------------------------------------
        # ARTIFACT DIRECTORY
        # ----------------------------------------------------

        if artifacts_dir is None:

            artifacts_dir = os.path.join(
                BASE_DIR,
                "saved_artifacts"
            )

        self.artifacts_dir = artifacts_dir

        # ----------------------------------------------------
        # MAIN XGBOOST MODEL
        # ----------------------------------------------------

        self.model = None

        # ----------------------------------------------------
        # SHAP EXPLAINER
        # ----------------------------------------------------

        self.explainer = None

        # ----------------------------------------------------
        # LIME EXPLAINER
        # ----------------------------------------------------

        self.lime_explainer = None

        # ----------------------------------------------------
        # MODEL FEATURES
        # ----------------------------------------------------

        self.feature_names = []

        # ----------------------------------------------------
        # MULTIMODAL MODEL & CNN EXTRACTOR
        # ----------------------------------------------------
        self.cnn_extractor = SatelliteCNNExtractor()
        self.multimodal_model = None
        self.multimodal_features = []
        self.multimodal_name = "Multimodal_XGBoost_CNN"
        self.multimodal_version = "aqi_multimodal_xgb_v1.0"

        # ----------------------------------------------------
        # LOAD ALL ARTIFACTS
        # ----------------------------------------------------

        self.load_artifacts()


    # ========================================================
    # LOAD ARTIFACTS
    # ========================================================

    def load_artifacts(self):

        model_path = os.path.join(
            self.artifacts_dir,
            "xgboost_model.joblib"
        )

        shap_path = os.path.join(
            self.artifacts_dir,
            "shap_explainer.joblib"
        )

        lime_path = os.path.join(
            self.artifacts_dir,
            "lime_explainer.joblib"
        )


        # ====================================================
        # 1. LOAD XGBOOST MODEL
        # ====================================================

        if os.path.exists(model_path):

            try:

                self.model = AQIXGBoostModel.load(
                    model_path
                )

                self.feature_names = list(
                    self.model.features
                )

                logger.info(
                    "Loaded primary model: "
                    f"{self.model.model_name} "
                    f"with {len(self.feature_names)} features."
                )

            except Exception as error:

                logger.exception(
                    f"Failed to load XGBoost model: {error}"
                )

                self.model = None
                self.feature_names = []

        else:

            logger.warning(
                "XGBoost model artifact not found at "
                f"{model_path}. "
                "Please run train.py first."
            )


        # ====================================================
        # 2. LOAD SHAP EXPLAINER
        # ====================================================

        if os.path.exists(shap_path):

            try:

                self.explainer = AQISHAPExplainer.load(
                    shap_path
                )

                logger.info(
                    "Loaded SHAP explainer."
                )

            except Exception as error:

                logger.exception(
                    f"Failed to load SHAP explainer: {error}"
                )

                self.explainer = None

        else:

            logger.warning(
                "SHAP explainer artifact not found at "
                f"{shap_path}."
            )


        # ====================================================
        # 3. LOAD LIME EXPLAINER
        # ====================================================

        if os.path.exists(lime_path):

            try:

                self.lime_explainer = AQILIMEExplainer.load(
                    lime_path
                )

                logger.info(
                    "Loaded LIME explainer configuration."
                )

                # ==================================================
                # IMPORTANT FIX
                #
                # The LIME artifact intentionally stores the
                # explainer configuration/training data rather
                # than the XGBoost model itself.
                #
                # Therefore reconnect the already-loaded
                # XGBoost model to LIME.
                # ==================================================

                if self.model is not None:

                    self.lime_explainer.model = self.model

                    logger.info(
                        "Connected LIME explainer "
                        "to loaded XGBoost model."
                    )

                else:

                    logger.warning(
                        "LIME was loaded, but XGBoost model "
                        "is unavailable. LIME cannot generate "
                        "predictions."
                    )

            except Exception as error:

                logger.exception(
                    f"Failed to load LIME explainer: {error}"
                )

                self.lime_explainer = None

        else:

            logger.warning(
                "LIME explainer artifact not found at "
                f"{lime_path}."
            )


        # ====================================================
        # 4. LOAD MULTIMODAL MODEL (SENTINEL-2 CNN + XGBOOST)
        # ====================================================

        multimodal_path = os.path.join(
            self.artifacts_dir,
            "multimodal_xgboost_model.joblib"
        )

        if os.path.exists(multimodal_path):
            try:
                mm_data = joblib.load(multimodal_path)
                self.multimodal_model = mm_data["model"]
                self.multimodal_features = mm_data["features"]
                self.multimodal_name = mm_data.get("name", "Multimodal_XGBoost_CNN")
                self.multimodal_version = mm_data.get("version", "aqi_multimodal_xgb_v1.0")
                logger.info(
                    f"Loaded Multimodal model: {self.multimodal_name} with {len(self.multimodal_features)} features."
                )
            except Exception as error:
                logger.exception(f"Failed to load Multimodal model: {error}")
                self.multimodal_model = None
                self.multimodal_features = []
        else:
            logger.info("Multimodal model artifact not yet present at %s", multimodal_path)

        # ====================================================
        # FINAL ARTIFACT STATUS
        # ====================================================

        logger.info(
            "Artifact loading completed | "
            f"Model={'OK' if self.model is not None else 'MISSING'} | "
            f"Multimodal={'OK' if self.multimodal_model is not None else 'UNAVAILABLE'} | "
            f"SHAP={'OK' if self.explainer is not None else 'MISSING'} | "
            f"LIME={'OK' if self.lime_explainer is not None else 'MISSING'}"
        )


    # ========================================================
    # FEATURE PREPARATION
    # ========================================================

    def _prepare_feature_row(
        self,
        data: dict
    ) -> pd.DataFrame:

        """
        Converts raw API input into the exact
        feature structure expected by XGBoost.

        Handles:

        - pollutant aliases
        - temporal features
        - lag features
        - rolling features
        - missing values
        """

        now = datetime.now()

        row = {}

        def _first_valid(keys, default):
            for k in keys:
                v = data.get(k)
                if v is not None and v != "":
                    try:
                        f = float(v)
                        if not np.isnan(f):
                            return f
                    except (TypeError, ValueError):
                        continue
            return float(default)

        # ====================================================
        # POLLUTANTS
        # ====================================================

        pm25 = _first_valid(["pm25", "pm2_5", "pm25_raw"], 45.0)
        pm10 = _first_valid(["pm10", "pm10_raw"], pm25 * 1.8)
        no2 = _first_valid(["no2", "nitrogen_dioxide"], 25.0)
        no = _first_valid(["no"], no2 * 0.6)
        nox = _first_valid(["nox"], no + no2)
        nh3 = _first_valid(["nh3", "ammonia"], 20.0)
        co = _first_valid(["co", "carbon_monoxide"], 0.8)
        so2 = _first_valid(["so2", "sulphur_dioxide"], 10.0)
        o3 = _first_valid(["o3", "ozone"], 30.0)


        # ====================================================
        # APPROXIMATE CURRENT AQI
        # ====================================================

        current_approx_aqi = _first_valid(
            ["aqi"],
            max(pm25 * 1.6, pm10 * 0.9, 50.0)
        )


        # ====================================================
        # BASIC POLLUTANT FEATURES
        # ====================================================

        row["pm25"] = pm25
        row["pm10"] = pm10
        row["no"] = no
        row["no2"] = no2
        row["nox"] = nox
        row["nh3"] = nh3
        row["co"] = co
        row["so2"] = so2
        row["o3"] = o3


        # ====================================================
        # TEMPORAL FEATURES
        # ====================================================

        row["month"] = int(
            data.get("month")
            or now.month
        )

        row["day_of_week"] = int(
            data.get("day_of_week")
            or now.weekday()
        )

        row["is_weekend"] = (
            1
            if row["day_of_week"] >= 5
            else 0
        )

        row["season"] = get_season(
            row["month"]
        )


        # ====================================================
        # LAG FEATURES
        # ====================================================

        row["aqi_lag1"] = float(
            data.get("aqi_lag1")
            or current_approx_aqi
        )

        row["aqi_lag2"] = float(
            data.get("aqi_lag2")
            or row["aqi_lag1"]
        )

        row["aqi_lag3"] = float(
            data.get("aqi_lag3")
            or row["aqi_lag2"]
        )

        row["pm25_lag1"] = float(
            data.get("pm25_lag1")
            or pm25
        )

        row["pm10_lag1"] = float(
            data.get("pm10_lag1")
            or pm10
        )


        # ====================================================
        # ROLLING FEATURES
        # ====================================================

        row["aqi_roll_mean_3d"] = float(
            data.get("aqi_roll_mean_3d")
            or (
                (
                    row["aqi_lag1"]
                    + row["aqi_lag2"]
                    + current_approx_aqi
                ) / 3
            )
        )

        row["aqi_roll_mean_7d"] = float(
            data.get("aqi_roll_mean_7d")
            or row["aqi_roll_mean_3d"]
        )

        row["pm25_roll_mean_3d"] = float(
            data.get("pm25_roll_mean_3d")
            or pm25
        )

        row["pm10_roll_mean_3d"] = float(
            data.get("pm10_roll_mean_3d")
            or pm10
        )


        # ====================================================
        # ENSURE ALL MODEL FEATURES EXIST
        # ====================================================

        for feature in self.feature_names:

            if feature not in row:

                row[feature] = 0.0


        # ====================================================
        # EXACT MODEL FEATURE ORDER
        # ====================================================

        df = pd.DataFrame(
            [row]
        )

        df = df[
            self.feature_names
        ]


        return df


    # ========================================================
    # PREDICTION
    # ========================================================

    def predict(
        self,
        input_data: dict
    ) -> dict:

        if self.model is None:

            raise RuntimeError(
                "Model is not loaded. "
                "Train the model first."
            )


        # ----------------------------------------------------
        # PREPARE INPUT
        # ----------------------------------------------------

        df_row = self._prepare_feature_row(
            input_data
        )


        # ----------------------------------------------------
        # MODEL SELECTION (USE HIGHEST-ACCURACY XGBOOST SO
        # PREDICT, SHAP, AND LIME ARE 100% CONSISTENT)
        # ----------------------------------------------------

        city = input_data.get("city")
        lat = input_data.get("lat") or input_data.get("latitude")
        lng = input_data.get("lng") or input_data.get("longitude")
        request_multimodal = input_data.get("multimodal", False)

        used_multimodal = False
        satellite_metadata = {}
        active_model_name = self.model.model_name if self.model else "XGBoost_AQI_Predictor"
        active_model_version = self.model.version if self.model else "aqi_xgboost_v1.0"
        predicted_aqi = None

        if (
            self.multimodal_model is not None
            and request_multimodal is True
            and input_data.get("force_multimodal", False)
            and (city or (lat is not None and lng is not None))
        ):
            cnn_feats, prov = self.cnn_extractor.extract_features(city=city, lat=lat, lng=lng)
            if cnn_feats is not None and len(cnn_feats) == 512:
                try:
                    cnn_dict = {f"cnn_feat_{i}": float(cnn_feats[i]) for i in range(512)}
                    cnn_df = pd.DataFrame([cnn_dict])
                    df_multi = pd.concat([df_row.reset_index(drop=True), cnn_df.reset_index(drop=True)], axis=1)
                    df_multi = df_multi[self.multimodal_features]

                    preds = self.multimodal_model.predict(df_multi)
                    predicted_aqi = round(float(preds[0]), 1)
                    used_multimodal = True
                    active_model_name = self.multimodal_name
                    active_model_version = self.multimodal_version
                    satellite_metadata = {
                        "used_multimodal": True,
                        "satellite_source": prov.get("source"),
                        "satellite_sensor": prov.get("satellite"),
                        "feature_dim": 512,
                        "cached": prov.get("cached", False)
                    }
                    logger.info("Multimodal prediction computed with Sentinel-2 CNN features for %s", city or [lat, lng])
                except Exception as mm_err:
                    logger.warning("Multimodal prediction failed (%s); falling back to baseline XGBoost.", mm_err)
                    used_multimodal = False
            else:
                satellite_metadata = {
                    "used_multimodal": False,
                    "fallback_reason": prov.get("error", "Optical satellite imagery unavailable; used baseline pollutant-only model")
                }

        # ----------------------------------------------------
        # BASELINE FALLBACK PREDICTION
        # ----------------------------------------------------

        if not used_multimodal:
            if self.model is None:
                raise RuntimeError("Baseline XGBoost model is not loaded.")

            preds = self.model.predict(df_row)
            predicted_aqi = round(float(preds[0]), 1)
            active_model_name = self.model.model_name
            active_model_version = self.model.version
            if "used_multimodal" not in satellite_metadata:
                satellite_metadata = {"used_multimodal": False}

        predicted_aqi = float(np.clip(predicted_aqi, 0.0, 500.0))
        category = get_aqi_category(predicted_aqi)


        # ====================================================
        # 24-HOUR FORECAST
        # ====================================================

        trend = []

        base_h = datetime.now().hour


        # Diurnal pollution pattern
        diurnal_weights = [

            -0.08,
            -0.12,
            -0.15,
            -0.18,
            -0.10,
             0.05,
             0.15,
             0.22,
             0.25,
             0.18,
             0.05,
            -0.05,
            -0.12,
            -0.18,
            -0.20,
            -0.15,
            -0.05,
             0.08,
             0.20,
             0.26,
             0.22,
             0.15,
             0.05,
            -0.02
        ]


        for step in range(1, 25):

            hour = (
                base_h + step
            ) % 24

            mod = diurnal_weights[
                hour
            ]

            step_aqi = round(
                max(
                    10.0,
                    min(
                        500.0,
                        predicted_aqi
                        * (1.0 + mod)
                    )
                ),
                1
            )


            trend.append({

                "step": step,

                "hour_offset": f"+{step}h",

                "predicted_aqi": step_aqi,

                "category": get_aqi_category(
                    step_aqi
                )
            })


        # ====================================================
        # PREDICTION RESPONSE
        # ====================================================

        return {

            "predicted_aqi": predicted_aqi,

            "category": category,

            "model_name":
                active_model_name,

            "model_version":
                active_model_version,

            "satellite_provenance":
                satellite_metadata,

            "forecast_24h": trend,

            "timestamp":
                datetime.now().isoformat()
        }


    # ========================================================
    # SHAP + LIME EXPLANATION
    # ========================================================

    def explain(
        self,
        input_data: dict,
        predicted_aqi: float = None
    ) -> dict:

        # ====================================================
        # MODEL CHECK
        # ====================================================

        if self.model is None:

            raise RuntimeError(
                "XGBoost model is not loaded. "
                "Cannot generate explanations."
            )


        # ====================================================
        # PREPARE FEATURE ROW
        # ====================================================

        df_row = self._prepare_feature_row(
            input_data
        )


        # ====================================================
        # SHAP
        # ====================================================

        shap_explanation = None

        if self.explainer is not None:

            try:

                shap_explanation = (
                    self.explainer.explain_instance(
                        df_row,
                        predicted_aqi=predicted_aqi
                    )
                )

                logger.info(
                    "SHAP explanation generated successfully."
                )

            except Exception as error:

                logger.exception(
                    f"SHAP explanation failed: {error}"
                )

        else:

            logger.warning(
                "SHAP explainer is not available."
            )


        # ====================================================
        # LIME
        # ====================================================

        lime_explanation = None

        if self.lime_explainer is not None:

            # ------------------------------------------------
            # IMPORTANT SAFETY CHECK
            # ------------------------------------------------

            if getattr(
                self.lime_explainer,
                "model",
                None
            ) is None:

                # Reconnect the model in case the LIME
                # object lost its model reference.

                self.lime_explainer.model = self.model

                logger.info(
                    "Reconnected XGBoost model to LIME."
                )


            try:

                lime_explanation = (
                    self.lime_explainer.explain_instance(
                        df_row
                    )
                )

                logger.info(
                    "LIME explanation generated successfully."
                )

            except Exception as error:

                logger.exception(
                    f"LIME explanation failed: {error}"
                )

        else:

            logger.warning(
                "LIME explainer is not available."
            )


        # ====================================================
        # BACKWARD-COMPATIBLE RESPONSE
        # ====================================================

        return {

            # Complete SHAP object
            "shap": shap_explanation,

            # Complete LIME object
            "lime": lime_explanation,


            # ------------------------------------------------
            # Existing SHAP fields
            # ------------------------------------------------

            "base_value": (

                shap_explanation.get(
                    "base_value"
                )

                if shap_explanation

                else None
            ),


            "predicted_aqi": (

                predicted_aqi

                if predicted_aqi is not None

                else (

                    shap_explanation.get(
                        "predicted_aqi"
                    )

                    if shap_explanation

                    else None
                )
            ),


            "shap_values": (

                shap_explanation.get(
                    "shap_values",
                    {}
                )

                if shap_explanation

                else {}
            ),


            "top_positive": (

                shap_explanation.get(
                    "top_positive",
                    []
                )

                if shap_explanation

                else []
            ),


            "top_negative": (

                shap_explanation.get(
                    "top_negative",
                    []
                )

                if shap_explanation

                else []
            ),


            "dominant_pollutant": (

                shap_explanation.get(
                    "dominant_pollutant"
                )

                if shap_explanation

                else None
            ),


            "summary_text": (

                shap_explanation.get(
                    "summary_text"
                )

                if shap_explanation

                else None
            )
        }