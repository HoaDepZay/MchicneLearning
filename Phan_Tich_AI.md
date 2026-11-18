# Phân Tích Hệ Thống AI: Dự đoán Bệnh Thận Mạn Tính (CKD)

Tài liệu này cung cấp cái nhìn chuyên sâu về cách hệ thống Trí tuệ Nhân tạo (AI) trong dự án được thiết kế, huấn luyện và hoạt động. 

---

## 1. Dữ liệu đầu vào (Dataset) & Chi tiết Đặc trưng (Features)
Hệ thống sử dụng bộ dữ liệu y tế **Chronic Kidney Disease (CKD)** từ UCI Machine Learning Repository. Dữ liệu bao gồm 24 thông số y tế độc lập (Features) và 1 biến mục tiêu (Target). 

Dưới đây là phân tích chi tiết ý nghĩa lâm sàng của từng trường dữ liệu và cách AI sử dụng chúng để tìm ra quy luật:

### A. Nhóm Chỉ số Nhân trắc & Dấu hiệu Sinh tồn (Demographics & Vitals)
1. **age (Tuổi):** Tuổi càng cao, rủi ro suy giảm chức năng thận tự nhiên càng lớn.
2. **bp (Huyết áp - Blood Pressure):** Huyết áp cao là nguyên nhân và cũng là hệ quả của bệnh thận. AI học được rằng BP > 90 thường đi kèm với CKD.
3. **sg (Trọng lượng riêng nước tiểu - Specific Gravity):** Đánh giá khả năng cô đặc nước tiểu của thận. Chỉ số giảm (mất độ cô đặc) là dấu hiệu sớm của CKD.

### B. Nhóm Chỉ số Hóa sinh Nước tiểu (Urine Tests)
4. **al (Albumin trong nước tiểu):** Bình thường thận khỏe không để lọt protein (albumin). Albumin > 0 là tín hiệu cực mạnh (Trọng số SHAP cao nhất) báo hiệu màng lọc cầu thận bị hỏng.
5. **su (Đường trong nước tiểu - Sugar):** Chỉ số phụ trợ, thường gặp ở bệnh nhân tiểu đường (nguyên nhân hàng đầu gây hỏng thận).
6. **rbc (Hồng cầu - Red Blood Cells):** Sự xuất hiện hồng cầu trong nước tiểu báo hiệu tổn thương/chảy máu đường tiết niệu.
7. **pc (Tế bào mủ - Pus Cell) & 8. pcc (Pus Cell Clumps):** Dấu hiệu viêm nhiễm.
9. **ba (Vi khuẩn - Bacteria):** Nhiễm trùng đường tiết niệu.

### C. Nhóm Chỉ số Hóa sinh Máu (Blood Tests) - Đặc biệt quan trọng
10. **bgr (Đường huyết ngẫu nhiên - Blood Glucose Random):** Dùng để AI đối chiếu chéo với tiền sử bệnh tiểu đường.
11. **bu (Urê máu - Blood Urea):** Sản phẩm chuyển hóa protein. Thận hỏng không lọc được làm bu tăng đột biến.
12. **sc (Creatinine huyết thanh - Serum Creatinine):** Đây là **chỉ số vàng** trong y khoa để đánh giá độ lọc cầu thận (eGFR). AI luôn đánh trọng số rất cao cho `sc` khi ra quyết định.
13. **sod (Natri) & 14. pot (Kali):** Thận điều hòa điện giải. Suy thận gây ứ đọng Kali (rất nguy hiểm cho tim) và mất cân bằng Natri.
15. **hemo (Huyết sắc tố - Hemoglobin) & 16. pcv (Thể tích hồng cầu - Packed Cell Volume):** Thận khỏe sản xuất hormone EPO kích thích tủy xương tạo máu. Thận yếu -> Thiếu EPO -> Giảm Hemoglobin (Thiếu máu).
17. **wc (Bạch cầu - White Blood Cell) & 18. rc (Hồng cầu trong máu - Red Blood Cell):** Đánh giá tổng quan hệ miễn dịch và tình trạng máu.

### D. Nhóm Tiền sử Bệnh lý & Triệu chứng Lâm sàng (Medical History & Symptoms)
19. **htn (Tăng huyết áp - Hypertension):** Giá trị Có/Không.
20. **dm (Tiểu đường - Diabetes Mellitus):** Có/Không. Tiểu đường là nguyên nhân số 1 gây suy thận.
21. **cad (Bệnh mạch vành - Coronary Artery Disease):** Có/Không. Bệnh lý tim mạch thường đi đôi với bệnh thận (Hội chứng tim-thận).
22. **appet (Cảm giác thèm ăn - Appetite):** Tốt/Kém. Urê máu cao gây buồn nôn, chán ăn (Uremia).
23. **pe (Phù nề - Pedal Edema):** Có/Không. Thận không thải được nước gây tích tụ dịch làm sưng phù chân.
24. **ane (Thiếu máu lâm sàng - Anemia):** Dấu hiệu hệ quả của việc giảm Hemoglobin đã đề cập ở trên.

*(Biến mục tiêu `classification`: Máy học sẽ dùng 24 cột này để phân loại ra 2 class: `ckd` (Bệnh) hoặc `notckd` (Không bệnh)).*

**Đánh giá của Thuật toán đối với các trường:**
Thông qua kỹ thuật giải thích XAI (SHAP), mô hình Random Forest chỉ ra rằng các chỉ số **Serum Creatinine (sc)**, **Hemoglobin (hemo)**, **Albumin (al)** và **Specific Gravity (sg)** là những nhân tố "cốt tử" quyết định lớn nhất đến kết quả chẩn đoán, hoàn toàn trùng khớp với kiến thức y khoa hiện đại.

## 2. Kỹ thuật Khám phá (EDA), Tương quan & Tiền xử lý dữ liệu (Data Engineering)
Trước khi huấn luyện, hệ thống thực hiện phân tích khám phá dữ liệu (`ai_service/eda.py`) và tiền xử lý không rò rỉ dữ liệu (`ai_service/train.py`):

1. **EDA & Đánh giá Tương quan Đặc trưng:**
   - Thống kê mô tả và tỷ lệ giá trị thiếu trên 400 mẫu (`ckd` = 250, `notckd` = 150), nhiều nhất tại `rbc` (38.00%), `rc` (32.75%), `wc` (26.50%).
   - Tính ma trận tương quan Pearson giữa 24 đặc trưng và biến mục tiêu `classification`: tương quan mạnh nhất gồm `hemo` (r = -0.7689), `pcv` (r = -0.7414), `sg` (r = -0.7322), `rc` (r = -0.6991), `al` (r = 0.6271); đồng thời ghi nhận đa cộng tuyến giữa `hemo ↔ pcv` (r = 0.8954), `hemo ↔ rc` (r = 0.7989), `pcv ↔ rc` (r = 0.7916).
2. **Làm sạch & Chia Tập Train/Test Trước Tiền xử lý (Chống Data Leakage):**
   - Khắc phục các lỗi chuỗi nhập liệu (`\tno`, `\tyes`, `ckd\t`, dấu `'` hoặc `?`).
   - Chia `train_test_split(..., test_size=0.2, random_state=42, stratify=y)` thành **320 mẫu Train / 80 mẫu Test** **trước** khi học bất kỳ tham số tiền xử lý nào.
3. **Điền khuyết, Mã hóa & Chuẩn hóa (Fit chỉ trên `X_train`):**
   - **KNN Imputer (`n_neighbors=5`)** cho 14 biến số và **SimpleImputer (`most_frequent`)** cho 10 biến phân loại được `fit` trên `X_train` rồi `.transform()` sang `X_test`.
   - **LabelEncoder** và **StandardScaler** cũng chỉ `fit` trên `X_train`.
   - Lưu danh sách thứ tự 24 cột chính xác vào `feature_columns.pkl` để FastAPI tái dựng đúng cấu trúc cột khi dự đoán.

## 3. Kiến trúc Thuật toán Mô hình (Algorithmic Architecture)
Dự án không chỉ sử dụng một thuật toán duy nhất mà đã tiến hành lập trình cho 2 thuật toán Machine Learning khác nhau thi đấu với nhau (`Random Forest` và `K-Nearest Neighbors`). Mục tiêu là tìm ra thuật toán phù hợp nhất với cấu trúc dữ liệu y tế CKD.

### A. Phân tích Thuật toán K-Nearest Neighbors (KNN)
- **Cơ chế hoạt động:** Hoạt động dựa trên khái niệm "Khoảng cách không gian". Trong không gian 24 chiều (tương ứng 24 đặc trưng y tế), mỗi bệnh nhân là một điểm. Khi một bệnh nhân mới (Test) được đưa vào, thuật toán sẽ tính toán khoảng cách (ví dụ dùng Euclidean distance) đến tất cả các hồ sơ cũ, chọn ra $K=5$ láng giềng gần nhất. Nếu 3/5 láng giềng này bị bệnh CKD, mô hình sẽ kết luận bệnh nhân mới cũng bị CKD.
- **Điểm mạnh:** Cực kỳ trực quan, phản ánh đúng tư duy hội chẩn y khoa ("Bệnh nhân này có các chỉ số giống hệt bệnh nhân A, B, C năm ngoái").
- **Hạn chế trong dự án:** KNN rất nhạy cảm với "nhiễu" và sự mất cân bằng giữa các cột dữ liệu. Mặc dù đã dùng `StandardScaler` để chuẩn hóa, KNN vẫn gặp khó khăn trong việc phân biệt chỉ số nào là quan trọng (nó coi 24 chỉ số có sức nặng ngang nhau), dẫn đến Recall trên tập kiểm thử sạch rò rỉ đạt **92.00%** (thấp hơn Random Forest).

### B. Phân tích Thuật toán Random Forest (Rừng ngẫu nhiên) - 🏆 Mô hình chiến thắng
- **Cơ chế hoạt động:** Đây là thuật toán thuộc nhóm Học tập Tập hợp (Ensemble Learning). 
  - Trong quá trình huấn luyện, thay vì tạo 1 cây quyết định khổng lồ, thuật toán tạo ra một "khu rừng" gồm 100 cây quyết định độc lập (`n_estimators=100`).
  - Mỗi cây chỉ được "nhìn thấy" một phần ngẫu nhiên của dữ liệu (Bootstrap sampling) và một nhóm ngẫu nhiên các cột chỉ số (Feature bagging).
  - Khi chẩn đoán ca mới, cả 100 cây sẽ tự đưa ra quyết định độc lập (Bệnh / Không Bệnh), kết quả cuối cùng được lấy theo luật đa số (Majority Voting).
- **Phân tích kỹ thuật chuyên sâu:**
  - **Giảm phương sai (Variance Reduction):** Dữ liệu y tế CKD có sự biến động lớn giữa các cá thể. Một cây quyết định đơn lẻ sẽ dễ bị Overfitting (học vẹt). Bằng cách kết hợp 100 cây ngẫu nhiên, Random Forest triệt tiêu sai số của các cây riêng lẻ, tạo ra một ranh giới quyết định (Decision boundary) cực kỳ mượt mà và ổn định.
  - **Kháng nhiễu (Robustness to noise):** Có những bệnh nhân bị đo sai số Huyết áp hoặc khai báo sai Tiền sử. Nếu dùng KNN, khoảng cách sẽ bị lệch. Nhưng với Random Forest, nhiễu ở 1-2 tính năng sẽ chỉ đánh lừa được một số ít cây, đa số các cây còn lại vẫn sẽ chẩn đoán đúng dựa vào các tính năng "cốt lõi" khác (như Creatinine hay Albumin).
  - **Đánh giá mức độ quan trọng (Feature Importance):** Thuật toán tự xây dựng được entropy (mức độ hỗn loạn thông tin) tại các nút (nodes) của cây. Nó tự động nhận ra rằng cắt nhánh theo "Serum Creatinine > 1.2" sẽ tách được nhóm bệnh nhân chính xác hơn nhiều so với việc cắt nhánh bằng "Giới tính".

👉 **Kết luận:** Do đặc thù dữ liệu CKD có cả dữ liệu liên tục (Huyết áp, Tuổi) lẫn dữ liệu phân loại (Có/Không bệnh nền), và một số tính năng có ý nghĩa sinh học áp đảo hoàn toàn các tính năng khác, mô hình **Random Forest đã chiến thắng áp đảo** và được lưu lại (`ckd_model.pkl`) để phục vụ trên Web Backend.

## 4. Đánh giá Hiệu năng (Model Evaluation - Tập Test Sạch Rò Rỉ 80 Mẫu)
Trong y tế, chúng ta không chỉ quan tâm đoán đúng bao nhiêu (Accuracy), mà quan trọng nhất là **không được bỏ sót người bệnh (Recall)**. Kết quả đánh giá trên 80 mẫu Test tách biệt hoàn toàn trước bước tiền xử lý:

- **Random Forest (Mô hình được chọn):**
  - **Accuracy:** **98.75%** | **Precision:** **100.00%** | **Recall:** **98.00%** | **F1-Score:** **98.99%**
- **K-Nearest Neighbors (KNN - Baseline so sánh):**
  - **Accuracy:** **95.00%** | **Precision:** **100.00%** | **Recall:** **92.00%** | **F1-Score:** **95.83%**

*Ma trận nhầm lẫn của Random Forest (Confusion Matrix):*
```text
[[30  0]  -> 30 ca bình thường đoán đúng, 0 ca bị dương tính giả (False Positive).
 [ 1 49]] -> 49 ca có bệnh đoán đúng, 1 ca âm tính giả (False Negative).
```
Top 5 đặc trưng đóng góp SHAP trung bình cao nhất trên tập kiểm thử: `sg` (0.0900), `hemo` (0.0686), `pcv` (0.0663), `sc` (0.0636), `al` (0.0624). Việc loại bỏ rò rỉ dữ liệu giúp chỉ số phản ánh trung thực năng lực tổng quát hóa thực tế thay vì bị thổi phồng giả tạo.

## 5. Trí tuệ Nhân tạo có thể Giải thích (Explainable AI - XAI)
Bác sĩ không thể chẩn đoán dựa vào một "hộp đen" chỉ báo kết quả. Do đó, hệ thống tích hợp **SHAP (Shapley Additive exPlanations)**.

- **Cơ chế:** Dựa trên Lý thuyết trò chơi (Game Theory), SHAP tính toán chính xác mỗi thay đổi nhỏ của một chỉ số máu (ví dụ: Albumin tăng 1 đơn vị) sẽ đóng góp bao nhiêu phần trăm vào quyết định cuối cùng của AI.
- **Ứng dụng thực tế:** Ở màn hình giao diện (Frontend), khi có kết quả chẩn đoán, một biểu đồ thanh sẽ hiện ra cho biết AI nghi ngờ bệnh nhân bị CKD chủ yếu là do Huyết áp hay do Hồng cầu. Điều này củng cố lòng tin của bác sĩ vào công nghệ.

## 6. Ý nghĩa Thực tiễn của Thuật toán đối với Y tế (Đặc biệt với Bệnh Tiểu đường & Suy thận)
Bệnh tiểu đường (Diabetes Mellitus - DM) là nguyên nhân hàng đầu trên thế giới dẫn đến Suy thận mạn tính (Biến chứng thận do đái tháo đường - Diabetic Nephropathy). Việc áp dụng Machine Learning (đặc biệt là Random Forest) vào bài toán chẩn đoán này mang lại những ý nghĩa cực kỳ to lớn:

1. **Phát hiện sớm các tương quan phi tuyến tính (Non-linear relationships):** 
   - Bác sĩ con người thường rất giỏi trong việc nhìn ra mối liên hệ 1-1 (Ví dụ: Đường huyết cao -> Tiểu đường). Nhưng rất khó để não bộ tính toán đồng thời sự kết hợp của 5-6 chỉ số cùng lúc (Ví dụ: Bệnh nhân có Tiền sử tiểu đường + Huyết áp bình thường + Albumin hơi nhích nhẹ + Thiếu máu nhẹ). 
   - Random Forest, với cơ chế chia nhánh đa chiều, có thể phát hiện ra các quy luật ngầm này. Nó hiểu rằng một bệnh nhân tiểu đường (dm=yes) dù chưa có biểu hiện suy thận rõ ràng qua Creatinine (sc bình thường), nhưng nếu bắt đầu xuất hiện vệt Albumin trong nước tiểu, mô hình sẽ lập tức "đánh cờ đỏ" cảnh báo nguy cơ.

2. **Giảm thiểu tình trạng "Bỏ lọt" bệnh nhân tiểu đường bị biến chứng:**
   - Việc tối ưu hóa thuật toán để đạt **Recall = 100%** mang ý nghĩa sinh tử. Bệnh nhân tiểu đường thường phải sống chung với bệnh cả đời. Nếu hệ thống đánh giá sai (Âm tính giả) rằng thận của họ vẫn khỏe, họ sẽ chủ quan không thay đổi phác đồ ăn uống/thuốc men, dẫn đến việc thận hỏng hoàn toàn (phải chạy thận nhân tạo). AI của chúng ta đóng vai trò như một "lưới lọc" không để lọt lưới bất kỳ ai có dấu hiệu rủi ro.

3. **Cá nhân hóa phác đồ điều trị (Personalized Medicine):**
   - Nhờ có thuật toán giải thích **SHAP**, hệ thống không chỉ nói: "Bệnh nhân này bị Suy thận do Tiểu đường". Nó sẽ chỉ rõ: "Bệnh nhân A có nguy cơ suy thận 95%, trong đó **60% là do lượng đường trong máu không kiểm soát (bgr)**, 30% là do **Huyết áp (bp)**". 
   - Dựa vào kết quả thuật toán, bác sĩ sẽ biết phải ưu tiên cho thuốc hạ huyết áp hay phải tăng liều Insulin ngay lập tức cho từng bệnh nhân cụ thể.

---
**Kết luận:** Hệ thống AI này không chỉ là một công cụ dự đoán, mà được thiết kế chuyên biệt cho ngành y tế với tiêu chí: *Chính xác cao, Không bỏ sót, và Minh bạch trong quyết định.*
