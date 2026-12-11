"""
LIME Explainability Engine for AQI Vision

Provides local explanations for individual AQI predictions
using LIME (Local Interpretable Model-Agnostic Explanations).

Important:
The LIME explainer itself is NOT directly pickled because
LimeTabularExplainer can contain a local lambda function inside
its discretizer, which causes PicklingError on Python 3.14.

Instead, this class saves:
    - feature names
    - training data
    - LIME configuration

The explainer is recreated when loaded.
"""

import os
import joblib
import logging
import numpy as np
import pandas as pd

from lime.lime_tabular import LimeTabularExplainer


logger = logging.getLogger(__name__)


class AQILIMEExplainer:

    def __init__(
        self,
        model=None,
        feature_names=None,
        training_data=None
    ):
        self.model = model
        self.feature_names = feature_names or []
        self.training_data = training_data
        self.explainer = None

        if (
            training_data is not None
            and len(self.feature_names) > 0
        ):
            self._initialize_explainer(training_data)

    # =========================================================
    # INITIALIZE LIME
    # =========================================================

    def _initialize_explainer(self, training_data):

        if isinstance(training_data, pd.DataFrame):

            missing_features = [
                feature
                for feature in self.feature_names
                if feature not in training_data.columns
            ]

            if missing_features:
                raise ValueError(
                    f"Missing features in training data: "
                    f"{missing_features}"
                )

            training_array = (
                training_data[self.feature_names]
                .values
                .astype(float)
            )

        else:

            training_array = np.asarray(
                training_data,
                dtype=float
            )

        if training_array.ndim != 2:
            raise ValueError(
                "LIME training data must be a 2-dimensional array."
            )

        if training_array.shape[1] != len(self.feature_names):
            raise ValueError(
                "Number of training columns does not match "
                "number of feature names."
            )

        self.explainer = LimeTabularExplainer(
            training_data=training_array,
            feature_names=self.feature_names,
            mode="regression",
            discretize_continuous=True,
            random_state=42
        )

        logger.info(
            "LIME explainer initialized with %d features.",
            len(self.feature_names)
        )

    # =========================================================
    # MODEL PREDICTION FUNCTION FOR LIME
    # =========================================================

    def _predict_fn(self, data):

        if self.model is None:
            raise RuntimeError(
                "Model is not loaded for LIME prediction."
            )

        data = np.asarray(
            data,
            dtype=float
        )

        if data.ndim == 1:
            data = data.reshape(1, -1)

        if data.shape[1] != len(self.feature_names):
            raise ValueError(
                f"LIME received {data.shape[1]} features, "
                f"but model expects {len(self.feature_names)}."
            )

        df = pd.DataFrame(
            data,
            columns=self.feature_names
        )

        predictions = self.model.predict(df)

        return np.asarray(
            predictions,
            dtype=float
        )

    # =========================================================
    # EXPLAIN SINGLE INSTANCE
    # =========================================================

    def explain_instance(
        self,
        sample_df,
        predicted_aqi=None,
        num_features=None,
        num_samples=1000
    ):

        if self.explainer is None:
            raise RuntimeError(
                "LIME explainer is not initialized."
            )

        if self.model is None:
            raise RuntimeError(
                "Model is not loaded."
            )

        if not isinstance(sample_df, pd.DataFrame):
            raise TypeError(
                "sample_df must be a pandas DataFrame."
            )

        if len(sample_df) == 0:
            raise ValueError(
                "sample_df cannot be empty."
            )

        # -----------------------------------------------------
        # Check required features
        # -----------------------------------------------------

        missing_features = [
            feature
            for feature in self.feature_names
            if feature not in sample_df.columns
        ]

        if missing_features:
            raise ValueError(
                f"Missing features for LIME: "
                f"{missing_features}"
            )

        # -----------------------------------------------------
        # Prepare single sample
        # -----------------------------------------------------

        sample = (
            sample_df[self.feature_names]
            .iloc[0]
            .values
            .astype(float)
        )

        # -----------------------------------------------------
        # Number of features to explain
        # -----------------------------------------------------

        if num_features is None:
            num_features = len(self.feature_names)

        num_features = min(
            int(num_features),
            len(self.feature_names)
        )

        # -----------------------------------------------------
        # Generate LIME explanation
        # -----------------------------------------------------

        explanation = self.explainer.explain_instance(
            data_row=sample,
            predict_fn=self._predict_fn,
            num_features=num_features,
            num_samples=num_samples
        )

        raw_values = explanation.as_list()

        # -----------------------------------------------------
        # Convert LIME output
        # -----------------------------------------------------

        lime_values = []

        for feature_rule, weight in raw_values:

            feature_name = self._extract_feature_name(
                feature_rule
            )

            lime_values.append(
                {
                    "feature": feature_name,
                    "rule": str(feature_rule),
                    "value": round(
                        float(weight),
                        6
                    )
                }
            )

        # -----------------------------------------------------
        # Positive contributors
        # -----------------------------------------------------

        positive = sorted(
            [
                item
                for item in lime_values
                if item["value"] > 0
            ],
            key=lambda x: x["value"],
            reverse=True
        )

        top_positive = positive[:5]

        # -----------------------------------------------------
        # Negative contributors
        # -----------------------------------------------------

        negative = sorted(
            [
                item
                for item in lime_values
                if item["value"] < 0
            ],
            key=lambda x: abs(x["value"]),
            reverse=True
        )

        top_negative = negative[:5]

        # -----------------------------------------------------
        # Dominant feature
        # -----------------------------------------------------

        dominant_feature = None

        if lime_values:

            dominant_feature = max(
                lime_values,
                key=lambda x: abs(
                    x["value"]
                )
            )["feature"]

        # -----------------------------------------------------
        # Calculate prediction if not supplied
        # -----------------------------------------------------

        if predicted_aqi is None:

            prediction = self.model.predict(
                sample_df[
                    self.feature_names
                ]
            )[0]

            predicted_aqi = float(
                prediction
            )

        predicted_aqi = float(
            predicted_aqi
        )

        # -----------------------------------------------------
        # Generate explanation summary
        # -----------------------------------------------------

        summary = self._generate_summary(
            predicted_aqi,
            top_positive,
            top_negative,
            dominant_feature
        )

        # -----------------------------------------------------
        # Final response
        # -----------------------------------------------------

        return {
            "predicted_aqi": round(
                predicted_aqi,
                1
            ),

            "lime_values": lime_values,

            "top_positive": top_positive,

            "top_negative": top_negative,

            "dominant_feature": dominant_feature,

            "summary_text": summary
        }

    # =========================================================
    # EXTRACT FEATURE NAME FROM LIME RULE
    # =========================================================

    def _extract_feature_name(
        self,
        feature_rule
    ):

        feature_rule = str(
            feature_rule
        )

        # Longest feature names first
        sorted_features = sorted(
            self.feature_names,
            key=len,
            reverse=True
        )

        for feature in sorted_features:

            if feature in feature_rule:
                return feature

        return feature_rule

    # =========================================================
    # GENERATE SUMMARY
    # =========================================================

    def _generate_summary(
        self,
        predicted_aqi,
        top_positive,
        top_negative,
        dominant_feature
    ):

        parts = [
            (
                f"LIME explained the predicted AQI of "
                f"{predicted_aqi:.1f} using local "
                f"feature contributions."
            )
        ]

        # -----------------------------------------------------
        # Positive contributors
        # -----------------------------------------------------

        if top_positive:

            positive_names = [
                item["feature"]
                for item in top_positive[:3]
            ]

            parts.append(
                "Features pushing the prediction higher: "
                + ", ".join(
                    positive_names
                )
                + "."
            )

        # -----------------------------------------------------
        # Negative contributors
        # -----------------------------------------------------

        if top_negative:

            negative_names = [
                item["feature"]
                for item in top_negative[:3]
            ]

            parts.append(
                "Features pushing the prediction lower: "
                + ", ".join(
                    negative_names
                )
                + "."
            )

        # -----------------------------------------------------
        # Dominant feature
        # -----------------------------------------------------

        if dominant_feature:

            parts.append(
                "The strongest local contributor was "
                f"{dominant_feature}."
            )

        return " ".join(parts)

    # =========================================================
    # SAVE LIME CONFIGURATION
    # =========================================================

    def save(
        self,
        filepath
    ):

        os.makedirs(
            os.path.dirname(filepath),
            exist_ok=True
        )

        if self.training_data is None:
            raise RuntimeError(
                "Training data is required to save "
                "LIME configuration."
            )

        # -----------------------------------------------------
        # Convert training data to numpy
        # -----------------------------------------------------

        if isinstance(
            self.training_data,
            pd.DataFrame
        ):

            missing_features = [
                feature
                for feature in self.feature_names
                if feature not in self.training_data.columns
            ]

            if missing_features:
                raise ValueError(
                    "Cannot save LIME configuration. "
                    f"Missing features: {missing_features}"
                )

            training_array = (
                self.training_data[
                    self.feature_names
                ]
                .values
                .astype(float)
            )

        else:

            training_array = np.asarray(
                self.training_data,
                dtype=float
            )

        # -----------------------------------------------------
        # IMPORTANT:
        # Do NOT save self.explainer.
        #
        # LimeTabularExplainer contains a local lambda
        # function in its discretizer and cannot be pickled
        # reliably on Python 3.14.
        # -----------------------------------------------------

        lime_config = {
            "feature_names": list(
                self.feature_names
            ),

            "training_data": training_array,

            "random_state": 42,

            "discretize_continuous": True
        }

        joblib.dump(
            lime_config,
            filepath
        )

        logger.info(
            "Saved LIME configuration to %s",
            filepath
        )

    # =========================================================
    # LOAD AND RECREATE LIME EXPLAINER
    # =========================================================

    @classmethod
    def load(
        cls,
        filepath,
        model=None
    ):

        data = joblib.load(
            filepath
        )

        if "feature_names" not in data:
            raise ValueError(
                "Invalid LIME artifact: "
                "feature_names not found."
            )

        if "training_data" not in data:
            raise ValueError(
                "Invalid LIME artifact: "
                "training_data not found."
            )

        feature_names = data[
            "feature_names"
        ]

        training_data = data[
            "training_data"
        ]

        # -----------------------------------------------------
        # Recreate explainer instead of loading the original
        # pickled LimeTabularExplainer.
        # -----------------------------------------------------

        instance = cls(
            model=model,
            feature_names=feature_names,
            training_data=training_data
        )

        logger.info(
            "Loaded and recreated LIME explainer from %s",
            filepath
        )

        return instance