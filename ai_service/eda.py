"""Exploratory Data Analysis (EDA) and Feature Correlation Analysis for CKD dataset."""

import os
import numpy as np
import pandas as pd
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)
DATA_PATH = os.path.join(ROOT_DIR, "archive", "kidney_disease.csv")
REPORT_DIR = os.path.join(BASE_DIR, "reports", "eda")

NUMERIC_COLS = [
    "age", "bp", "sg", "al", "su", "bgr", "bu",
    "sc", "sod", "pot", "hemo", "pcv", "wc", "rc",
]


def load_and_clean_for_eda(data_path: str = DATA_PATH) -> pd.DataFrame:
    """Load raw CSV, fix known typos, and cast numeric columns without imputing."""
    df = pd.read_csv(data_path)
    if "id" in df.columns:
        df = df.drop("id", axis=1)

    df["classification"] = df["classification"].astype(str).str.strip().replace({"ckd\t": "ckd"})
    for col in df.select_dtypes(include=["object", "string"]).columns:
        df[col] = df[col].apply(lambda x: x.strip() if isinstance(x, str) else x)
    df.replace({"\t?": np.nan, "?": np.nan, "\tno": "no", "\tyes": "yes"}, inplace=True)

    for col in NUMERIC_COLS:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    return df


def plot_missing_values(df: pd.DataFrame, out_dir: str) -> pd.DataFrame:
    """Compute and plot missing value counts and percentages per feature."""
    missing_count = df.isnull().sum()
    missing_pct = (missing_count / len(df)) * 100
    missing_df = pd.DataFrame({
        "missing_count": missing_count,
        "missing_pct": missing_pct.round(2),
    }).sort_values("missing_pct", ascending=False)

    non_zero = missing_df[missing_df["missing_count"] > 0]
    fig, ax = plt.subplots(figsize=(10, 6))
    sns.barplot(
        x=non_zero["missing_pct"],
        y=non_zero.index,
        color="#1f2937",
        ax=ax,
    )
    ax.set_title("Tỷ lệ Dữ liệu Thiếu (Missing Values) Theo Đặc Trưng", fontsize=13, fontweight="bold")
    ax.set_xlabel("Tỷ lệ thiếu (%)")
    ax.set_ylabel("Đặc trưng")
    for i, (_, row) in enumerate(non_zero.iterrows()):
        ax.text(row["missing_pct"] + 0.5, i, f"{int(row['missing_count'])} ({row['missing_pct']:.1f}%)", va="center", fontsize=8)
    plt.tight_layout()
    plt.savefig(os.path.join(out_dir, "missing_values.png"), dpi=150)
    plt.close(fig)
    return missing_df


def plot_target_and_age(df: pd.DataFrame, out_dir: str) -> None:
    """Plot class balance and age distribution split by CKD diagnosis."""
    fig, axes = plt.subplots(1, 2, figsize=(12, 5))

    counts = df["classification"].value_counts()
    sns.barplot(x=counts.index, y=counts.values, hue=counts.index, palette={"ckd": "#dc2626", "notckd": "#16a34a"}, legend=False, ax=axes[0])
    axes[0].set_title("Phân bố Nhãn Bệnh (CKD vs Not CKD)", fontsize=12, fontweight="bold")
    axes[0].set_xlabel("Phân loại")
    axes[0].set_ylabel("Số bệnh nhân")
    for i, val in enumerate(counts.values):
        axes[0].text(i, val + 3, f"{val} ({val / len(df) * 100:.1f}%)", ha="center", fontweight="bold")

    sns.histplot(data=df, x="age", hue="classification", kde=True, bins=20, palette={"ckd": "#dc2626", "notckd": "#16a34a"}, ax=axes[1])
    axes[1].set_title("Phân bố Độ tuổi Theo Nhóm Bệnh", fontsize=12, fontweight="bold")
    axes[1].set_xlabel("Tuổi")
    axes[1].set_ylabel("Tần suất")

    plt.tight_layout()
    plt.savefig(os.path.join(out_dir, "target_and_age_distribution.png"), dpi=150)
    plt.close(fig)


def plot_clinical_boxplots(df: pd.DataFrame, out_dir: str) -> None:
    """Plot boxplots comparing key clinical indicators between CKD and Not CKD."""
    key_cols = ["sc", "hemo", "bu", "bgr", "bp", "al"]
    titles = {
        "sc": "Serum Creatinine (sc)",
        "hemo": "Hemoglobin (hemo)",
        "bu": "Blood Urea (bu)",
        "bgr": "Blood Glucose Random (bgr)",
        "bp": "Blood Pressure (bp)",
        "al": "Albumin in Urine (al)",
    }
    fig, axes = plt.subplots(2, 3, figsize=(14, 9))
    for ax, col in zip(axes.flat, key_cols):
        sns.boxplot(
            data=df,
            x="classification",
            y=col,
            hue="classification",
            palette={"ckd": "#fca5a5", "notckd": "#86efac"},
            legend=False,
            ax=ax,
        )
        ax.set_title(titles[col], fontsize=11, fontweight="bold")
        ax.set_xlabel("")
    plt.suptitle("So sánh Các Chỉ số Lâm sàng Giữa Nhóm CKD và Khỏe mạnh", fontsize=14, fontweight="bold")
    plt.tight_layout()
    plt.savefig(os.path.join(out_dir, "clinical_boxplots.png"), dpi=150)
    plt.close(fig)


def analyze_correlations(df: pd.DataFrame, out_dir: str) -> tuple[pd.DataFrame, pd.Series, list[tuple[str, str, float]]]:
    """Compute Pearson correlation matrix on numeric + temporarily encoded features."""
    df_corr = df.copy()
    df_corr["classification"] = df_corr["classification"].map({"ckd": 1, "notckd": 0})

    # Encode binary categoricals temporarily on non-null values for target correlation view
    cat_mappings = {
        "rbc": {"normal": 0, "abnormal": 1},
        "pc": {"normal": 0, "abnormal": 1},
        "pcc": {"notpresent": 0, "present": 1},
        "ba": {"notpresent": 0, "present": 1},
        "htn": {"no": 0, "yes": 1},
        "dm": {"no": 0, "yes": 1},
        "cad": {"no": 0, "yes": 1},
        "appet": {"good": 0, "poor": 1},
        "pe": {"no": 0, "yes": 1},
        "ane": {"no": 0, "yes": 1},
    }
    for col, mapping in cat_mappings.items():
        if col in df_corr.columns:
            df_corr[col] = df_corr[col].map(mapping)

    num_corr = df_corr[NUMERIC_COLS + ["classification"]].corr(method="pearson")

    # Heatmap of numeric features + target
    fig, ax = plt.subplots(figsize=(13, 10))
    sns.heatmap(
        num_corr,
        annot=True,
        fmt=".2f",
        cmap="RdBu_r",
        center=0,
        square=True,
        linewidths=0.5,
        cbar_kws={"shrink": 0.8},
        ax=ax,
    )
    ax.set_title("Ma trận Tương quan Pearson (Các đặc trưng số & Biến mục tiêu)", fontsize=13, fontweight="bold")
    plt.tight_layout()
    plt.savefig(os.path.join(out_dir, "correlation_heatmap.png"), dpi=150)
    plt.close(fig)

    # Full correlation with target across all 24 features
    all_corr_target = df_corr.corr(method="pearson")["classification"].drop("classification").sort_values()

    fig, ax = plt.subplots(figsize=(10, 8))
    colors = ["#16a34a" if v < 0 else "#dc2626" for v in all_corr_target.values]
    all_corr_target.plot(kind="barh", color=colors, ax=ax)
    ax.axvline(0, color="black", linewidth=0.8)
    ax.set_title("Hệ số Tương quan của Từng Đặc trưng với Nguy cơ Mắc CKD", fontsize=13, fontweight="bold")
    ax.set_xlabel("Hệ số tương quan Pearson (r)")
    for i, v in enumerate(all_corr_target.values):
        offset = 0.02 if v >= 0 else -0.02
        ha = "left" if v >= 0 else "right"
        ax.text(v + offset, i, f"{v:.2f}", va="center", ha=ha, fontsize=8)
    plt.tight_layout()
    plt.savefig(os.path.join(out_dir, "target_correlation.png"), dpi=150)
    plt.close(fig)

    # Detect high collinearity pairs (|r| >= 0.65) among features
    feat_corr = df_corr.drop("classification", axis=1).corr(method="pearson")
    high_pairs = []
    cols = feat_corr.columns
    for i in range(len(cols)):
        for j in range(i + 1, len(cols)):
            val = feat_corr.iloc[i, j]
            if pd.notna(val) and abs(val) >= 0.65:
                high_pairs.append((cols[i], cols[j], float(val)))
    high_pairs.sort(key=lambda x: abs(x[2]), reverse=True)

    return num_corr, all_corr_target, high_pairs


def run_eda() -> None:
    """Execute full EDA pipeline and write markdown summary + PNG charts."""
    os.makedirs(REPORT_DIR, exist_ok=True)
    df = load_and_clean_for_eda()

    print(f"Dataset shape: {df.shape}")
    print("\nClass distribution:")
    print(df["classification"].value_counts())

    missing_df = plot_missing_values(df, REPORT_DIR)
    plot_target_and_age(df, REPORT_DIR)
    plot_clinical_boxplots(df, REPORT_DIR)
    _, target_corr, high_pairs = analyze_correlations(df, REPORT_DIR)

    desc = df[NUMERIC_COLS].describe().round(2).T
    group_means = df.groupby("classification")[["age", "bp", "sc", "hemo", "bu", "bgr", "al"]].mean().round(2)

    print("\nDescriptive statistics (numeric features):")
    print(desc[["count", "mean", "std", "min", "50%", "max"]])
    print("\nTop correlations with classification:")
    print(target_corr.reindex(target_corr.abs().sort_values(ascending=False).index).head(10).round(3))

    # Write markdown summary report
    summary_path = os.path.join(os.path.dirname(REPORT_DIR), "eda_summary.md")
    lines = [
        "# Báo Cáo Phân Tích Khám Phá Dữ Liệu (EDA) & Tương Quan Đặc Trưng",
        "",
        f"- **Nguồn dữ liệu:** `archive/kidney_disease.csv`",
        f"- **Kích thước:** {df.shape[0]} bệnh nhân × {df.shape[1]} cột (24 đặc trưng + 1 nhãn `classification`)",
        f"- **Phân bố nhãn:** `ckd` = {(df['classification'] == 'ckd').sum()} ({(df['classification'] == 'ckd').mean()*100:.1f}%), `notckd` = {(df['classification'] == 'notckd').sum()} ({(df['classification'] == 'notckd').mean()*100:.1f}%)",
        "",
        "## 1. Thống kê Dữ liệu Thiếu (Missing Values)",
        "",
        "| Đặc trưng | Số lượng thiếu | Tỷ lệ thiếu (%) |",
        "| :--- | :---: | :---: |",
    ]
    for feat, row in missing_df[missing_df["missing_count"] > 0].iterrows():
        lines.append(f"| `{feat}` | {int(row['missing_count'])} | {row['missing_pct']:.2f}% |")

    lines.extend([
        "",
        "## 2. Thống kê Mô tả Các Biến Số",
        "",
        "| Đặc trưng | Hợp lệ | Trung bình | Độ lệch chuẩn | Min | Trung vị (50%) | Max |",
        "| :--- | :---: | :---: | :---: | :---: | :---: | :---: |",
    ])
    for feat, row in desc.iterrows():
        lines.append(f"| `{feat}` | {int(row['count'])} | {row['mean']} | {row['std']} | {row['min']} | {row['50%']} | {row['max']} |")

    lines.extend([
        "",
        "## 3. So sánh Trung bình Chỉ số Chính Theo Nhóm Bệnh",
        "",
        "| Nhóm | Tuổi (`age`) | Huyết áp (`bp`) | Creatinine (`sc`) | Hemoglobin (`hemo`) | Urê máu (`bu`) | Đường huyết (`bgr`) | Albumin (`al`) |",
        "| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |",
    ])
    for cls, row in group_means.iterrows():
        lines.append(f"| `{cls}` | {row['age']} | {row['bp']} | {row['sc']} | {row['hemo']} | {row['bu']} | {row['bgr']} | {row['al']} |")

    lines.extend([
        "",
        "## 4. Đánh giá Tương quan Giữa Các Đặc trưng & Biến Mục tiêu",
        "",
        "### Top 10 đặc trưng có tương quan Pearson mạnh nhất với `classification` (`ckd` = 1):",
        "",
        "| Đặc trưng | Hệ số tương quan (r) | Chiều hướng ảnh hưởng |",
        "| :--- | :---: | :--- |",
    ])
    top_corr = target_corr.reindex(target_corr.abs().sort_values(ascending=False).index).head(10)
    for feat, val in top_corr.items():
        direction = "Tăng nguy cơ CKD (thuận)" if val > 0 else "Giảm nguy cơ CKD (nghịch)"
        lines.append(f"| `{feat}` | {val:.4f} | {direction} |")

    lines.extend([
        "",
        "### Các cặp đặc trưng có tương quan mạnh / đa cộng tuyến (`|r| >= 0.65`):",
        "",
        "| Cặp đặc trưng | Hệ số tương quan (r) |",
        "| :--- | :---: |",
    ])
    for f1, f2, val in high_pairs:
        lines.append(f"| `{f1}` ↔ `{f2}` | {val:.4f} |")

    lines.extend([
        "",
        "## 5. Danh sách Biểu đồ Trực quan Đã Xuất",
        "- `ai_service/reports/eda/missing_values.png`",
        "- `ai_service/reports/eda/target_and_age_distribution.png`",
        "- `ai_service/reports/eda/clinical_boxplots.png`",
        "- `ai_service/reports/eda/correlation_heatmap.png`",
        "- `ai_service/reports/eda/target_correlation.png`",
    ])

    with open(summary_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    print(f"\nEDA completed! Charts saved in: {REPORT_DIR}")
    print(f"Summary saved at: {summary_path}")


if __name__ == "__main__":
    run_eda()
