"""Training pipeline for CKD prediction without data leakage and with strict feature-order tracking."""

import json
import os
import joblib
import numpy as np
import pandas as pd
import shap
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import KNNImputer, SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import LabelEncoder, StandardScaler


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)
DATA_PATH = os.path.join(ROOT_DIR, "archive", "kidney_disease.csv")
MODEL_DIR = os.path.join(BASE_DIR, "model")
REPORT_DIR = os.path.join(BASE_DIR, "reports")

NUMERIC_COLS = [
    "age", "bp", "sg", "al", "su", "bgr", "bu",
    "sc", "sod", "pot", "hemo", "pcv", "wc", "rc",
]
CATEGORICAL_COLS = [
    "rbc", "pc", "pcc", "ba", "htn",
    "dm", "cad", "appet", "pe", "ane",
]


def load_and_clean_raw(data_path: str = DATA_PATH) -> pd.DataFrame:
    """Load dataset, fix raw formatting typos, and cast numeric/target types."""
    df = pd.read_csv(data_path)
    if "id" in df.columns:
        df = df.drop("id", axis=1)

    df["classification"] = df["classification"].astype(str).str.strip().replace({"ckd\t": "ckd"})
    for col in CATEGORICAL_COLS:
        df[col] = df[col].apply(lambda x: x.strip() if isinstance(x, str) else x)
        df[col] = df[col].replace({"\t?": np.nan, "?": np.nan, "\tno": "no", "\tyes": "yes"})

    for col in NUMERIC_COLS:
        df[col] = df[col].replace({"\t?": np.nan, "?": np.nan})
        df[col] = pd.to_numeric(df[col], errors="coerce")

    df["classification"] = df["classification"].map({"ckd": 1, "notckd": 0})
    return df


def train_and_evaluate() -> dict:
    """Split train/test first, fit transformers strictly on train, evaluate, and export artifacts."""
    print("Loading and cleaning raw data...")
    df = load_and_clean_raw()

    X = df.drop("classification", axis=1)
    y = df["classification"]
    feature_columns = X.columns.tolist()

    # Split BEFORE any imputation, encoding, or scaling to prevent data leakage
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    X_train = X_train.copy()
    X_test = X_test.copy()

    print(f"Train samples: {len(X_train)}, Test samples: {len(X_test)}")
    print("Fitting imputers, encoders, and scaler strictly on X_train...")

    # 1. Impute numeric.  features (fit on train only)
    knn_imputer = KNNImputer(n_neighbors=5)
    X_train[NUMERIC_COLS] = knn_imputer.fit_transform(X_train[NUMERIC_COLS])
    X_test[NUMERIC_COLS] = knn_imputer.transform(X_test[NUMERIC_COLS])

    # 2. Impute categorical features (fit on train only)
    cat_imputer = SimpleImputer(strategy="most_frequent")
    X_train[CATEGORICAL_COLS] = cat_imputer.fit_transform(X_train[CATEGORICAL_COLS])
    X_test[CATEGORICAL_COLS] = cat_imputer.transform(X_test[CATEGORICAL_COLS])

    # 3. Encode categorical features (fit on train only)
    label_encoders = {}
    for col in CATEGORICAL_COLS:
        le = LabelEncoder()
        X_train[col] = le.fit_transform(X_train[col].astype(str))
        X_test[col] = X_test[col].astype(str).apply(
            lambda v: v if v in le.classes_ else le.classes_[0]
        )
        X_test[col] = le.transform(X_test[col])
        label_encoders[col] = le

    # 4. Scale numeric features (fit on train only)
    scaler = StandardScaler()
    X_train[NUMERIC_COLS] = scaler.fit_transform(X_train[NUMERIC_COLS])
    X_test[NUMERIC_COLS] = scaler.transform(X_test[NUMERIC_COLS])

    # Enforce deterministic column order matching feature_columns
    X_train = X_train[feature_columns]
    X_test = X_test[feature_columns]

    # 5. Train models
    print("\n--- Training Random Forest ---")
    rf_model = RandomForestClassifier(n_estimators=100, random_state=42)
    rf_model.fit(X_train, y_train)

    print("\n--- Training K-Nearest Neighbors ---")
    knn_model = KNeighborsClassifier(n_neighbors=5)
    knn_model.fit(X_train, y_train)

    # 6. Evaluate models on leak-free test set
    models = {"Random Forest": rf_model, "KNN": knn_model}
    results = {}
    best_model = None
    best_score = (-1.0, -1.0)  # (recall, f1)

    for name, clf in models.items():
        y_pred = clf.predict(X_test)
        acc = float(accuracy_score(y_test, y_pred))
        prec = float(precision_score(y_test, y_pred))
        rec = float(recall_score(y_test, y_pred))
        f1 = float(f1_score(y_test, y_pred))
        cm = confusion_matrix(y_test, y_pred).tolist()

        results[name] = {
            "accuracy": round(acc, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1_score": round(f1, 4),
            "confusion_matrix": cm,
        }

        print(f"\n{name} Performance (Leak-free Test Set):")
        print(f"Accuracy:  {acc:.4f}")
        print(f"Precision: {prec:.4f}")
        print(f"Recall:    {rec:.4f}")
        print(f"F1-Score:  {f1:.4f}")
        print(f"Confusion Matrix:\n{np.array(cm)}")

        if (rec, f1) > best_score:
            best_score = (rec, f1)
            best_model = clf

    best_name = type(best_model).__name__
    print(f"\nBest model chosen based on Recall & F1: {best_name}")

    # 7. Verify SHAP computation on test set
    if isinstance(best_model, RandomForestClassifier):
        explainer = shap.TreeExplainer(best_model)
        shap_values = explainer.shap_values(X_test)
        if isinstance(shap_values, list):
            ckd_shap = np.asarray(shap_values[1])
        elif getattr(shap_values, "ndim", 0) == 3:
            ckd_shap = shap_values[:, :, 1]
        else:
            ckd_shap = np.asarray(shap_values)

        mean_abs_shap = dict(
            sorted(
                zip(feature_columns, np.abs(ckd_shap).mean(axis=0).round(4).tolist()),
                key=lambda item: item[1],
                reverse=True,
            )
        )
        print("SHAP values calculated successfully. Top 5 features:", list(mean_abs_shap.items())[:5])
    else:
        mean_abs_shap = {}

    # 8. Save models, transformers, and exact feature order
    os.makedirs(MODEL_DIR, exist_ok=True)
    os.makedirs(REPORT_DIR, exist_ok=True)

    joblib.dump(best_model, os.path.join(MODEL_DIR, "ckd_model.pkl"))
    joblib.dump(scaler, os.path.join(MODEL_DIR, "scaler.pkl"))
    joblib.dump(knn_imputer, os.path.join(MODEL_DIR, "knn_imputer.pkl"))
    joblib.dump(cat_imputer, os.path.join(MODEL_DIR, "cat_imputer.pkl"))
    joblib.dump(label_encoders, os.path.join(MODEL_DIR, "label_encoders.pkl"))
    joblib.dump(
        {
            "feature_columns": feature_columns,
            "numeric_cols": NUMERIC_COLS,
            "categorical_cols": CATEGORICAL_COLS,
        },
        os.path.join(MODEL_DIR, "feature_columns.pkl"),
    )

    metrics_payload = {
        "train_size": int(len(X_train)),
        "test_size": int(len(X_test)),
        "feature_columns": feature_columns,
        "selected_model": best_name,
        "models": results,
        "top_shap_features": mean_abs_shap,
    }
    with open(os.path.join(REPORT_DIR, "training_metrics.json"), "w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2, ensure_ascii=False)

    print(f"All artifacts saved to {MODEL_DIR}")
    return metrics_payload


if __name__ == "__main__":
    train_and_evaluate()
