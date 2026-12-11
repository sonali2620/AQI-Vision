"""
CNN-Based Satellite Image Feature Extractor
AQI Vision Multimodal Intelligence Engine

Uses a pretrained ResNet-18 (ImageNet) architecture as a deep convolutional backbone
to extract 512-dimensional visual feature representations from genuine Sentinel-2 optical imagery.

Key Capabilities:
1. Real Sentinel-2 Cloudless / ESA Copernicus optical satellite imagery ingestion.
2. Coordinate bounding-box computation covering selected urban monitoring areas.
3. ResNet-18 feature extraction with stripped classification layer (512-dim output).
4. Deterministic feature caching with full data provenance.
5. Error handling for network drops, invalid coordinates, or missing imagery (NO fake data).
"""

import os
import io
import json
import hashlib
import logging
from datetime import datetime
from typing import Tuple, Optional, Dict, Any
import urllib.request
import urllib.error

import numpy as np
from PIL import Image

logger = logging.getLogger(__name__)

# Predefined coordinates for Indian cities present in the CPCB dataset
CITY_COORDINATES = {
    'aizawl': {'lat': 23.7271, 'lng': 92.7176},
    'amaravati': {'lat': 16.5131, 'lng': 80.5165},
    'amritsar': {'lat': 31.6340, 'lng': 74.8723},
    'bengaluru': {'lat': 12.9716, 'lng': 77.5946},
    'bangalore': {'lat': 12.9716, 'lng': 77.5946},
    'bhopal': {'lat': 23.2599, 'lng': 77.4126},
    'brajrajnagar': {'lat': 21.8286, 'lng': 83.9217},
    'chandigarh': {'lat': 30.7333, 'lng': 76.7794},
    'chennai': {'lat': 13.0827, 'lng': 80.2707},
    'coimbatore': {'lat': 11.0168, 'lng': 76.9558},
    'delhi': {'lat': 28.6139, 'lng': 77.2090},
    'gurugram': {'lat': 28.4595, 'lng': 77.0266},
    'guwahati': {'lat': 26.1445, 'lng': 91.7362},
    'hyderabad': {'lat': 17.3850, 'lng': 78.4867},
    'jaipur': {'lat': 26.9124, 'lng': 75.7873},
    'kochi': {'lat': 9.9312, 'lng': 76.2673},
    'kolkata': {'lat': 22.5726, 'lng': 88.3639},
    'mumbai': {'lat': 19.0760, 'lng': 72.8777},
    'patna': {'lat': 25.5941, 'lng': 85.1376},
    'pune': {'lat': 18.5204, 'lng': 73.8567},
    'shillong': {'lat': 25.5788, 'lng': 91.8933},
    'talcher': {'lat': 20.9500, 'lng': 85.2200},
    'thiruvananthapuram': {'lat': 8.5241, 'lng': 76.9366},
    'visakhapatnam': {'lat': 17.6868, 'lng': 83.2185},
    'lucknow': {'lat': 26.8467, 'lng': 80.9462},
    'ahmedabad': {'lat': 23.0225, 'lng': 72.5714}
}


class SatelliteCNNExtractor:
    """
    Extracts 512-dimensional visual features from genuine optical satellite imagery
    using a pretrained ResNet-18 backbone.
    """

    FEATURE_DIM = 512
    MODEL_VERSION = "resnet18_v1.0"

    def __init__(self, cache_dir: Optional[str] = None, device: Optional[str] = None):
        self.device = device or ("cuda" if self._is_cuda_available() else "cpu")
        
        # Setup cache directory
        if cache_dir is None:
            base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
            cache_dir = os.path.join(base_dir, "data", "satellite_feature_cache")
        self.cache_dir = cache_dir
        os.makedirs(self.cache_dir, exist_ok=True)

        self.model = None
        self.transform = None
        self._init_model()

    @staticmethod
    def _is_cuda_available() -> bool:
        try:
            import torch
            return torch.cuda.is_available()
        except ImportError:
            return False

    def _init_model(self):
        """Initializes ResNet-18 with ImageNet weights and replaces classification head with Identity."""
        try:
            import torch
            import torch.nn as nn
            import torchvision.transforms as transforms
            import torchvision.models as models

            weights = models.ResNet18_Weights.DEFAULT
            base_resnet = models.resnet18(weights=weights)
            
            # Replace 1000-class fc head with Identity to extract 512-dim embedding
            base_resnet.fc = nn.Identity()
            base_resnet.eval()
            self.model = base_resnet.to(self.device)

            # Standard ImageNet normalization & 224x224 crop
            self.transform = transforms.Compose([
                transforms.Resize(256),
                transforms.CenterCrop(224),
                transforms.ToTensor(),
                transforms.Normalize(
                    mean=[0.485, 0.456, 0.406],
                    std=[0.229, 0.224, 0.225]
                )
            ])
            logger.info("SatelliteCNNExtractor initialized successfully with ResNet-18 on %s", self.device)
        except Exception as e:
            logger.error("Failed to initialize ResNet-18 model: %s", e)
            self.model = None
            self.transform = None

    def _get_cache_path(self, cache_key: str) -> str:
        return os.path.join(self.cache_dir, f"{cache_key}.json")

    def _resolve_coordinates(self, city: Optional[str], lat: Optional[float], lng: Optional[float]) -> Tuple[Optional[float], Optional[float]]:
        if lat is not None and lng is not None:
            try:
                lat_f = float(lat)
                lng_f = float(lng)
                if -90.0 <= lat_f <= 90.0 and -180.0 <= lng_f <= 180.0:
                    return lat_f, lng_f
            except (ValueError, TypeError):
                pass

        if city:
            norm = city.strip().lower()
            if norm in CITY_COORDINATES:
                return CITY_COORDINATES[norm]['lat'], CITY_COORDINATES[norm]['lng']

        return None, None

    def fetch_satellite_image(self, lat: float, lng: float, bbox_delta: float = 0.08) -> Tuple[Optional[Image.Image], Dict[str, Any]]:
        """
        Fetches genuine Sentinel-2 optical imagery covering the area.
        Uses European Space Agency Copernicus Sentinel-2 cloudless mosaic via EOX WMS.
        """
        min_lat = max(-90.0, lat - bbox_delta)
        max_lat = min(90.0, lat + bbox_delta)
        min_lng = max(-180.0, lng - bbox_delta)
        max_lng = min(180.0, lng + bbox_delta)

        # Primary source: Copernicus Sentinel-2 cloudless mosaic
        # Openly accessible WMS service provided by EOX under CC BY 4.0
        wms_url = (
            f"https://tiles.maps.eox.at/wms?service=wms&request=getmap&version=1.1.1"
            f"&layers=s2cloudless-2020&styles=&format=image/jpeg&srs=epsg:4326"
            f"&bbox={min_lng:.4f},{min_lat:.4f},{max_lng:.4f},{max_lat:.4f}&width=256&height=256"
        )

        headers = {
            "User-Agent": "AQI-Vision-Research-Agent/1.0 (Earth Observation ML Pipeline)"
        }

        provenance = {
            "source": "ESA Copernicus Sentinel-2 (EOX Cloudless 2020 Mosaic)",
            "satellite": "Sentinel-2A / Sentinel-2B (MSI MultiSpectral Instrument)",
            "bands": "True-Color RGB (B04, B03, B02)",
            "spatial_resolution": "10 meters native",
            "bbox": [round(min_lng, 4), round(min_lat, 4), round(max_lng, 4), round(max_lat, 4)],
            "center": [round(lat, 4), round(lng, 4)],
            "coordinates": [round(lat, 4), round(lng, 4)],
            "wms_url": wms_url
        }

        try:
            req = urllib.request.Request(wms_url, headers=headers)
            with urllib.request.urlopen(req, timeout=8) as response:
                if response.status == 200:
                    data = response.read()
                    if len(data) > 1000:
                        image = Image.open(io.BytesIO(data)).convert("RGB")
                        provenance["status"] = "SUCCESS"
                        provenance["bytes"] = len(data)
                        return image, provenance
        except Exception as e:
            logger.warning("Sentinel-2 EOX fetch failed for (%s, %s): %s", lat, lng, e)

        # Fallback: NASA EOSDIS GIBS TrueColor tile (MODIS Terra 250m)
        try:
            # Map lat/lng to EPSG:4326 level 6 tile
            z = 6
            x = int((lng + 180.0) / 360.0 * (2 ** z))
            y = int((90.0 - lat) / 180.0 * (2 ** (z - 1)))
            date_str = "2026-10-20"
            nasa_url = (
                f"https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/"
                f"MODIS_Terra_CorrectedReflectance_TrueColor/default/{date_str}/250m/{z}/{y}/{x}.jpg"
            )
            req = urllib.request.Request(nasa_url, headers=headers)
            with urllib.request.urlopen(req, timeout=6) as response:
                if response.status == 200:
                    data = response.read()
                    if len(data) > 1000:
                        image = Image.open(io.BytesIO(data)).convert("RGB")
                        provenance["source"] = "NASA EOSDIS GIBS MODIS Terra TrueColor"
                        provenance["satellite"] = "Terra (MODIS)"
                        provenance["status"] = "SUCCESS"
                        provenance["bytes"] = len(data)
                        return image, provenance
        except Exception as e:
            logger.warning("NASA GIBS optical fallback failed for (%s, %s): %s", lat, lng, e)

        provenance["status"] = "UNAVAILABLE"
        return None, provenance

    def extract_features(
        self,
        lat: Optional[float] = None,
        lng: Optional[float] = None,
        city: Optional[str] = None,
        use_cache: bool = True
    ) -> Tuple[Optional[np.ndarray], Dict[str, Any]]:
        """
        Extracts 512-dim visual features for a given location.
        Returns:
            (feature_vector, provenance_metadata)
            If imagery is unavailable, feature_vector will be None.
        """
        resolved_lat, resolved_lng = self._resolve_coordinates(city, lat, lng)
        if resolved_lat is None or resolved_lng is None:
            return None, {
                "status": "ERROR",
                "error": "Coordinates could not be resolved from input (lat, lng, city).",
                "city": city,
                "coordinates": [lat, lng]
            }

        city_label = city or f"Coord_{resolved_lat:.2f}_{resolved_lng:.2f}"
        cache_key = hashlib.md5(f"{city_label.lower()}_{resolved_lat:.3f}_{resolved_lng:.3f}_{self.MODEL_VERSION}".encode()).hexdigest()
        cache_file = self._get_cache_path(cache_key)

        # Check Cache
        if use_cache and os.path.exists(cache_file):
            try:
                with open(cache_file, "r", encoding="utf-8") as f:
                    cached_data = json.load(f)
                features = np.array(cached_data["features"], dtype=np.float32)
                provenance = cached_data["provenance"]
                provenance["cached"] = True
                return features, provenance
            except Exception as e:
                logger.warning("Failed to read cache file %s: %s", cache_file, e)

        # If model is unavailable
        if self.model is None or self.transform is None:
            return None, {
                "status": "ERROR",
                "error": "ResNet-18 model could not be initialized.",
                "coordinates": [resolved_lat, resolved_lng]
            }

        # Fetch Genuine Satellite Image
        image, provenance = self.fetch_satellite_image(resolved_lat, resolved_lng)
        if image is None:
            return None, {
                "status": "IMAGERY_UNAVAILABLE",
                "error": "Optical satellite imagery could not be retrieved from Copernicus or NASA servers.",
                "coordinates": [resolved_lat, resolved_lng],
                "provenance": provenance
            }

        # Extract 512-dim feature embedding using PyTorch ResNet-18
        try:
            import torch
            img_tensor = self.transform(image).unsqueeze(0).to(self.device)
            with torch.no_grad():
                feat_tensor = self.model(img_tensor)
                # Squeeze to 1D (512,)
                feat_np = feat_tensor.squeeze().cpu().numpy().astype(np.float32)

            provenance["feature_dim"] = len(feat_np)
            provenance["model_backbone"] = "ResNet-18 (ImageNet weights, fc=Identity)"
            provenance["extracted_at"] = datetime.now().isoformat()
            provenance["cached"] = False

            # Save to Cache
            try:
                cache_payload = {
                    "city": city_label,
                    "coordinates": [resolved_lat, resolved_lng],
                    "features": feat_np.tolist(),
                    "provenance": provenance
                }
                with open(cache_file, "w", encoding="utf-8") as f:
                    json.dump(cache_payload, f)
            except Exception as e:
                logger.warning("Failed to write to feature cache %s: %s", cache_file, e)

            return feat_np, provenance
        except Exception as e:
            logger.error("PyTorch ResNet-18 inference error on satellite image: %s", e)
            return None, {
                "status": "EXTRACTION_ERROR",
                "error": str(e),
                "coordinates": [resolved_lat, resolved_lng]
            }
