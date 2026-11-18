# Báo Cáo Phân Tích Khám Phá Dữ Liệu (EDA) & Tương Quan Đặc Trưng

- **Nguồn dữ liệu:** `archive/kidney_disease.csv`
- **Kích thước:** 400 bệnh nhân × 25 cột (24 đặc trưng + 1 nhãn `classification`)
- **Phân bố nhãn:** `ckd` = 250 (62.5%), `notckd` = 150 (37.5%)

## 1. Thống kê Dữ liệu Thiếu (Missing Values)

| Đặc trưng | Số lượng thiếu | Tỷ lệ thiếu (%) |
| :--- | :---: | :---: |
| `rbc` | 152 | 38.00% |
| `rc` | 131 | 32.75% |
| `wc` | 106 | 26.50% |
| `pot` | 88 | 22.00% |
| `sod` | 87 | 21.75% |
| `pcv` | 71 | 17.75% |
| `pc` | 65 | 16.25% |
| `hemo` | 52 | 13.00% |
| `su` | 49 | 12.25% |
| `sg` | 47 | 11.75% |
| `al` | 46 | 11.50% |
| `bgr` | 44 | 11.00% |
| `bu` | 19 | 4.75% |
| `sc` | 17 | 4.25% |
| `bp` | 12 | 3.00% |
| `age` | 9 | 2.25% |
| `pcc` | 4 | 1.00% |
| `ba` | 4 | 1.00% |
| `htn` | 2 | 0.50% |
| `dm` | 2 | 0.50% |
| `cad` | 2 | 0.50% |
| `appet` | 1 | 0.25% |
| `pe` | 1 | 0.25% |
| `ane` | 1 | 0.25% |

## 2. Thống kê Mô tả Các Biến Số

| Đặc trưng | Hợp lệ | Trung bình | Độ lệch chuẩn | Min | Trung vị (50%) | Max |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `age` | 391 | 51.48 | 17.17 | 2.0 | 55.0 | 90.0 |
| `bp` | 388 | 76.47 | 13.68 | 50.0 | 80.0 | 180.0 |
| `sg` | 353 | 1.02 | 0.01 | 1.0 | 1.02 | 1.02 |
| `al` | 354 | 1.02 | 1.35 | 0.0 | 0.0 | 5.0 |
| `su` | 351 | 0.45 | 1.1 | 0.0 | 0.0 | 5.0 |
| `bgr` | 356 | 148.04 | 79.28 | 22.0 | 121.0 | 490.0 |
| `bu` | 381 | 57.43 | 50.5 | 1.5 | 42.0 | 391.0 |
| `sc` | 383 | 3.07 | 5.74 | 0.4 | 1.3 | 76.0 |
| `sod` | 313 | 137.53 | 10.41 | 4.5 | 138.0 | 163.0 |
| `pot` | 312 | 4.63 | 3.19 | 2.5 | 4.4 | 47.0 |
| `hemo` | 348 | 12.53 | 2.91 | 3.1 | 12.65 | 17.8 |
| `pcv` | 329 | 38.88 | 8.99 | 9.0 | 40.0 | 54.0 |
| `wc` | 294 | 8406.12 | 2944.47 | 2200.0 | 8000.0 | 26400.0 |
| `rc` | 269 | 4.71 | 1.03 | 2.1 | 4.8 | 8.0 |

## 3. So sánh Trung bình Chỉ số Chính Theo Nhóm Bệnh

| Nhóm | Tuổi (`age`) | Huyết áp (`bp`) | Creatinine (`sc`) | Hemoglobin (`hemo`) | Urê máu (`bu`) | Đường huyết (`bgr`) | Albumin (`al`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `ckd` | 54.54 | 79.62 | 4.41 | 10.65 | 72.39 | 175.42 | 1.72 |
| `notckd` | 46.52 | 71.35 | 0.87 | 15.19 | 32.8 | 107.72 | 0.0 |

## 4. Đánh giá Tương quan Giữa Các Đặc trưng & Biến Mục tiêu

### Top 10 đặc trưng có tương quan Pearson mạnh nhất với `classification` (`ckd` = 1):

| Đặc trưng | Hệ số tương quan (r) | Chiều hướng ảnh hưởng |
| :--- | :---: | :--- |
| `hemo` | -0.7689 | Giảm nguy cơ CKD (nghịch) |
| `pcv` | -0.7414 | Giảm nguy cơ CKD (nghịch) |
| `sg` | -0.7322 | Giảm nguy cơ CKD (nghịch) |
| `rc` | -0.6991 | Giảm nguy cơ CKD (nghịch) |
| `al` | 0.6271 | Tăng nguy cơ CKD (thuận) |
| `htn` | 0.5888 | Tăng nguy cơ CKD (thuận) |
| `dm` | 0.5574 | Tăng nguy cơ CKD (thuận) |
| `rbc` | 0.5551 | Tăng nguy cơ CKD (thuận) |
| `pc` | 0.4618 | Tăng nguy cơ CKD (thuận) |
| `bgr` | 0.4197 | Tăng nguy cơ CKD (thuận) |

### Các cặp đặc trưng có tương quan mạnh / đa cộng tuyến (`|r| >= 0.65`):

| Cặp đặc trưng | Hệ số tương quan (r) |
| :--- | :---: |
| `hemo` ↔ `pcv` | 0.8954 |
| `hemo` ↔ `rc` | 0.7989 |
| `pcv` ↔ `rc` | 0.7916 |
| `su` ↔ `bgr` | 0.7178 |
| `sc` ↔ `sod` | -0.6902 |

## 5. Danh sách Biểu đồ Trực quan Đã Xuất
- `ai_service/reports/eda/missing_values.png`
- `ai_service/reports/eda/target_and_age_distribution.png`
- `ai_service/reports/eda/clinical_boxplots.png`
- `ai_service/reports/eda/correlation_heatmap.png`
- `ai_service/reports/eda/target_correlation.png`
