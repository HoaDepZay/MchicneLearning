import json
import os
import sys

import joblib
from fastapi.testclient import TestClient

AI_SERVICE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if AI_SERVICE_DIR not in sys.path:
    sys.path.insert(0, AI_SERVICE_DIR)

from api import app  # noqa: E402

client = TestClient(app)
MODEL_DIR = os.path.join(AI_SERVICE_DIR, "model")
REPORTS_DIR = os.path.join(AI_SERVICE_DIR, "reports")


def test_health_endpoint():
    resp = client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["feature_count"] == 24


def test_artifact_integrity_and_feature_order():
    model = joblib.load(os.path.join(MODEL_DIR, "ckd_model.pkl"))
    feature_meta = joblib.load(os.path.join(MODEL_DIR, "feature_columns.pkl"))
    feature_columns = feature_meta["feature_columns"]

    assert len(feature_columns) == 24
    assert list(model.feature_names_in_) == feature_columns


def test_training_metrics_and_eda_outputs_exist():
    metrics_path = os.path.join(REPORTS_DIR, "training_metrics.json")
    eda_summary_path = os.path.join(REPORTS_DIR, "eda_summary.md")
    assert os.path.exists(metrics_path)
    assert os.path.exists(eda_summary_path)

    with open(metrics_path, "r", encoding="utf-8") as f:
        metrics = json.load(f)

    assert metrics["train_size"] == 320
    assert metrics["test_size"] == 80
    assert len(metrics["feature_columns"]) == 24
    assert "Random Forest" in metrics["models"]
    assert "KNN" in metrics["models"]


def test_predict_ckd_case():
    payload = {
        "age": 62,
        "bp": 90,
        "sg": 1.010,
        "al": 3.0,
        "su": 2.0,
        "rbc": "abnormal",
        "pc": "abnormal",
        "pcc": "present",
        "ba": "present",
        "bgr": 260,
        "bu": 88,
        "sc": 4.8,
        "sod": 128,
        "pot": 5.6,
        "hemo": 8.4,
        "pcv": 26,
        "wc": 11200,
        "rc": 3.1,
        "htn": "yes",
        "dm": "yes",
        "cad": "yes",
        "appet": "poor",
        "pe": "yes",
        "ane": "yes",
    }
    resp = client.post("/api/predict", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["prediction"] == "CKD"
    assert 0 <= data["confidence_percentage"] <= 100
    shap_map = data["shap_importance"]
    assert len(shap_map) == 24
    assert all(isinstance(v, float) for v in shap_map.values())


def test_predict_healthy_case():
    payload = {
        "age": 35,
        "bp": 70,
        "sg": 1.025,
        "al": 0.0,
        "su": 0.0,
        "rbc": "normal",
        "pc": "normal",
        "pcc": "notpresent",
        "ba": "notpresent",
        "bgr": 95,
        "bu": 22,
        "sc": 0.8,
        "sod": 141,
        "pot": 4.2,
        "hemo": 15.2,
        "pcv": 46,
        "wc": 7100,
        "rc": 5.1,
        "htn": "no",
        "dm": "no",
        "cad": "no",
        "appet": "good",
        "pe": "no",
        "ane": "no",
    }
    resp = client.post("/api/predict", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["prediction"] == "Not CKD"
    assert 0 <= data["confidence_percentage"] <= 100
    assert len(data["shap_importance"]) == 24


def test_predict_partial_missing_inputs():
    payload = {
        "age": 55,
        "bp": 80,
        "sc": 2.9,
        "hemo": 10.2,
        "htn": "yes",
    }
    resp = client.post("/api/predict", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["prediction"] in ("CKD", "Not CKD")
    assert 0 <= data["confidence_percentage"] <= 100
    shap_map = data["shap_importance"]
    assert len(shap_map) == 24
    assert all(isinstance(v, float) for v in shap_map.values())
