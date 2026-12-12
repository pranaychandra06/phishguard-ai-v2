import json
import time
from pathlib import Path
from urllib.parse import urlsplit

import joblib
import pandas as pd
import numpy as np

from sklearn.model_selection import GroupShuffleSplit
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
)

from xgboost import XGBClassifier
from utils.features import extract_features


BASE_DIR = Path(__file__).resolve().parent

DATA_PATH = BASE_DIR / "data" / "phishing_urls.csv"

OUTPUT_DIR = BASE_DIR / "models" / "comparison"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42


def get_domain(url):
    try:
        return urlsplit(url).hostname or ""
    except ValueError:
        return ""


def main():

    print("=" * 60)
    print("PHISHGUARD AI 2.0")
    print("ADVANCED MACHINE LEARNING MODEL TRAINING")
    print("=" * 60)

    # Load dataset

    print("\n[1/6] Loading dataset...")

    df = pd.read_csv(
        DATA_PATH,
        usecols=["URL", "label"]
    )

    df = df.dropna(
        subset=["URL", "label"]
    ).copy()

    df = df[df["label"].isin([0, 1])]

    df["URL"] = df["URL"].astype(str).str.strip()

    # Remove conflicting labels and duplicate URLs

    conflicts = df.groupby("URL")["label"].transform(
        "nunique"
    ) > 1

    df = df[~conflicts]

    df = df.drop_duplicates(
        subset=["URL"]
    ).reset_index(drop=True)

    df["domain"] = df["URL"].map(get_domain)

    df = df[df["domain"] != ""].reset_index(drop=True)

    print("Total usable records:", len(df))
    print("Phishing URLs:", int((df["label"] == 0).sum()))
    print("Legitimate URLs:", int((df["label"] == 1).sum()))

    # Extract URL features

    print("\n[2/6] Extracting URL features...")

    feature_rows = []
    valid_indices = []

    for index, url in enumerate(df["URL"]):

        try:
            features = extract_features(url)

            if not isinstance(features, dict):
                raise TypeError(
                    "extract_features must return a dictionary"
                )

            feature_rows.append(features)
            valid_indices.append(index)

        except (ValueError, UnicodeError):
            continue

        if (index + 1) % 25000 == 0:
            print(
                f"Processed {index + 1:,} "
                f"of {len(df):,} URLs"
            )

    X = pd.DataFrame(feature_rows)

    X = X.apply(pd.to_numeric, errors="raise")

    X = X.replace(
        [np.inf, -np.inf],
        np.nan
    ).fillna(0)

    valid_df = df.iloc[valid_indices].reset_index(drop=True)

    y = valid_df["label"].astype(int)

    groups = valid_df["domain"]

    print("Extracted records:", len(X))
    print("Total features:", X.shape[1])

    # Domain-grouped dataset split

    print("\n[3/6] Splitting dataset...")

    splitter = GroupShuffleSplit(
        n_splits=1,
        test_size=0.20,
        random_state=RANDOM_STATE,
    )

    train_idx, test_idx = next(
        splitter.split(X, y, groups)
    )

    X_train = X.iloc[train_idx]
    X_test = X.iloc[test_idx]

    y_train = y.iloc[train_idx]
    y_test = y.iloc[test_idx]

    if y_train.nunique() != 2 or y_test.nunique() != 2:
        raise ValueError(
            "Both classes must exist in train and test data."
        )

    assert not (
        set(groups.iloc[train_idx])
        & set(groups.iloc[test_idx])
    )

    print("Training samples:", len(X_train))
    print("Testing samples:", len(X_test))

    # Define models

    print("\n[4/6] Initializing models...")

    models = {

        "Random Forest": RandomForestClassifier(
            n_estimators=100,
            max_depth=20,
            min_samples_leaf=2,
            class_weight="balanced",
            random_state=RANDOM_STATE,
            n_jobs=4,
        ),

        "XGBoost": XGBClassifier(
            n_estimators=150,
            max_depth=6,
            learning_rate=0.1,
            subsample=0.8,
            colsample_bytree=0.8,
            eval_metric="logloss",
            tree_method="hist",
            random_state=RANDOM_STATE,
            n_jobs=4,
        ),

        "Logistic Regression": Pipeline([
            (
                "scaler",
                StandardScaler()
            ),
            (
                "classifier",
                LogisticRegression(
                    max_iter=1000,
                    class_weight="balanced",
                    random_state=RANDOM_STATE,
                )
            ),
        ]),
    }

    filenames = {
        "Random Forest": "random_forest.pkl",
        "XGBoost": "xgboost_model.pkl",
        "Logistic Regression": "logistic_regression.pkl",
    }

    results = []

    # Train and evaluate

    print("\n[5/6] Training and evaluating models...")

    for name, model in models.items():

        print("\n" + "-" * 60)
        print("Training:", name)
        print("-" * 60)

        start_time = time.perf_counter()

        model.fit(X_train, y_train)

        training_time = time.perf_counter() - start_time

        prediction_start = time.perf_counter()

        predictions = model.predict(X_test)

        prediction_time = (
            time.perf_counter() - prediction_start
        )

        accuracy = accuracy_score(
            y_test,
            predictions
        )

        precision = precision_score(
            y_test,
            predictions,
            pos_label=0,
            zero_division=0,
        )

        recall = recall_score(
            y_test,
            predictions,
            pos_label=0,
            zero_division=0,
        )

        f1 = f1_score(
            y_test,
            predictions,
            pos_label=0,
            zero_division=0,
        )

        matrix = confusion_matrix(
            y_test,
            predictions,
            labels=[0, 1],
        ).tolist()

        model_path = OUTPUT_DIR / filenames[name]

        joblib.dump(
            model,
            model_path,
            compress=3
        )

        result = {
            "model": name,
            "accuracy": round(float(accuracy), 6),
            "precision": round(float(precision), 6),
            "recall": round(float(recall), 6),
            "f1_score": round(float(f1), 6),
            "training_time": round(training_time, 3),
            "prediction_time": round(prediction_time, 3),
            "confusion_matrix": matrix,
            "model_size_mb": round(
                model_path.stat().st_size / (1024 * 1024),
                3
            ),
            "filename": filenames[name],
        }

        results.append(result)

        print(f"Accuracy:       {accuracy * 100:.2f}%")
        print(f"Precision:      {precision * 100:.2f}%")
        print(f"Recall:         {recall * 100:.2f}%")
        print(f"F1 Score:       {f1 * 100:.2f}%")
        print(f"Training Time:  {training_time:.2f} seconds")
        print(f"Prediction Time: {prediction_time:.4f} seconds")

        print("Model saved:", model_path.name)

    # Save comparison results

    print("\n[6/6] Saving comparison results...")

    best_model = max(
        results,
        key=lambda item: item["f1_score"]
    )

    comparison = {
        "dataset": "PhiUSIIL Phishing URL Dataset",
        "total_samples": len(X),
        "training_samples": len(X_train),
        "testing_samples": len(X_test),
        "total_features": X.shape[1],
        "positive_class": 0,
        "class_labels": {
            "0": "Phishing",
            "1": "Legitimate",
        },
        "split_method": "Hostname-grouped train/test split",
        "best_model_by_test_f1": best_model["model"],
        "models": results,
    }

    with open(
        OUTPUT_DIR / "model_comparison.json",
        "w",
        encoding="utf-8",
    ) as file:

        json.dump(
            comparison,
            file,
            indent=4
        )

    with open(
        OUTPUT_DIR / "feature_names.json",
        "w",
        encoding="utf-8",
    ) as file:

        json.dump(
            X.columns.tolist(),
            file,
            indent=4
        )

    print("\n" + "=" * 60)
    print("MODEL COMPARISON COMPLETED")
    print("=" * 60)

    print(
        pd.DataFrame(results)[[
            "model",
            "accuracy",
            "precision",
            "recall",
            "f1_score",
            "training_time",
        ]].to_string(index=False)
    )

    print(
        "\nHighest test F1 model:",
        best_model["model"]
    )

    print("\nResults saved in:", OUTPUT_DIR)


if __name__ == "__main__":
    main()