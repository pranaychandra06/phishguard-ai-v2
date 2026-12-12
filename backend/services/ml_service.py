import json
from pathlib import Path
from urllib.parse import urlparse

import joblib
import pandas as pd

from utils.features import extract_features


BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_DIR = BASE_DIR / "models"

MODEL_PATH = MODEL_DIR / "phishing_model.pkl"
FEATURE_PATH = MODEL_DIR / "feature_names.json"
METRICS_PATH = MODEL_DIR / "metrics.json"


# Load existing trained model
model = joblib.load(MODEL_PATH)


# Load feature names
with open(FEATURE_PATH, "r", encoding="utf-8") as file:
    feature_names = json.load(file)


def analyze_url(url: str):

    # Extract URL features
    features = extract_features(url)

    # Prepare model input
    input_data = pd.DataFrame(
        [features],
        columns=feature_names
    )

    if input_data.isna().any().any():
        raise ValueError("Model feature mismatch")

    # Predict phishing risk
    probabilities = model.predict_proba(input_data)[0]

    classes = list(model.classes_)
    phishing_index = classes.index(0)

    risk_score = round(
        float(probabilities[phishing_index]) * 100,
        2
    )

    # Classify URL
    if risk_score >= 70:
        classification = "Phishing"
        risk_level = "High"

    elif risk_score >= 35:
        classification = "Suspicious"
        risk_level = "Medium"

    else:
        classification = "Likely Safe"
        risk_level = "Low"

    # Extract domain
    domain = urlparse(url).hostname

    # Convert feature values to JSON-compatible types
    clean_features = {
        name: float(input_data.iloc[0][name])
        for name in feature_names
    }

    return {
        "domain": domain,
        "risk_score": risk_score,
        "classification": classification,
        "risk_level": risk_level,
        "model": "Random Forest",
        "features": clean_features
    }


def get_model_metrics():

    with open(METRICS_PATH, "r", encoding="utf-8") as file:
        return json.load(file)


def get_feature_importance():

    importance = model.feature_importances_

    results = [
        {
            "feature": name,
            "importance": round(float(value) * 100, 4)
        }
        for name, value in zip(feature_names, importance)
    ]

    return sorted(
        results,
        key=lambda item: item["importance"],
        reverse=True
    )