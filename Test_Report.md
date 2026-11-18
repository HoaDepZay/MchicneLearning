# Báo Cáo Kiểm Thử Hệ Thống (Test & Verification Report)

Tài liệu này tổng hợp bằng chứng kiểm thử tự động cho toàn bộ các thành phần của hệ thống **AI CKD Prediction System** sau khi khắc phục 5 điểm đánh giá kỹ thuật (EDA, Tương quan đặc trưng, Chống rò rỉ dữ liệu, Đồng bộ thứ tự đặc trưng, và Kiểm thử tích hợp).

---

## 1. Kiểm thử AI Service & Pipeline (`pytest`)

- **Tệp kiểm thử:** `ai_service/tests/test_ai_service.py`
- **Lệnh thực thi:**
  ```powershell
  cd D:\MchicneLearning\ai_service
  .\venv\Scripts\python -m pytest -v
  ```
- **Kết quả quan sát được:** **6/6 tests PASSED** (`0 failed`, `0 skipped`, `3.41s`).

| STT | Test Case | Mục tiêu kiểm chứng | Kết quả |
| :---: | :--- | :--- | :---: |
| 1 | `test_health_endpoint` | Endpoint `GET /health` trả về HTTP 200, `status: "ok"`, `feature_count: 24`. | PASSED |
| 2 | `test_artifact_integrity_and_feature_order` | Thứ tự 24 cột trong `feature_columns.pkl` khớp chính xác 100% với `model.feature_names_in_`. | PASSED |
| 3 | `test_training_metrics_and_eda_outputs_exist` | Kiểm tra `training_metrics.json` (320 train / 80 test) và `eda_summary.md` tồn tại hợp lệ. | PASSED |
| 4 | `test_predict_ckd_case` | `POST /api/predict` dự đoán đúng ca nguy cơ cao (`CKD`) với 24 giá trị SHAP dạng `float`. | PASSED |
| 5 | `test_predict_healthy_case` | `POST /api/predict` dự đoán đúng ca khỏe mạnh (`Not CKD`) với 24 giá trị SHAP. | PASSED |
| 6 | `test_predict_partial_missing_inputs` | `POST /api/predict` xử lý an toàn đầu vào thiếu giá trị (`None`), imputer và encoder không lỗi và trả đủ 24 SHAP keys. | PASSED |

---

## 2. Kiểm thử Tích hợp E2E Backend ↔ SQLite ↔ AI FastAPI (`node --test`)

- **Tệp kiểm thử:** `backend/tests/integration.test.js`
- **Lệnh thực thi:**
  ```powershell
  cd D:\MchicneLearning\backend
  npm test
  ```
- **Điều kiện chạy:** FastAPI AI Service lắng nghe tại `http://localhost:8000` và Express Backend lắng nghe tại `http://localhost:3000`.
- **Kết quả quan sát được:** **3/3 tests PASSED** (`0 failed`, `0 skipped`, `423.54ms`).

| STT | Test Case | Luồng kiểm chứng | Kết quả |
| :---: | :--- | :--- | :---: |
| 1 | `AI FastAPI /health returns ok with 24 features` | Kiểm tra kết nối trực tiếp tới FastAPI `/health`. | PASSED |
| 2 | `E2E Backend <-> SQLite <-> AI FastAPI diagnostic flow` | `POST /api/patients` -> `GET /api/patients/:id` -> `POST /api/patients/:id/diagnose` (xác nhận nhận đủ **24 khóa SHAP** từ FastAPI thật, không rơi vào nhánh fallback 3 khóa) -> `GET /api/patients/:id/histories` (lưu thành công vào SQLite) -> `DELETE /api/patients/:id` (dọn dẹp). | PASSED |
| 3 | `Validation rejects patient creation without name` | Kiểm tra Express từ chối (HTTP 400) khi tạo bệnh nhân thiếu họ tên. | PASSED |

---

## 3. Tóm tắt Chỉ số Huấn luyện Sạch Rò rỉ Dữ liệu (Leak-free Evaluation)

- **Nguồn kết quả:** `ai_service/reports/training_metrics.json`
- **Chiến lược chia dữ liệu:** `train_test_split(..., test_size=0.2, random_state=42, stratify=y)` thực hiện **trước** khi `fit()` `KNNImputer`, `SimpleImputer`, `LabelEncoder`, và `StandardScaler` trên `X_train` (320 mẫu train / 80 mẫu test).

| Mô hình | Accuracy | Precision | Recall | F1-Score | Confusion Matrix (`[[TN, FP], [FN, TP]]`) |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Random Forest** (Selected) | **98.75%** | **100.00%** | **98.00%** | **98.99%** | `[[30, 0], [1, 49]]` |
| **K-Nearest Neighbors (KNN)** | 95.00% | 100.00% | 92.00% | 95.83% | `[[30, 0], [4, 46]]` |
