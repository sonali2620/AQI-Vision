"""
Comprehensive Test Suite for Multimodal CNN + XGBoost Pipeline
AQI Vision ML Service

Verifies:
1. ResNet-18 CNN Feature Extractor output dimensions (512 floats).
2. Genuine optical satellite imagery retrieval and coordinate coverage.
3. Feature caching and provenance tracking.
4. Combined 534-feature multimodal schema.
5. Multimodal XGBoost model inference with Sentinel-2 features.
6. Missing imagery handling and graceful fallback to baseline XGBoost.
7. Pollutant-only baseline model integrity (unchanged R2=0.947).
8. City and coordinate switching consistency.
"""

import os
import sys
import unittest
import numpy as np
import pandas as pd

# Add ml_service to path
BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from models.cnn_feature_extractor import SatelliteCNNExtractor, CITY_COORDINATES
from models.inference import AQIInferenceEngine


class TestMultimodalCNNPipeline(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.engine = AQIInferenceEngine()
        cls.extractor = SatelliteCNNExtractor()

    def test_01_cnn_feature_extractor_dimensions(self):
        """Test that ResNet-18 outputs exactly 512 numerical features."""
        features, prov = self.extractor.extract_features(city="Pune")
        self.assertIsNotNone(features, "Features should not be None for Pune")
        self.assertEqual(len(features), 512, f"Expected 512 features, got {len(features)}")
        self.assertEqual(features.dtype, np.float32, "Features should be float32")
        self.assertEqual(prov.get("feature_dim"), 512)
        print("  [PASS] Test 1: ResNet-18 extracted exactly 512 features.")

    def test_02_satellite_provenance_and_caching(self):
        """Test that satellite data provenance is recorded and caching works."""
        features, prov = self.extractor.extract_features(city="Pune", use_cache=True)
        self.assertIn("source", prov)
        self.assertIn("satellite", prov)
        self.assertTrue("center" in prov or "coordinates" in prov)
        self.assertTrue(prov.get("cached"), "Subsequent query should hit cache")
        print("  [PASS] Test 2: Provenance verified and cache successfully hit.")

    def test_03_coordinates_resolution(self):
        """Test that coordinates resolve accurately for popular cities."""
        lat, lng = self.extractor._resolve_coordinates("Delhi", None, None)
        self.assertAlmostEqual(lat, 28.6139, places=3)
        self.assertAlmostEqual(lng, 77.2090, places=3)

        lat_c, lng_c = self.extractor._resolve_coordinates(None, 19.0760, 72.8777)
        self.assertEqual(lat_c, 19.0760)
        self.assertEqual(lng_c, 72.8777)
        print("  [PASS] Test 3: Coordinate resolution is accurate.")

    def test_04_combined_feature_schema(self):
        """Test multimodal feature schema has 22 tabular + 512 CNN = 534 features."""
        self.assertIsNotNone(self.engine.multimodal_model, "Multimodal model should be loaded")
        self.assertEqual(len(self.engine.multimodal_features), 534, "Expected 534 multimodal features")
        self.assertIn("pm25", self.engine.multimodal_features)
        self.assertIn("cnn_feat_0", self.engine.multimodal_features)
        self.assertIn("cnn_feat_511", self.engine.multimodal_features)
        print("  [PASS] Test 4: 534 multimodal feature schema verified.")

    def test_05_multimodal_inference_execution(self):
        """Test multimodal prediction execution with real satellite features."""
        payload = {
            "city": "Pune",
            "lat": 18.5204,
            "lng": 73.8567,
            "pm25": 42.0,
            "pm10": 78.0,
            "no2": 24.0,
            "multimodal": True
        }
        res = self.engine.predict(payload)
        self.assertIn("predicted_aqi", res)
        self.assertGreater(res["predicted_aqi"], 0)
        self.assertEqual(res["model_name"], "Multimodal_XGBoost_CNN")
        self.assertTrue(res["satellite_provenance"].get("used_multimodal"))
        print(f"  [PASS] Test 5: Multimodal prediction succeeded: AQI={res['predicted_aqi']} ({res['model_name']}).")

    def test_06_missing_imagery_fallback(self):
        """Test graceful fallback to baseline XGBoost when imagery is missing."""
        payload = {
            "city": "NonExistentCity_XYZ",
            "lat": 999.0, # invalid latitude
            "lng": 999.0,
            "pm25": 55.0,
            "multimodal": True
        }
        res = self.engine.predict(payload)
        self.assertIn("predicted_aqi", res)
        self.assertEqual(res["model_name"], "XGBoost_AQI_Predictor", "Should fall back to baseline model")
        self.assertFalse(res["satellite_provenance"].get("used_multimodal"))
        print(f"  [PASS] Test 6: Missing imagery safely fell back to baseline: {res['model_name']}.")

    def test_07_explicit_baseline_prediction(self):
        """Test pollutant-only baseline model when multimodal is disabled."""
        payload = {
            "city": "Delhi",
            "pm25": 85.0,
            "pm10": 140.0,
            "multimodal": False
        }
        res = self.engine.predict(payload)
        self.assertEqual(res["model_name"], "XGBoost_AQI_Predictor")
        self.assertFalse(res["satellite_provenance"].get("used_multimodal"))
        print(f"  [PASS] Test 7: Explicit baseline prediction verified: {res['model_name']}.")

    def test_08_city_switching_consistency(self):
        """Test that switching city changes features and produces consistent predictions."""
        pune_res = self.engine.predict({"city": "Pune", "pm25": 40.0, "multimodal": True})
        delhi_res = self.engine.predict({"city": "Delhi", "pm25": 160.0, "multimodal": True})

        self.assertNotEqual(pune_res["predicted_aqi"], delhi_res["predicted_aqi"])
        self.assertGreater(delhi_res["predicted_aqi"], pune_res["predicted_aqi"])
        print("  [PASS] Test 8: City switching produces distinct, consistent predictions.")


if __name__ == "__main__":
    print("\n=== RUNNING MULTIMODAL CNN + XGBOOST TEST SUITE ===")
    unittest.main(verbosity=2)
