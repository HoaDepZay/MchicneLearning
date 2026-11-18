# Báo Cáo Quy Trình Huấn Luyện & Đánh Giá Kiểm Thử (Training & Testing Evaluation Report)
**Dự án:** Hệ Thống Chẩn Đoán Bệnh Thận Mạn Tính (CKD Clinical AI Prediction System)  
**Phân hệ:** Trí tuệ Nhân tạo & Xử lý Dữ liệu (`ai_service`)  
**Ngày lập báo cáo:** 13/11/2026  
**Trạng thái kiểm thử:** 100% Passed (Toàn bộ ca kiểm thử đơn vị và tích hợp đều vượt qua)

---

## 1. Tổng Quan Bộ Dữ Liệu Thực Nghiệm (Dataset Overview)

Hệ thống sử dụng bộ dữ liệu chuẩn y tế **Chronic Kidney Disease (CKD)** từ UCI Machine Learning Repository, lưu tại `archive/kidney_disease.csv`:
- **Số lượng hồ sơ:** **400 bệnh nhân**
- **Số lượng trường:** **25 cột** (Bao gồm 24 đặc trưng đầu vào và 1 cột nhãn phân loại `classification`).
- **Phân loại thuộc tính:**
  - **14 đặc trưng dạng số (Continuous / Discrete Numerical):** `age` (Tuổi), `bp` (Huyết áp), `sg` (Tỷ trọng nước tiểu), `al` (Albumin niệu), `su` (Đường niệu), `bgr` (Đường huyết), `bu` (Urê máu), `sc` (Creatinine huyết thanh), `sod` (Natri), `pot` (Kali), `hemo` (Hemoglobin), `pcv` (Thể tích hồng cầu), `wc` (Bạch cầu), `rc` (Hồng cầu).
  - **10 đặc trưng phân loại (Categorical / Binary):** `rbc` (Hồng cầu niệu), `pc` (Tế bào mủ), `pcc` (Cụm tế bào mủ), `ba` (Vi khuẩn), `htn` (Tăng huyết áp), `dm` (Tiểu đường), `cad` (Bệnh mạch vành), `appet` (Cảm giác thèm ăn), `pe` (Phù nề), `ane` (Thiếu máu).
- **Phân bố nhãn mục tiêu:**
  - Nhãn `ckd` (Mắc bệnh): **250 mẫu (62.5%)**
  - Nhãn `notckd` (Không mắc bệnh): **150 mẫu (37.5%)**

---

## 2. Kiến Trúc Pipeline Huấn Luyện Sạch Rò Rỉ Dữ Liệu (Leak-Free Pipeline)

Một trong những cải tiến kỹ thuật quan trọng nhất của dự án là thiết kế quy trình **phân tách tập Train / Test trước khi thực hiện bất kỳ bước tiền xử lý nào** để triệt tiêu hiện tượng rò rỉ dữ liệu (Data Leakage):

```mermaid
flowchart TD
    RawCSV["Dữ liệu thô (400 mẫu x 25 cột)"] --> CleanTypo["Làm sạch chuỗi ký tự lỗi (\tno, \tyes, ckd\t, ?)"]
    CleanTypo --> Split{"Phân chia Train / Test (Tỷ lệ 80 / 20, Stratified)"}
    
    Split -->|80% dữ liệu (320 mẫu)| TrainSet["Tập Huấn Luyện (X_train, y_train)"]
    Split -->|20% dữ liệu (80 mẫu)| TestSet["Tập Kiểm Thử Độc Lập (X_test, y_test)"]
    
    subgraph FitTransformPhase ["Giai đoạn Học tham số Tiền xử lý (Chỉ học trên X_train)"]
        TrainSet --> FitKNN["KNNImputer.fit() (K=5 trên 14 cột số)"]
        TrainSet --> FitMode["SimpleImputer.fit() (Mode trên 10 cột phân loại)"]
        TrainSet --> FitEnc["LabelEncoder.fit() (Mã hóa nhãn chuỗi)"]
        TrainSet --> FitScale["StandardScaler.fit() (Chuẩn hóa Z-score)"]
    end
    
    FitTransformPhase --> X_train_ready["X_train chuẩn hóa (320 x 24)"]
    
    subgraph TransformOnlyPhase ["Giai đoạn Áp dụng Tiền xử lý (Chỉ transform X_test)"]
        TestSet -.-> TransKNN["KNNImputer.transform()"]
        TestSet -.-> TransMode["SimpleImputer.transform()"]
        TestSet -.-> TransEnc["LabelEncoder.transform()"]
        TestSet -.-> TransScale["StandardScaler.transform()"]
    end
    
    TransformOnlyPhase --> X_test_ready["X_test chuẩn hóa (80 x 24)"]
    
    X_train_ready --> TrainRF["Huấn luyện Random Forest (n=100)"]
    X_train_ready --> TrainKNN["Huấn luyện KNN Baseline (K=5)"]
    
    TrainRF --> Eval["Đánh giá độc lập trên X_test_ready"]
    TrainKNN --> Eval
    
    Eval --> PickWinner["Chọn Mô hình Chiến Thắng: Random Forest"]
    PickWinner --> SaveArtifacts["Xuất file .pkl & training_metrics.json"]
```

### Chi tiết các bước tiền xử lý trong [train.py](file:///D:/MchicneLearning/ai_service/train.py):
1. **Làm sạch định dạng (Data Sanitation):** Xử lý các khoảng trắng thừa, xóa cột `id`, sửa các lỗi gõ phím lịch sử như `ckd\t` $\to$ `ckd`, `\tno` $\to$ `no`, `\tyes` $\to$ `yes`, chuyển đổi các ký tự `?` hoặc `\t?` thành `NaN`.
2. **Phân tầng dữ liệu (Stratified Split):** Dùng `train_test_split(..., test_size=0.2, random_state=42, stratify=y)`. Phân chia chính xác thành **320 mẫu Train** (200 `ckd`, 100 `notckd`) và **80 mẫu Test** (50 `ckd`, 30 `notckd`), bảo toàn tỷ lệ nhãn 62.5% / 37.5%.
3. **Nội suy dữ liệu khuyết số học (Numeric Imputation):** Sử dụng `KNNImputer(n_neighbors=5)`. Mỗi giá trị khuyết sẽ được tính toán bằng trung bình có trọng số của 5 bệnh nhân tương đồng nhất.
4. **Điền khuyết dữ liệu phân loại (Categorical Imputation):** Sử dụng `SimpleImputer(strategy='most_frequent')` để điền giá trị xuất hiện nhiều nhất của biến đó trên tập train.
5. **Mã hóa nhãn phân loại (Label Encoding):** Chuyển đổi các giá trị văn bản (như `normal`/`abnormal`, `yes`/`no`) thành các số nguyên `0` và `1` bằng `LabelEncoder`. Tích hợp cơ chế fallback nếu gặp nhãn lạ ở tương lai.
6. **Chuẩn hóa tỷ lệ đặc trưng (Feature Scaling):** Áp dụng `StandardScaler` đưa 14 biến số về phân phối chuẩn có $\mu = 0$ và $\sigma = 1$, giúp triệt tiêu sự chênh lệch đơn vị đo lường (ví dụ: bạch cầu `wc` $\sim 8000$ so với Albumin `al` $\sim 0 - 5$).
7. **Đồng bộ thứ tự cột đặc trưng (Feature Ordering):** Cố định danh sách 24 cột theo đúng thứ tự xuất hiện ban đầu và xuất file `feature_columns.pkl` để phục vụ cho API dự đoán thời gian thực.

---

## 3. Huấn Luyện Các Mô Hình & So Sánh Đa Mô Hình (Multi-baseline Training)

Để tuân thủ chuẩn mực nghiên cứu khoa học trong Machine Learning, dự án đã triển khai 2 thuật toán độc lập thi đấu trên cùng một tập dữ liệu thử nghiệm:
- **Mô hình cơ sở (Baseline):** `KNeighborsClassifier(n_neighbors=5, metric='minkowski', p=2)` (Thuật toán láng giềng gần nhất).
- **Mô hình đề xuất (Candidate):** `RandomForestClassifier(n_estimators=100, random_state=42)` (Thuật toán rừng cây ngẫu nhiên).

---

## 4. Kết Quả Đánh Giá Định Lượng Trên Tập Kiểm Thử (80 Mẫu Độc Lập)

Dữ liệu được trích xuất trực tiếp từ file kết quả nghiệm thu [training_metrics.json](file:///D:/MchicneLearning/ai_service/reports/training_metrics.json):

| Chỉ số đánh giá | Mô hình Cơ Sở: KNN Baseline | Mô hình Đề Xuất: Random Forest | Chênh lệch (Delta) | Ý nghĩa Y học |
| :--- | :---: | :---: | :---: | :--- |
| **Độ chính xác (Accuracy)** | 95.00% | **98.75%** | **+3.75%** | Tỷ lệ chẩn đoán đúng toàn bộ mẫu |
| **Độ chuẩn xác (Precision)** | 100.00% | **100.00%** | **0.00%** | Khi báo có bệnh, xác suất đúng là tuyệt đối |
| **Độ nhạy (Recall)** | 92.00% | **98.00%** | **+6.00%** | **Chỉ số sinh tử:** Khả năng phát hiện ca bệnh, không bỏ sót |
| **Điểm F1-Score** | 95.83% | **98.99%** | **+3.16%** | Trung bình điều hòa giữa Precision và Recall |

### Phân tích Ma Trận Nhầm Lẫn (Confusion Matrix Analysis)

Tập kiểm thử gồm 80 người: **30 người khỏe mạnh** (`notckd` = 0) và **50 người mắc bệnh** (`ckd` = 1).

```
Ma trận nhầm lẫn của Random Forest:
             Dự đoán Khỏe (0)    Dự đoán Bệnh (1)
Thực tế Khỏe:      30 (TN)               0 (FP)
Thực tế Bệnh:       1 (FN)              49 (TP)

Ma trận nhầm lẫn của KNN Baseline:
             Dự đoán Khỏe (0)    Dự đoán Bệnh (1)
Thực tế Khỏe:      30 (TN)               0 (FP)
Thực tế Bệnh:       4 (FN)              46 (TP)
```

> [!IMPORTANT] **Phân Tích Chuyên Sâu Về Y Khoa:**
> - Cả 2 mô hình đều đạt **False Positive (Dương tính giả) = 0** (30/30 người khỏe mạnh đều được xác nhận là bình thường, không gây hoang mang lo lắng cho bệnh nhân khỏe mạnh).
> - Sự khác biệt cốt tử nằm ở **False Negative (Âm tính giả - Bỏ lọt người bệnh)**:
>   - **KNN Baseline bỏ lọt tới 4 bệnh nhân mắc suy thận** (kết luận họ bình thường, khiến người bệnh mất đi cơ hội can thiệp điều trị sớm).
>   - **Random Forest chỉ để lọt duy nhất 1 ca bệnh** trong số 50 ca nguy cơ cao, đưa độ nhạy Recall lên tới **98.00%**.
> - Vì lý do sinh mạng bệnh nhân được ưu tiên hàng đầu, **Random Forest đã chiến thắng thuyết phục** và được chọn làm mô hình chính thức phục vụ hệ thống chẩn đoán.

---

## 5. Minh Chứng Kiểm Thử Tự Động (Automated Test Verification)

Toàn bộ hệ sinh thái đã được trang bị 2 bộ kiểm thử tự động độc lập, xác nhận tính toàn vẹn từ lõi AI đến tầng giao dịch dữ liệu.

### A. Kiểm thử Tầng Dịch Vụ AI (`pytest` trên `ai_service`)
- **Tệp kiểm thử:** [test_ai_service.py](file:///D:/MchicneLearning/ai_service/tests/test_ai_service.py)
- **Lệnh thực thi:** `cd D:\MchicneLearning\ai_service ; .\venv\Scripts\python -m pytest -v`
- **Kết quả:** **6 / 6 Passed (100%)** — Thời gian chạy: **3.41 giây**

| STT | Tên ca kiểm thử | Phạm vi kiểm tra | Trạng thái |
| :---: | :--- | :--- | :---: |
| 1 | `test_health_endpoint` | Endpoint `/health` trả về HTTP 200, báo trạng thái `ok` và đủ 24 đặc trưng nạp trong RAM. | **PASSED** |
| 2 | `test_artifact_integrity_and_feature_order` | Khớp 100% danh sách và thứ tự 24 cột giữa `feature_columns.pkl` và `model.feature_names_in_`. | **PASSED** |
| 3 | `test_training_metrics_and_eda_outputs_exist` | Đảm bảo các tệp `training_metrics.json` (320 train / 80 test) và `eda_summary.md` tồn tại hợp lệ. | **PASSED** |
| 4 | `test_predict_ckd_case` | Gửi payload ca suy thận nặng, xác nhận API trả về `CKD`, độ tin cậy hợp lệ và đủ 24 giá trị SHAP `float`. | **PASSED** |
| 5 | `test_predict_healthy_case` | Gửi payload ca người khỏe, xác nhận API trả về `Not CKD`, độ tin cậy và 24 trọng số SHAP. | **PASSED** |
| 6 | `test_predict_partial_missing_inputs` | Gửi ca khuyết nhiều trường (chỉ gửi 5/24 chỉ số), kiểm tra KNNImputer tự động xử lý mượt mà, không sập server. | **PASSED** |

### B. Kiểm thử Tích Hợp Toàn Luồng Hệ Thống (`node:test` trên `backend`)
- **Tệp kiểm thử:** [integration.test.js](file:///D:/MchicneLearning/backend/tests/integration.test.js)
- **Lệnh thực thi:** `cd D:\MchicneLearning\backend ; npm test`
- **Điều kiện:** Kết nối đồng thời FastAPI (:8000), Express (:3000) và SQLite CSDL thật.
- **Kết quả:** **3 / 3 Passed (100%)** — Thời gian chạy: **284.34 ms**

| STT | Tên ca kiểm thử | Luồng thực thi chi tiết | Trạng thái |
| :---: | :--- | :--- | :---: |
| 1 | `AI FastAPI /health returns ok with 24 features` | Backend ping trực tiếp tới AI service để đảm bảo thông suốt đường truyền. | **PASSED** |
| 2 | `E2E Backend <-> SQLite <-> AI FastAPI flow` | Luồng nghiệp vụ trọn vẹn: Tạo bệnh nhân $\to$ Lấy chi tiết $\to$ Gửi chẩn đoán AI $\to$ **Xác nhận nhận đủ 24 trọng số SHAP từ FastAPI thật** (không rơi vào fallback 3 khóa) $\to$ Lưu vào bảng `DiagnosisHistory` $\to$ Xóa bệnh nhân dọn dẹp dữ liệu. | **PASSED** |
| 3 | `Validation rejects patient creation without name` | Gửi dữ liệu tạo hồ sơ thiếu họ tên, xác nhận hệ thống chặn lỗi an toàn ở mức HTTP 400. | **PASSED** |

---

## 6. Kết Luận Báo Cáo

Quy trình huấn luyện và kiểm thử của dự án đã được thiết kế chuẩn chỉnh, khoa học:
1. **Triệt tiêu Data Leakage** nhờ chia train/test nghiêm ngặt trước khi fit bất kỳ bộ tiền xử lý nào.
2. **Có đối sánh đa mô hình (Multi-baseline)** minh bạch giữa Random Forest và KNN, chứng minh tính ưu việt của mô hình tuyển chọn.
3. **Độ tin cậy được chứng thực bằng mã kiểm thử tự động**, sẵn sàng 100% cho việc bảo vệ đồ án và vận hành thử nghiệm lâm sàng.
