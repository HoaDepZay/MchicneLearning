from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import joblib
import numpy as np
import pandas as pd
import shap
import os

app = FastAPI(title="CKD Prediction API")

# Load models and transformers
MODEL_DIR = os.path.join(os.path.dirname(__file__), "model")

DEFAULT_NUMERIC_COLS = ['age', 'bp', 'sg', 'al', 'su', 'bgr', 'bu', 'sc', 'sod', 'pot', 'hemo', 'pcv', 'wc', 'rc']
DEFAULT_CATEGORICAL_COLS = ['rbc', 'pc', 'pcc', 'ba', 'htn', 'dm', 'cad', 'appet', 'pe', 'ane']

try:
    model = joblib.load(os.path.join(MODEL_DIR, "ckd_model.pkl"))
    scaler = joblib.load(os.path.join(MODEL_DIR, "scaler.pkl"))
    knn_imputer = joblib.load(os.path.join(MODEL_DIR, "knn_imputer.pkl"))
    cat_imputer = joblib.load(os.path.join(MODEL_DIR, "cat_imputer.pkl"))
    label_encoders = joblib.load(os.path.join(MODEL_DIR, "label_encoders.pkl"))
    feature_meta_path = os.path.join(MODEL_DIR, "feature_columns.pkl")
    if os.path.exists(feature_meta_path):
        feature_meta = joblib.load(feature_meta_path)
        feature_columns = feature_meta["feature_columns"]
        numeric_cols = feature_meta["numeric_cols"]
        categorical_cols = feature_meta["categorical_cols"]
    else:
        feature_columns = list(getattr(model, "feature_names_in_", DEFAULT_NUMERIC_COLS + DEFAULT_CATEGORICAL_COLS))
        numeric_cols = DEFAULT_NUMERIC_COLS
        categorical_cols = DEFAULT_CATEGORICAL_COLS
except Exception as e:
    print(f"Error loading models: {e}")
    model = None
    feature_columns = DEFAULT_NUMERIC_COLS + DEFAULT_CATEGORICAL_COLS
    numeric_cols = DEFAULT_NUMERIC_COLS
    categorical_cols = DEFAULT_CATEGORICAL_COLS
    # In production, this might raise or wait for models to be built

# Define expected input schema (match all 24 features used in training)
class PatientData(BaseModel):
    age: float = None
    bp: float = None
    sg: float = None
    al: float = None
    su: float = None
    rbc: str = None
    pc: str = None
    pcc: str = None
    ba: str = None
    bgr: float = None
    bu: float = None
    sc: float = None
    sod: float = None
    pot: float = None
    hemo: float = None
    pcv: float = None
    wc: float = None
    rc: float = None
    htn: str = None
    dm: str = None
    cad: str = None
    appet: str = None
    pe: str = None
    ane: str = None

@app.get("/health")
def health_check():
    if model is None:
        raise HTTPException(status_code=503, detail="Model artifacts not loaded")
    return {"status": "ok", "feature_count": len(feature_columns)}


@app.post("/api/predict")
def predict_ckd(data: PatientData):
    if model is None:
        raise HTTPException(status_code=503, detail="Model artifacts not loaded")

    input_data = data.model_dump()
    df = pd.DataFrame([input_data])

    # Coerce numeric columns (None -> NaN) and clean categorical None -> NaN before imputing
    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    for col in categorical_cols:
        df[col] = df[col].replace({None: np.nan})

    # 1. Impute Missing
    df[numeric_cols] = knn_imputer.transform(df[numeric_cols])
    df[categorical_cols] = cat_imputer.transform(df[categorical_cols])

    # 2. Encode
    for col in categorical_cols:
        le = label_encoders[col]
        df[col] = df[col].astype(str)
        # Handle unseen labels by mapping to a known value before transform
        df[col] = df[col].apply(lambda x: x if x in le.classes_ else le.classes_[0])
        df[col] = le.transform(df[col])

    # 3. Scale
    df[numeric_cols] = scaler.transform(df[numeric_cols])

    # Ensure exact training column order
    X = df[feature_columns]

    # 4. Predict
    prediction = int(model.predict(X)[0])
    probabilities = model.predict_proba(X)[0]
    confidence = float(probabilities[1] if prediction == 1 else probabilities[0])

    # 5. SHAP values for interpretability
    try:
        explainer = shap.TreeExplainer(model)
        shap_values = explainer.shap_values(X)
        if getattr(shap_values, "ndim", 0) == 3:
            class1_vals = shap_values[0, :, 1]
        elif isinstance(shap_values, list):
            class1_vals = shap_values[1][0]
        else:
            class1_vals = shap_values[0]
        feature_importance = {col: float(val) for col, val in zip(X.columns, class1_vals)}
    except Exception:
        feature_importance = {}

    return {
        "prediction": "CKD" if prediction == 1 else "Not CKD",
        "confidence_percentage": round(confidence * 100, 2),
        "shap_importance": feature_importance
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
