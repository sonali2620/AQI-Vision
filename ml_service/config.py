"""
Configuration for Flask ML Microservice
"""
import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

PORT = int(os.environ.get("PORT", 8000))
DEBUG = os.environ.get("DEBUG", "false").lower() == "true"
ARTIFACTS_DIR = os.path.join(BASE_DIR, "saved_artifacts")
DATASET_PATH = os.path.join(BASE_DIR, "data", "dataset", "city_day.csv")
