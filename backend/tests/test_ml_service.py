import json
import math
import pytest
import joblib
import numpy as np

from services.ml_service import (
    analyze_url,
    get_model_metrics,
    get_feature_importance,
    model,
    feature_names,
    MODEL_DIR,
    MODEL_PATH,
    FEATURE_PATH,
    METRICS_PATH
)


SAFE_URL = "https://www.google.com"

TEST_URL = (
    "http://192.168.1.10/login/verify/account"
)


def test_model_file_exists():
    assert MODEL_PATH.exists()


def test_feature_file_exists():
    assert FEATURE_PATH.exists()


def test_metrics_file_exists():
    assert METRICS_PATH.exists()


def test_model_loaded():
    assert model is not None
    assert hasattr(model, "predict_proba")


def test_model_classes():
    assert set(model.classes_) == {0, 1}


def test_feature_names_count():
    assert len(feature_names) == 20


def test_feature_names_unique():
    assert len(set(feature_names)) == 20


def test_model_feature_compatibility():
    assert model.n_features_in_ == len(feature_names)


def test_url_prediction():
    result = analyze_url(SAFE_URL)
    assert isinstance(result, dict)


def test_prediction_response_fields():
    result = analyze_url(SAFE_URL)

    expected = {
        "domain",
        "risk_score",
        "classification",
        "risk_level",
        "model",
        "features"
    }

    assert expected.issubset(result.keys())


def test_domain_extraction():
    result = analyze_url(SAFE_URL)
    assert result["domain"] == "www.google.com"


def test_risk_score_range():
    result = analyze_url(SAFE_URL)
    assert 0 <= result["risk_score"] <= 100


def test_risk_score_numeric():
    result = analyze_url(SAFE_URL)
    assert isinstance(result["risk_score"], float)
    assert math.isfinite(result["risk_score"])


def test_valid_classification():
    result = analyze_url(SAFE_URL)

    assert result["classification"] in [
        "Phishing",
        "Suspicious",
        "Likely Safe"
    ]


def test_valid_risk_level():
    result = analyze_url(SAFE_URL)

    assert result["risk_level"] in [
        "High",
        "Medium",
        "Low"
    ]


def test_classification_consistency():
    for url in [SAFE_URL, TEST_URL]:

        result = analyze_url(url)
        score = result["risk_score"]

        if score >= 70:
            assert result["classification"] == "Phishing"
            assert result["risk_level"] == "High"

        elif score >= 35:
            assert result["classification"] == "Suspicious"
            assert result["risk_level"] == "Medium"

        else:
            assert result["classification"] == "Likely Safe"
            assert result["risk_level"] == "Low"


def test_model_name():
    result = analyze_url(SAFE_URL)
    assert result["model"] == "Random Forest"


def test_prediction_feature_count():
    result = analyze_url(SAFE_URL)
    assert len(result["features"]) == 20


def test_prediction_feature_names():
    result = analyze_url(SAFE_URL)

    assert set(result["features"]) == set(feature_names)


def test_prediction_feature_values():
    result = analyze_url(SAFE_URL)

    for value in result["features"].values():
        assert isinstance(value, float)
        assert math.isfinite(value)


def test_prediction_consistency():
    first = analyze_url(SAFE_URL)
    second = analyze_url(SAFE_URL)

    assert first == second


def test_json_serialization():
    result = analyze_url(SAFE_URL)

    serialized = json.dumps(result, allow_nan=False)

    assert isinstance(serialized, str)


def test_metrics_loading():
    metrics = get_model_metrics()

    assert isinstance(metrics, dict)
    assert len(metrics) > 0


def test_metrics_accuracy():
    metrics = get_model_metrics()

    assert "accuracy" in metrics
    assert 0 <= metrics["accuracy"] <= 1


def test_feature_importance_loading():
    importance = get_feature_importance()

    assert isinstance(importance, list)
    assert len(importance) == 20


def test_feature_importance_fields():
    for item in get_feature_importance():

        assert "feature" in item
        assert "importance" in item

        assert 0 <= item["importance"] <= 100


def test_feature_importance_names():
    importance = get_feature_importance()

    names = {item["feature"] for item in importance}

    assert names == set(feature_names)


def test_feature_importance_sorted():
    importance = get_feature_importance()

    values = [
        item["importance"]
        for item in importance
    ]

    assert values == sorted(values, reverse=True)


def test_feature_importance_total():
    importance = get_feature_importance()

    total = sum(
        item["importance"]
        for item in importance
    )

    assert total == pytest.approx(100, abs=0.01)


@pytest.mark.parametrize(
    "filename",
    [
        "random_forest.pkl",
        "xgboost_model.pkl",
        "logistic_regression.pkl"
    ]
)
def test_comparison_model_loading(filename):

    path = MODEL_DIR / "comparison" / filename

    assert path.exists()

    comparison_model = joblib.load(path)

    assert hasattr(comparison_model, "predict_proba")
    assert comparison_model.n_features_in_ == 20
    assert set(comparison_model.classes_) == {0, 1}


@pytest.mark.parametrize(
    "score, expected_class, expected_level",
    [
        (0, "Likely Safe", "Low"),
        (34.99, "Likely Safe", "Low"),
        (35, "Suspicious", "Medium"),
        (69.99, "Suspicious", "Medium"),
        (70, "Phishing", "High"),
        (100, "Phishing", "High")
    ]
)
def test_risk_thresholds(
    monkeypatch,
    score,
    expected_class,
    expected_level
):

    phishing_index = list(model.classes_).index(0)

    probabilities = [0.0, 0.0]

    probabilities[phishing_index] = score / 100
    probabilities[1 - phishing_index] = 1 - score / 100

    monkeypatch.setattr(
        model,
        "predict_proba",
        lambda data: np.array([probabilities])
    )

    result = analyze_url(SAFE_URL)

    assert result["risk_score"] == score
    assert result["classification"] == expected_class
    assert result["risk_level"] == expected_level