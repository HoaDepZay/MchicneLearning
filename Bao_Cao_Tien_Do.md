# Báo Cáo Tiến Độ Dự Án: AI CKD Prediction System
**Ngày cập nhật:** 12/11/2026

Dưới đây là báo cáo tổng quan về tình trạng hoàn thành các hạng mục của dự án theo đúng bản thiết kế ban đầu (`Stage.md`) và các cập nhật khắc phục kỹ thuật.

---

## 1. Trạng Thái Tổng Quan (Status Overview)

> [!SUCCESS] **Tiến độ dự án: 100% (Hoàn thành & Đã kiểm chứng tự động)**
> Toàn bộ 7 giai đoạn đã được thực hiện, khắc phục hoàn toàn các vấn đề về EDA, tương quan đặc trưng, rò rỉ dữ liệu tiền xử lý (data leakage), lệch thứ tự cột dự đoán và bổ sung đầy đủ bộ kiểm thử tự động + báo cáo minh chứng.

## 2. Chi Tiết Các Giai Đoạn (Milestones)

| Giai đoạn | Hạng mục công việc | Trạng thái | Ghi chú / Kết quả đạt được |
| :--- | :--- | :---: | :--- |
| **Stage 1** | System Design & Setup | ✅ | Cấu trúc thư mục, khởi tạo Git Repo, thiết kế CSDL (Prisma/SQLite). |
| **Stage 2** | EDA, Tương quan & Data Engineering | ✅ | Bổ sung `ai_service/eda.py` xuất thống kê mô tả, phân tích tương quan Pearson & đa cộng tuyến, 5 biểu đồ EDA (`ai_service/reports/eda/`). Chia train/test (320/80) trước khi `fit()` `KNNImputer`, `SimpleImputer`, `LabelEncoder`, `StandardScaler` để chống rò rỉ dữ liệu. |
| **Stage 3** | Model Development | ✅ | Huấn luyện sạch rò rỉ trên `train.py`: **Random Forest** (Accuracy: **98.75%**, Precision: **100%**, Recall: **98.00%**, F1: **98.99%**) và **KNN** (Accuracy: **95.00%**, Recall: **92.00%**). Xuất `feature_columns.pkl` đồng bộ thứ tự 24 cột, `training_metrics.json` và SHAP XAI. |
| **Stage 4** | AI Service & Backend API | ✅ | - **Python:** FastAPI cổng 8000, chuẩn hóa thứ tự `feature_columns` khớp 100% lúc train và trích xuất đúng vector SHAP class 1.<br>- **Node.js:** Express + Prisma cổng 3000 (CRUD, JWT). |
| **Stage 5** | React Frontend | ✅ | Giao diện React Vite + TailwindCSS (cổng 5175), form tiếng Việt 24 chỉ số, mô phỏng KNN trực quan và biểu đồ phân tích SHAP. |
| **Stage 6** | Testing & Integration | ✅ | - `pytest`: **6/6 PASS** (`ai_service/tests/test_ai_service.py`).<br>- `npm test`: **3/3 PASS** (`backend/tests/integration.test.js` kiểm chứng luồng E2E Backend ↔ SQLite ↔ FastAPI).<br>- Chi tiết xem tại `Test_Report.md`. |
| **Stage 7** | Deployment | ✅ | Hoàn tất viết `Dockerfile` cho từng phân hệ và `docker-compose.yml` để dễ dàng triển khai. |

---

## 3. Cấu Trúc Hệ Thống Đã Triển Khai

```mermaid
flowchart TD
    subgraph Frontend [Giai đoạn 5: Frontend - Port 5175]
        UI[React.js + Tailwind UI]
        Auth[Đăng nhập / Đăng ký]
        Dash[Quản lý Bệnh nhân]
        Form[Form Chẩn đoán AI]
    end

    subgraph Backend [Giai đoạn 4: Node.js - Port 3000]
        API[Express.js API]
        DB[(Prisma / SQLite)]
    end

    subgraph AI [Giai đoạn 2 & 3: Python - Port 8000]
        FastAPI[FastAPI Server]
        Model[Random Forest Model .pkl]
        SHAP[Thuật toán SHAP XAI]
    end

    UI -->|REST API Requests| API
    API <-->|CRUD Data| DB
    API -->|Gửi 24 thông số sinh tồn| FastAPI
    FastAPI -->|Load Dataset/Model| Model
    Model -->|Phân tích| SHAP
    SHAP -->|Trả kết quả & Trọng số| FastAPI
    FastAPI -->|JSON Response| API
```

## 4. Hướng Dẫn Vận Hành (Cho Production)
Vì đã được đóng gói Docker, khi đưa dự án này lên server thật (như Ubuntu/AWS/Vercel), người quản trị chỉ cần chạy **một lệnh duy nhất**:
```bash
docker-compose up -d --build
```
Hệ thống sẽ tự động cấu hình mạng nội bộ và khởi chạy cả 3 dịch vụ đồng thời.
