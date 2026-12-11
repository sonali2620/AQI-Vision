"""
Flask REST API for AQI ML Microservice
Endpoints:
- GET  /health           : Health check & model status
- POST /predict          : Real-time AQI prediction & 24h trajectory
- POST /explain          : SHAP explainability decomposition & plain-English summary
- GET  /model-info       : Loaded models, versioning & evaluation metrics
- GET  /historical-sample: Kaggle dataset preview for visualization
"""

import os
import json
import logging
from flask import Flask, request, jsonify
from flask_cors import CORS
from config import PORT, DEBUG, ARTIFACTS_DIR, DATASET_PATH
from models.inference import AQIInferenceEngine

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# Initialize Inference Engine
engine = None
try:
    engine = AQIInferenceEngine(artifacts_dir=ARTIFACTS_DIR)
    logger.info("Inference Engine initialized successfully.")
except Exception as e:
    logger.warning(f"Inference Engine init deferred (models may need training): {e}")

@app.route("/health", methods=["GET"])
def health_check():
    loaded = (engine is not None and engine.model is not None)
    return jsonify({
        "status": "healthy" if loaded else "degraded",
        "service": "AQI Vision Machine Learning Microservice",
        "models_loaded": loaded,
        "explainer_loaded": (engine is not None and engine.explainer is not None)
    }), 200

@app.route("/predict", methods=["POST"])
def predict_aqi():
    global engine
    if engine is None or engine.model is None:
        try:
            engine = AQIInferenceEngine(artifacts_dir=ARTIFACTS_DIR)
        except Exception as e:
            return jsonify({"error": "Model not trained or failed to load", "details": str(e)}), 503

    payload = request.get_json() or {}
    try:
        result = engine.predict(payload)
        return jsonify(result), 200
    except Exception as e:
        logger.error(f"Prediction error: {e}", exc_info=True)
        return jsonify({"error": "Prediction computation failed", "message": str(e)}), 400

@app.route("/explain", methods=["POST"])
def explain_aqi():
    global engine
    if engine is None or engine.explainer is None:
        try:
            engine = AQIInferenceEngine(artifacts_dir=ARTIFACTS_DIR)
        except Exception as e:
            return jsonify({"error": "Explainer not initialized", "details": str(e)}), 503

    payload = request.get_json() or {}
    predicted_val = payload.get("predicted_aqi")
    try:
        explanation = engine.explain(payload, predicted_aqi=predicted_val)
        return jsonify(explanation), 200
    except Exception as e:
        logger.error(f"Explanation error: {e}", exc_info=True)
        return jsonify({"error": "Explainability computation failed", "message": str(e)}), 400

@app.route("/model-info", methods=["GET"])
def model_info():
    metrics_file = os.path.join(ARTIFACTS_DIR, "metrics.json")
    meta_file = os.path.join(ARTIFACTS_DIR, "model_metadata.json")
    multi_metrics_file = os.path.join(ARTIFACTS_DIR, "multimodal_metrics.json")
    multi_meta_file = os.path.join(ARTIFACTS_DIR, "multimodal_metadata.json")
    
    metrics = []
    metadata = {}
    multimodal_metrics = {}
    multimodal_metadata = {}
    
    if os.path.exists(metrics_file):
        with open(metrics_file, "r", encoding="utf-8") as f:
            metrics = json.load(f)
    if os.path.exists(meta_file):
        with open(meta_file, "r", encoding="utf-8") as f:
            metadata = json.load(f)
    if os.path.exists(multi_metrics_file):
        with open(multi_metrics_file, "r", encoding="utf-8") as f:
            multimodal_metrics = json.load(f)
    if os.path.exists(multi_meta_file):
        with open(multi_meta_file, "r", encoding="utf-8") as f:
            multimodal_metadata = json.load(f)

    return jsonify({
        "metadata": metadata,
        "metrics": metrics,
        "multimodal_metrics": multimodal_metrics,
        "multimodal_metadata": multimodal_metadata,
        "active_model": getattr(engine.model, "model_name", "None") if engine else "None",
        "active_version": getattr(engine.model, "version", "None") if engine else "None",
        "multimodal_available": bool(engine is not None and getattr(engine, "multimodal_model", None) is not None)
    }), 200

@app.route("/historical-sample", methods=["GET"])
def historical_sample():
    """
    Returns historical city records from Kaggle dataset for trend visualization
    """
    city = request.args.get("city", "Delhi")
    limit = int(request.args.get("limit", 60))
    if not os.path.exists(DATASET_PATH):
        return jsonify({"error": "Dataset not found", "data": []}), 404
        
    import pandas as pd
    try:
        df = pd.read_csv(DATASET_PATH)
        df.columns = [c.strip().lower() for c in df.columns]
        if 'city' in df.columns:
            city_df = df[df['city'].str.lower() == city.lower()]
            if len(city_df) == 0:
                city_df = df
        else:
            city_df = df
            
        recent = city_df.tail(limit).to_dict(orient="records")
        return jsonify({"city": city, "count": len(recent), "records": recent}), 200
    except Exception as e:
        return jsonify({"error": str(e), "records": []}), 500

if __name__ == "__main__":
    logger.info(f"Starting Flask ML microservice on port {PORT}...")
    app.run(host="0.0.0.0", port=PORT, debug=DEBUG)
