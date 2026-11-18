# Báo Cáo Nội Dung Thực Hiện Của Từng Thành Viên
**Đề tài:** Xây Dựng Hệ Thống Hỗ Trợ Chẩn Đoán Bệnh Thận Mạn Tính (CKD) Ứng Dụng Học Máy & Explainable AI (SHAP)  
**Ngày lập báo cáo:** 18/11/2026

---

## Bảng Tổng Hợp Phân Công Nhiệm Vụ Nhóm

| STT | Mã SV | Họ và tên | Vai trò | Nội dung thực hiện chính | Tỷ lệ hoàn thành |
| :---: | :---: | :--- | :--- | :--- | :---: |
| 1 | `2001240058` | **Huỳnh Công Danh** | Thành viên | - Khảo sát dữ liệu (EDA) và biểu đồ.<br>- Phối hợp xây dựng quy trình tiền xử lý.<br>- Soạn phần mô tả dữ liệu và hỗ trợ kiểm thử tích hợp. | **33,3%** |
| 2 | `2001240056` | **Nguyễn Hoàng Minh Đan** | Thành viên | - Phối hợp hoàn thiện tiền xử lý.<br>- Soạn phần phương pháp và kết quả thực nghiệm.<br>- Tổng hợp, rà soát báo cáo và chuẩn bị trình bày.<br>- Tích hợp mô hình và kiểm thử dịch vụ. | **33,3%** |
| 3 | `2001240139` | **Đặng Quang Hóa** | **Nhóm trưởng** | - Điều phối tiến độ và thống nhất công việc nhóm.<br>- Xử lý tiền dữ liệu, làm sạch dữ liệu.<br>- Phụ trách API.<br>- Phụ trách huấn luyện Random Forest và KNN, đánh giá chỉ số và phân tích SHAP. | **33,4%** |
| | | | | **Tổng cộng** | **100,0%** |

---

## PHẦN I. NỘI DUNG THỰC HIỆN CỦA THÀNH VIÊN 1: HUỲNH CÔNG DANH (`2001240058` — 33,3%)

### 1. Khảo sát dữ liệu (EDA) và trực quan hóa biểu đồ
Thành viên chịu trách nhiệm xây dựng kịch bản khảo sát dữ liệu khám phá tại `ai_service/eda.py`, sinh báo cáo tổng hợp `ai_service/reports/eda_summary.md` và 5 biểu đồ trực quan trong thư mục `ai_service/reports/eda/`.

#### a. Tổng quan kích thước và phân bố nhãn
- **Nguồn dữ liệu:** `archive/kidney_disease.csv` (UCI Machine Learning Repository — Chronic Kidney Disease).
- **Quy mô:** **400 mẫu bệnh nhân × 25 cột** (gồm 24 đặc trưng lâm sàng sau khi loại cột định danh `id`, và 1 biến mục tiêu `classification`).
- **Phân bố nhãn bệnh:**
  - `ckd` (Mắc bệnh thận mạn): **250 mẫu (62,5%)**.
  - `notckd` (Không mắc bệnh): **150 mẫu (37,5%)**.
- **Nhận xét cân bằng lớp:** Mức chênh lệch 62,5% / 37,5% là tương đối cân bằng trong bài toán y tế, tuy nhiên vẫn cần chia tập phân tầng (`stratify=y`) để giữ nguyên tỷ lệ lớp khi huấn luyện và kiểm thử.

#### b. Thống kê dữ liệu thiếu (Missing Values)
Qua bước khảo sát trước khi điền khuyết, hầu hết các cột đều tồn tại dữ liệu trống do đặc thù xét nghiệm lâm sàng không phải bệnh nhân nào cũng làm đủ cả 24 chỉ số:

| Mức độ thiếu | Các đặc trưng tiêu biểu (Số lượng thiếu / Tỷ lệ %) |
| :--- | :--- |
| **Thiếu cao (> 20%)** | `rbc`: 152 (38,00%), `rc`: 131 (32,75%), `wc`: 106 (26,50%), `pot`: 88 (22,00%), `sod`: 87 (21,75%) |
| **Thiếu trung bình (10% – 20%)** | `pcv`: 71 (17,75%), `pc`: 65 (16,25%), `hemo`: 52 (13,00%), `su`: 49 (12,25%), `sg`: 47 (11,75%), `al`: 46 (11,50%), `bgr`: 44 (11,00%) |
| **Thiếu thấp (< 5%)** | `bu`: 19 (4,75%), `sc`: 17 (4,25%), `bp`: 12 (3,00%), `age`: 9 (2,25%), `pcc`/`ba`: 4 (1,00%), `htn`/`dm`/`cad`: 2 (0,50%), `appet`/`pe`/`ane`: 1 (0,25%) |

#### c. Thống kê mô tả và so sánh giữa nhóm bệnh (`ckd`) và nhóm khỏe (`notckd`)

| Chỉ số chính | Trung bình toàn tập | Độ lệch chuẩn | Min – Max | Trung bình nhóm `ckd` | Trung bình nhóm `notckd` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Tuổi (`age`) | 51,48 | 17,17 | 2,0 – 90,0 | 54,54 | 46,52 |
| Huyết áp (`bp`) | 76,47 | 13,68 | 50,0 – 180,0 | 79,62 | 71,35 |
| Creatinine huyết thanh (`sc`) | 3,07 | 5,74 | 0,4 – 76,0 | **4,41** | **0,87** |
| Hemoglobin (`hemo`) | 12,53 | 2,91 | 3,1 – 17,8 | **10,65** | **15,19** |
| Urê máu (`bu`) | 57,43 | 50,50 | 1,5 – 391,0 | **72,39** | **32,80** |
| Đường huyết (`bgr`) | 148,04 | 79,28 | 22,0 – 490,0 | **175,42** | **107,72** |
| Albumin nước tiểu (`al`) | 1,02 | 1,35 | 0,0 – 5,0 | **1,72** | **0,00** |

#### d. Đánh giá tương quan đặc trưng & đa cộng tuyến
- **Top đặc trưng tương quan Pearson mạnh nhất với nhãn bệnh `classification` (`ckd = 1`):**
  - Tương quan nghịch (chỉ số giảm → nguy cơ CKD tăng): `hemo` (**-0,7689**), `pcv` (**-0,7414**), `sg` (**-0,7322**), `rc` (**-0,6991**).
  - Tương quan thuận (chỉ số tăng → nguy cơ CKD tăng): `al` (**+0,6271**), `htn` (**+0,5888**), `dm` (**+0,5574**), `rbc` (**+0,5551**), `pc` (**+0,4618**), `bgr` (**+0,4197**).
- **Các cặp đa cộng tuyến mạnh (`|r| >= 0,65`):** `hemo ↔ pcv` (0,8954), `hemo ↔ rc` (0,7989), `pcv ↔ rc` (0,7916), `su ↔ bgr` (0,7178), `sc ↔ sod` (-0,6902).
- **Danh sách 5 biểu đồ trực quan đã xuất:**
  1. `ai_service/reports/eda/missing_values.png` — Tỷ lệ dữ liệu thiếu từng đặc trưng.
  2. `ai_service/reports/eda/target_and_age_distribution.png` — Phân bố nhãn bệnh và phân bố độ tuổi.
  3. `ai_service/reports/eda/clinical_boxplots.png` — Biểu đồ hộp so sánh 6 chỉ số lâm sàng cốt lõi.
  4. `ai_service/reports/eda/correlation_heatmap.png` — Bản đồ nhiệt tương quan toàn bộ đặc trưng.
  5. `ai_service/reports/eda/target_correlation.png` — Xếp hạng tương quan đặc trưng với biến mục tiêu.

### 2. Soạn phần mô tả dữ liệu
Hoàn thiện bảng đặc tả chi tiết 24 biến đầu vào chia thành 4 nhóm lâm sàng trong tài liệu dự án (`Phan_Tich_AI.md` và `eda_summary.md`):
- **Nhóm nhân trắc & sinh tồn (3 biến):** `age`, `bp`, `sg`.
- **Nhóm xét nghiệm nước tiểu (6 biến):** `al`, `su`, `rbc`, `pc`, `pcc`, `ba`.
- **Nhóm xét nghiệm máu (9 biến):** `bgr`, `bu`, `sc`, `sod`, `pot`, `hemo`, `pcv`, `wc`, `rc`.
- **Nhóm tiền sử & triệu chứng lâm sàng (6 biến):** `htn`, `dm`, `cad`, `appet`, `pe`, `ane`.

### 3. Phối hợp xây dựng quy trình tiền xử lý & Hỗ trợ kiểm thử tích hợp
- **Đề xuất hướng tiền xử lý từ kết quả EDA:** Vì các nhóm chỉ số máu (`hemo`, `pcv`, `rc`) có tương quan rất cao (0,79 – 0,90) và tỷ lệ khuyết lên tới 38%, việc xóa bỏ dòng thiếu sẽ làm mất quá nhiều mẫu, còn điền trung bình đơn giản sẽ làm sai lệch quan hệ giữa các biến. Từ đó phối hợp đề xuất dùng **`KNNImputer(n_neighbors=5)`** cho 14 biến số và **`SimpleImputer(strategy="most_frequent")`** cho 10 biến phân loại.
- **Hỗ trợ kiểm thử tích hợp:** Phối hợp chuẩn bị các bộ dữ liệu kiểm thử đại diện (ca bệnh CKD nặng, ca khỏe mạnh bình thường, và ca thiếu nhiều chỉ số xét nghiệm chỉ gửi 5/24 trường) để kiểm chứng khả năng điền khuyết và độ ổn định khi gọi API thực tế.

---

## PHẦN II. NỘI DUNG THỰC HIỆN CỦA THÀNH VIÊN 2: NGUYỄN HOÀNG MINH ĐAN (`2001240056` — 33,3%)

### 1. Phối hợp hoàn thiện quy trình tiền xử lý chống rò rỉ dữ liệu
Phối hợp cùng nhóm trưởng rà soát và chuẩn hóa thứ tự thực thi của pipeline tiền xử lý trong `ai_service/train.py` nhằm khắc phục triệt để lỗi rò rỉ dữ liệu (Data Leakage):
- **Tách dữ liệu trước tiền xử lý:** Thực hiện `train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)` chia thành **320 mẫu Train / 80 mẫu Test** trước khi học bất kỳ tham số nào.
- **Tách bạch `fit` và `transform`:** Toàn bộ `KNNImputer`, `SimpleImputer`, `LabelEncoder` và `StandardScaler` chỉ được `.fit()` trên `X_train`, sau đó dùng `.transform()` áp lên `X_test` và dữ liệu mới.
- **Khóa thứ tự 24 cột đặc trưng:** Lưu danh sách thứ tự cột chính xác khi huấn luyện vào tệp `ai_service/model/feature_columns.pkl` để đảm bảo dữ liệu ở khâu dự đoán luôn khớp 100% với `model.feature_names_in_`.

### 2. Soạn phần phương pháp và kết quả thực nghiệm
Tổng hợp đầy đủ phần phương pháp luận học máy và kết quả đánh giá đối sánh đa mô hình (Multi-baseline) từ tệp `ai_service/reports/training_metrics.json`:

#### a. Thiết lập thực nghiệm so sánh 2 trường phái mô hình
- **Mô hình cơ sở (Baseline):** `KNeighborsClassifier(n_neighbors=5)` — phân loại theo khoảng cách Euclid trong không gian 24 chiều.
- **Mô hình chính đề xuất:** `RandomForestClassifier(n_estimators=100, random_state=42)` — học tập tập hợp (Ensemble Bagging) 100 cây quyết định.

#### b. Bảng kết quả thực nghiệm trên tập kiểm thử độc lập (80 mẫu Test)

| Mô hình | Accuracy | Precision | Recall | F1-Score | Ma trận nhầm lẫn `[[TN, FP], [FN, TP]]` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **KNN (Baseline)** | 95,00% | 100,00% | 92,00% | 95,83% | `[[30, 0], [4, 46]]` |
| **Random Forest (Tuyển chọn)** | **98,75%** | **100,00%** | **98,00%** | **98,99%** | **`[[30, 0], [1, 49]]`** |

#### c. Nhận định thực nghiệm
- Cả hai mô hình đều không gây dương tính giả (`FP = 0` trên 30 ca khỏe mạnh).
- Sự vượt trội quyết định của **Random Forest** nằm ở độ nhạy **Recall = 98,00%** (chỉ bỏ sót `1/50` ca bệnh), cao hơn rõ rệt so với **KNN** (`92,00%`, bỏ sót `4/50` ca bệnh). Trong ứng dụng sàng lọc y tế, việc giảm thiểu âm tính giả (False Negative) mang ý nghĩa ưu tiên hàng đầu, chứng minh lựa chọn Random Forest là hoàn toàn hợp lý.

### 3. Tích hợp mô hình và kiểm thử dịch vụ
Trực tiếp phối hợp ghép nối và kiểm chứng toàn bộ luồng dữ liệu từ tầng mô hình AI sang Backend, cơ sở dữ liệu SQLite và giao diện Web:
- **Tích hợp 3 tầng dịch vụ:** Nối thông luồng React Frontend (`localhost:5175`, `Diagnose.jsx`) → Express Backend (`localhost:3000`, `server.js`, lưu lịch sử qua Prisma `schema.prisma`) → Python FastAPI (`localhost:8000`, nạp 6 file `.pkl` gồm `ckd_model.pkl`, `scaler.pkl`, `knn_imputer.pkl`, `cat_imputer.pkl`, `label_encoders.pkl`, `feature_columns.pkl`).
- **Xây dựng và chạy kiểm thử dịch vụ AI (`ai_service/tests/test_ai_service.py`):**
  - Thực thi `pytest -v`: **6/6 tests PASSED** (`0 failed`, `0 skipped`), kiểm chứng `/health`, khớp thứ tự 24 cột `feature_columns.pkl == model.feature_names_in_`, kiểm tra đầu ra `training_metrics.json` & `eda_summary.md`, dự đoán ca CKD, ca khỏe mạnh và ca thiếu dữ liệu đầu vào (`None`) kèm đủ 24 giá trị SHAP kiểu `float`.
- **Xây dựng và chạy kiểm thử tích hợp E2E (`backend/tests/integration.test.js`):**
  - Cập nhật `npm test` trong `backend/package.json` và chạy thực tế trên hệ thống đang hoạt động: **3/3 tests PASSED** (`0 failed`, `0 skipped`), xác nhận toàn luồng `POST /api/patients` → `GET /api/patients/:id` → `POST /api/patients/:id/diagnose` (nhận đủ **24 khóa SHAP** từ FastAPI thật, không rơi vào nhánh fallback 3 khóa) → `GET /api/patients/:id/histories` → `DELETE /api/patients/:id` và validation từ chối tạo bệnh nhân thiếu tên (HTTP 400).

### 4. Tổng hợp, rà soát báo cáo và chuẩn bị trình bày
- Rà soát tính thống nhất giữa mã nguồn, biểu đồ và toàn bộ hệ thống tài liệu báo cáo (`Bao_Cao_Tien_Do.md`, `Phan_Tich_AI.md`, `Test_Report.md`, `Bao_Cao_Training_Testing.md`, `Bao_Cao_Co_Che_ML.md`, `Bao_Cao_Leader.md`), đảm bảo không có số liệu cũ hay sai lệch so với lần chạy thực nghiệm cuối.
- Chuẩn bị bố cục slide thuyết trình, trình tự giải thích các chỉ số đánh giá, và kịch bản demo trực tiếp quy trình tiếp nhận bệnh nhân → nhập 24 chỉ số chẩn đoán AI → đọc biểu đồ SHAP → trải nghiệm module mô phỏng KNN tại `/knn-simulator`.

---

## PHẦN III. NỘI DUNG THỰC HIỆN CỦA THÀNH VIÊN 3: ĐẶNG QUANG HÓA (`2001240139` — Nhóm trưởng — 33,4%)

### 1. Điều phối tiến độ và thống nhất công việc nhóm
- Lập kế hoạch tổng thể gồm 7 giai đoạn theo `Stage.md` (Thiết kế hệ thống → EDA & Tiền xử lý → Huấn luyện mô hình → AI Service & Backend API → React Frontend → Kiểm thử tích hợp → Đóng gói Docker).
- Phân công công việc cân bằng theo thế mạnh từng thành viên (33,3% – 33,3% – 33,4%), thống nhất cấu trúc thư mục chung, chuẩn dữ liệu JSON trao đổi giữa 3 tầng dịch vụ và quy trình quản lý mã nguồn trên GitHub (`https://github.com/HoaDepZay/MchineLearning.git`).
- Chủ trì rà soát và điều phối khắc phục triệt để 5 nhận xét phản biện kỹ thuật (bổ sung EDA, đánh giá tương quan đặc trưng, loại bỏ Data Leakage, đồng bộ thứ tự cột dự đoán, và bổ sung bằng chứng kiểm thử tự động).

### 2. Xử lý tiền dữ liệu và làm sạch dữ liệu
Trực tiếp xây dựng các hàm xử lý và làm sạch dữ liệu chuẩn xác trong `ai_service/train.py` (`load_and_clean_raw` và `train_and_evaluate`):
- **Làm sạch dữ liệu thô:** Loại bỏ cột `id`, chuẩn hóa khoảng trắng thừa, xử lý các ký tự lỗi định dạng đặc thù của bộ dữ liệu CKD (`ckd\t` → `ckd`, `\tno` → `no`, `\tyes` → `yes`, `?` và `\t?` → `NaN`), ép kiểu 14 cột số bằng `pd.to_numeric(..., errors="coerce")`, ánh xạ biến mục tiêu `ckd → 1`, `notckd → 0`.
- **Triển khai pipeline tiền xử lý sạch rò rỉ:**
  1. `KNNImputer(n_neighbors=5)` điền khuyết cho 14 biến số (`fit` trên `X_train`).
  2. `SimpleImputer(strategy="most_frequent")` điền khuyết cho 10 biến phân loại (`fit` trên `X_train`).
  3. `LabelEncoder` mã hóa 10 biến phân loại kèm xử lý an toàn nhãn chưa xuất hiện (unseen labels).
  4. `StandardScaler` chuẩn hóa Z-score cho 14 biến số nhằm cân bằng thang đo giữa các chỉ số (ví dụ `wc` ~8.400 so với `al` 0–5).

### 3. Phụ trách huấn luyện Random Forest & KNN, đánh giá chỉ số và phân tích SHAP
- **Huấn luyện và so sánh mô hình (`ai_service/train.py`):**
  - Huấn luyện song song `RandomForestClassifier(n_estimators=100, random_state=42)` và `KNeighborsClassifier(n_neighbors=5)` trên `X_train` (320 mẫu × 24 đặc trưng).
  - Đánh giá định lượng đồng bộ trên `X_test` (80 mẫu) với đủ 5 thước đo: Accuracy, Precision, Recall, F1-Score và Confusion Matrix; lập trình tiêu chí chọn mô hình tốt nhất ưu tiên theo cặp `(Recall, F1)`.
  - Tự động xuất 6 artifacts (`ckd_model.pkl`, `scaler.pkl`, `knn_imputer.pkl`, `cat_imputer.pkl`, `label_encoders.pkl`, `feature_columns.pkl`) và báo cáo JSON `ai_service/reports/training_metrics.json`.
- **Phân tích khả năng giải thích mô hình với SHAP (`shap.TreeExplainer`):**
  - Xử lý tương thích định dạng đầu ra SHAP của `scikit-learn` + `shap` hiện đại (mảng 3 chiều `(n_samples, n_features, 2)` lấy lát cắt class `1` cho nhãn `CKD`).
  - Xác định Top 5 đặc trưng có đóng góp SHAP trung bình cao nhất trên tập kiểm thử:
    1. `sg` (Tỷ trọng nước tiểu): **0,0900**
    2. `hemo` (Huyết sắc tố Hemoglobin): **0,0686**
    3. `pcv` (Thể tích khối hồng cầu): **0,0663**
    4. `sc` (Creatinine huyết thanh): **0,0636**
    5. `al` (Albumin trong nước tiểu): **0,0624**
  - Kết quả SHAP hoàn toàn phù hợp với chuyên môn y khoa thận học và tương đồng chặt chẽ với bảng tương quan EDA.

### 4. Phụ trách API hệ thống
- **AI Service API (`ai_service/api.py` — FastAPI, cổng `8000`):**
  - Thiết kế schema `PatientData` nhận linh hoạt 24 chỉ số (cho phép bỏ trống `None`).
  - Triển khai `GET /health` kiểm tra trạng thái nạp mô hình và số lượng đặc trưng (24).
  - Triển khai `POST /api/predict`: ép kiểu `None → np.nan`, chạy đúng thứ tự `knn_imputer` → `cat_imputer` → `label_encoders` → `scaler`, ép lại đúng thứ tự cột `X = df[feature_columns]`, thực hiện dự đoán xác suất và trích xuất đủ 24 trọng số SHAP kiểu `float` phục vụ biểu đồ giải thích trên Frontend.
- **Backend REST API (`backend/server.js` — Express + Prisma SQLite, cổng `3000`):**
  - Xây dựng API xác thực (`/api/auth/register`, `/api/auth/login` với `bcryptjs` + JWT).
  - Xây dựng API quản lý hồ sơ bệnh nhân (`POST /api/patients`, `GET /api/patients`, `GET /api/patients/:id`, `DELETE /api/patients/:id`) và cơ chế `autoSeed()` dữ liệu mẫu.
  - Xây dựng API chẩn đoán `POST /api/patients/:id/diagnose` gửi 24 chỉ số sang `http://localhost:8000/api/predict`, lưu toàn bộ đầu vào, kết quả, độ tin cậy và trọng số SHAP vào bảng `DiagnosisHistory` (SQLite) cùng API truy xuất lịch sử `GET /api/patients/:id/histories`.

---

## PHẦN IV. BẢNG ĐỐI CHIẾU MINH CHỨNG SẢN PHẨM BÀN GIAO

| Thành viên | Sản phẩm / Tệp mã nguồn & báo cáo minh chứng | Trạng thái kiểm chứng |
| :--- | :--- | :---: |
| **Huỳnh Công Danh** (`2001240058`) | `ai_service/eda.py`, `ai_service/reports/eda_summary.md`, 5 biểu đồ trong `ai_service/reports/eda/`, phần mô tả dữ liệu trong `Phan_Tich_AI.md` | Đã chạy sinh đầy đủ 5 biểu đồ & báo cáo thống kê |
| **Nguyễn Hoàng Minh Đan** (`2001240056`) | `ai_service/tests/test_ai_service.py`, `backend/tests/integration.test.js`, `backend/package.json`, `Test_Report.md`, `Bao_Cao_Tien_Do.md`, `Bao_Cao_Training_Testing.md` | `pytest`: **6/6 PASSED**; `npm test`: **3/3 PASSED** |
| **Đặng Quang Hóa** (`2001240139`) | `ai_service/train.py`, `ai_service/api.py`, `ai_service/model/*.pkl`, `ai_service/reports/training_metrics.json`, `backend/server.js`, `Bao_Cao_Leader.md`, `Bao_Cao_Co_Che_ML.md` | Pipeline leak-free RF **98,75% Acc / 98,00% Recall**; 3 dịch vụ chạy ổn định |
