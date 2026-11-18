# Báo Cáo Quản Trị & Điều Phối Dự Án (Project Leadership Report)
**Dự án:** Hệ Thống Chẩn Đoán Bệnh Thận Mạn Tính (CKD Clinical AI Prediction System)  
**Vai trò:** Trưởng nhóm dự án (Project Leader / Coordinator)  
**Ngày lập báo cáo:** 13/11/2026  
**Trạng thái dự án:** Hoàn thành 100% — Đã nghiệm thu & Đạt chuẩn đánh giá

---

## 1. Tuyên Bố Sứ Mệnh & Trách Nhiệm Của Leader

Là người điều phối cao nhất của dự án, Leader chịu trách nhiệm định hướng kiến trúc tổng thể, phân bổ nguồn lực, kiểm soát chất lượng mã nguồn (Code Review & QA), quản trị rủi ro học máy, và làm cầu nối đảm bảo hệ sinh thái gồm **3 dịch vụ độc lập** (AI Service, Backend, Frontend) vận hành đồng bộ và ổn định.

### Mục tiêu cốt lõi do Leader thiết lập:
1. **Chuẩn hóa Kỹ thuật Học máy:** Loại bỏ triệt để rò rỉ dữ liệu (Data Leakage), xây dựng quy trình phân tích khám phá (EDA) và kiểm thử đối sánh đa mô hình (Multi-baseline).
2. **Đảm bảo Tính Tin cậy trong Y tế:** Tối ưu hóa chỉ số **Độ nhạy (Recall)** lên mức cao nhất (> 95%) để không bỏ lọt bệnh nhân có nguy cơ suy thận, đồng thời tích hợp AI có thể giải thích (SHAP XAI) để minh bạch hóa kết luận chẩn đoán.
3. **Trải nghiệm Người dùng (UX/UI) & Kiến trúc Mở:** Xây dựng giao diện y tế tối giản Đen - Trắng hiện đại, chuẩn hóa 100% tiếng Việt cho các thuật ngữ xét nghiệm, và đóng gói triển khai đa nền tảng qua Docker.

---

## 2. Kiến Trúc Hệ Thống Tổng Thể

Leader đã chỉ đạo thiết kế kiến trúc phân tầng độc lập (Micro-services oriented architecture) để dễ dàng bảo trì, mở rộng và kiểm thử:

```mermaid
flowchart TB
    subgraph ClientLayer ["1. Tầng Giao Diện (React 19 + Vite 8 + TailwindCSS)"]
        UI_Dash["Quản Lý Bệnh Nhân (Dashboard)"]
        UI_Diag["Form Khám 24 Chỉ Số & Biểu Đồ SHAP"]
        UI_KNN["Module Mô Phỏng Trực Quan KNN"]
    end

    subgraph ServiceLayer ["2. Tầng Nghiệp Vụ & Dữ Liệu (Node.js Express + Prisma)"]
        API_GW["RESTful API Gateway (:3000)"]
        Auth_Mod["Xác Thực Bác Sĩ (JWT / bcrypt)"]
        DB[(Cơ Sở Dữ Liệu SQLite - dev.db)]
    end

    subgraph AILayer ["3. Tầng Trí Tuệ Nhân Tạo (Python 3.13 + FastAPI)"]
        FastAPI_App["AI Prediction Service (:8000)"]
        Preprocess["Pipeline: KNN Imputer + Scaler + Encoder"]
        Model_RF["Random Forest Model (Winner)"]
        Model_KNN["KNN Model (Baseline)"]
        XAI_SHAP["SHAP TreeExplainer Engine"]
    end

    UI_Dash <-->|REST API / HTTP| API_GW
    UI_Diag <-->|REST API / HTTP| API_GW
    API_GW <-->|ORM Prisma Client| DB
    API_GW -->|Proxy Chẩn Đoán JSON POST| FastAPI_App
    FastAPI_App --> Preprocess
    Preprocess --> Model_RF
    Model_RF --> XAI_SHAP
    XAI_SHAP -->|Dự Đoán + 24 Trọng Số SHAP| API_GW
```

---

## 3. Phân Rã Công Việc (WBS) & Phân Công Nhiệm Vụ (RACI Matrix)

Để dự án vận hành mượt mà, Leader đã chia nhỏ quy trình thành 7 chặng (Milestones) theo bản thiết kế ban đầu (`Stage.md`) và thiết lập ma trận trách nhiệm RACI (*R: Thực hiện, A: Chịu trách nhiệm chính, C: Tham vấn, I: Nhận thông tin*):

| Hạng mục công việc (Milestone) | Nội dung chi tiết | Leader | AI / Data Engineer | Backend Dev | Frontend Dev | Trạng thái |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Giai đoạn 1: System Design** | Khởi tạo Git Repo, thiết lập CSDL Prisma/SQLite, phân tầng thư mục. | **A** | C | R | R | Hoàn thành |
| **Giai đoạn 2: EDA & Data Prep** | Phân tích missing data, vẽ heatmap tương quan, thiết lập KNN Imputer & Scaler. | **A** | R | I | I | Hoàn thành |
| **Giai đoạn 3: Model Pipeline** | Huấn luyện Random Forest, KNN baseline, trích xuất SHAP, chống rò rỉ dữ liệu. | **A** | R | I | C | Hoàn thành |
| **Giai đoạn 4: Backend & AI API** | Xây dựng FastAPI cổng 8000, Express cổng 3000, đồng bộ thứ tự 24 đặc trưng. | C | R | R | I | Hoàn thành |
| **Giai đoạn 5: UI/UX & Simulation** | Giao diện React Đen - Trắng, Việt hóa 24 trường lâm sàng, module mô phỏng KNN. | C | I | C | R | Hoàn thành |
| **Giai đoạn 6: Testing & QA** | Viết `pytest` AI và `node:test` E2E tích hợp, khắc phục 5 tiêu chí rubric. | **A** | R | R | I | Hoàn thành |
| **Giai đoạn 7: Docker & Git** | Viết `Dockerfile`, `docker-compose.yml`, kiểm soát commit và push GitHub. | **A** | C | R | R | Hoàn thành |

---

## 4. Quản Trị Rủi Ro & Khắc Phục 5 Vấn Đề Phản Biện Kỹ Thuật

Trong quá trình nghiệm thu kỹ thuật, dự án đã tiếp nhận 5 ý kiến đánh giá khắt khe. Dưới sự chỉ đạo của Leader, toàn bộ 5 vấn đề đã được khắc phục triệt để với giải pháp kỹ thuật cụ thể:

| # | Vấn đề phản biện | Phân tích rủi ro của Leader | Giải pháp kỹ thuật Leader chỉ đạo triển khai | Tệp mã nguồn khắc phục |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Thiếu EDA trong mã nguồn** | Dữ liệu y tế có tỷ lệ khuyết lớn, nếu không có EDA sẽ không chứng minh được tính đúng đắn khi chọn bộ điền khuyết. | Viết module [eda.py](file:///D:/MchicneLearning/ai_service/eda.py) độc lập, tự động xuất báo cáo markdown thống kê 24 trường và 5 biểu đồ PNG phân tích trực quan. | [eda.py](file:///D:/MchicneLearning/ai_service/eda.py)<br>[eda_summary.md](file:///D:/MchicneLearning/ai_service/reports/eda_summary.md) |
| **2** | **Thiếu đánh giá tương quan** | Bỏ sót tương quan đặc trưng vi phạm tiêu chí rubric học máy; không phát hiện được đa cộng tuyến giữa các chỉ số máu. | Tích hợp ma trận tương quan Pearson trong [eda.py](file:///D:/MchicneLearning/ai_service/eda.py), xuất biểu đồ nhiệt và bảng xếp hạng tương quan với biến đích `classification`. | `reports/eda/correlation_heatmap.png`<br>`reports/eda/target_correlation.png` |
| **3** | **Rò rỉ dữ liệu (Data Leakage)** | `train.py` cũ fit Imputer và Scaler trên cả 400 mẫu trước khi chia split, làm chỉ số test bị thổi phồng, thiếu trung thực. | Tái cấu trúc [train.py](file:///D:/MchicneLearning/ai_service/train.py): Tách `train_test_split` (320/80) trước; chỉ fit Imputer/Scaler trên `X_train`, sau đó transform trên `X_test`. | [train.py](file:///D:/MchicneLearning/ai_service/train.py)<br>[training_metrics.json](file:///D:/MchicneLearning/ai_service/reports/training_metrics.json) |
| **4** | **Lệch thứ tự cột khi dự đoán** | Mô hình train theo thứ tự cột CSV, nhưng API FastAPI cũ ghép cột số trước cột chữ, dẫn đến chẩn đoán sai lệch giá trị. | Lưu danh sách thứ tự gốc vào `feature_columns.pkl`. Cập nhật [api.py](file:///D:/MchicneLearning/ai_service/api.py) ép DataFrame đầu vào luôn khớp 100% với `model.feature_names_in_`. | [api.py](file:///D:/MchicneLearning/ai_service/api.py)<br>`model/feature_columns.pkl` |
| **5** | **Thiếu minh chứng kiểm thử** | Báo cáo tiến độ nói có kiểm thử nhưng repo không có file test tự động nào (`backend/package.json` để trống test script). | Xây dựng bộ test kép: **6 test case `pytest`** cho tầng AI và **3 test case E2E `node:test`** cho luồng tích hợp Backend - SQLite - FastAPI. | [test_ai_service.py](file:///D:/MchicneLearning/ai_service/tests/test_ai_service.py)<br>[integration.test.js](file:///D:/MchicneLearning/backend/tests/integration.test.js) |

---

## 5. Kết Quả Nghiệm Thu Định Lượng & KPI Dự Án

Leader tổng hợp các chỉ số nghiệm thu thực tế thu được sau khi hoàn thành các đợt kiểm thử tự động:

1. **Hiệu năng Mô hình Tuyển chọn (Random Forest):**
   - **Độ chính xác (Accuracy):** **98.75%** (Vượt mốc chỉ tiêu 95%).
   - **Độ nhạy (Recall):** **98.00%** (Chỉ sót duy nhất 1 ca bệnh trên 80 mẫu test độc lập).
   - **Độ chuẩn xác (Precision):** **100.00%** (0 ca dương tính giả).
   - **F1-Score:** **98.99%**.
2. **Đối sánh Baseline:** Vượt trội hoàn toàn so với mô hình cơ sở KNN ($K=5$) vốn chỉ đạt Recall 92.00% và F1-Score 95.83%.
3. **Chỉ số QA/QC Kiểm thử:**
   - AI Service Test Suite (`pytest`): **6/6 Passed (100%)**, thời gian thực thi: **~3.4 - 3.9 giây**.
   - Backend E2E Integration Suite (`npm test`): **3/3 Passed (100%)**, thời gian thực thi: **~284 - 423 ms**.
4. **Quản lý Cấu hình & Mã nguồn:**
   - Mã nguồn đồng bộ hoàn toàn với remote GitHub: `https://github.com/HoaDepZay/MchineLearning.git` (Commit merge: `54eba28`, trạng thái `clean tree`).

---

## 6. Đánh Giá & Kết Luận Của Leader

Dưới sự chỉ đạo sát sao và phân định trách nhiệm rõ ràng, dự án **AI CKD Prediction System** đã chuyển mình từ một prototype cơ bản thành một **hệ thống chẩn đoán y tế hoàn chỉnh, chuẩn mực về phương pháp luận Machine Learning**.

Mọi quy trình từ tiền xử lý, huấn luyện, giải thích mô hình (XAI) đến API phục vụ và giao diện người dùng đều có bằng chứng mã nguồn và kết quả kiểm thử tự động xác thực, đáp ứng đầy đủ và vượt mức các tiêu chuẩn đánh giá khắt khe nhất của đồ án môn học.
