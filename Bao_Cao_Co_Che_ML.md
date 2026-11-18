# Báo Cáo Chuyên Sâu Cơ Chế Hoạt Động Các Kỹ Thuật Machine Learning (Machine Learning Technical Mechanics)
**Dự án:** Hệ Thống Chẩn Đoán Bệnh Thận Mạn Tính (CKD Clinical AI Prediction System)  
**Tài liệu:** Khảo sát lý thuyết, công thức toán học và cơ chế vận hành thuật toán  
**Ngày lập báo cáo:** 13/11/2026  

---

## 1. Sơ Đồ Tổng Quan Các Khối Kỹ Thuật ML Trong Hệ Thống

Dự án tích hợp một chuỗi liên hoàn các thuật toán học máy từ giai đoạn làm sạch dữ liệu, tiền xử lý, huấn luyện đa mô hình cho đến giải thích mô hình hộp đen (XAI):

```mermaid
flowchart LR
    subgraph DataPrep ["Khối Tiền Xử Lý Dữ Liệu"]
        KNN_Imp["KNN Imputer\n(Nội suy láng giềng)"]
        Mode_Imp["SimpleImputer\n(Điền yếu vị Mode)"]
        Enc["LabelEncoder\n(Mã hóa danh mục)"]
        Scaler["StandardScaler\n(Chuẩn hóa Z-Score)"]
    end

    subgraph Modeling ["Khối Thuật Toán Học Máy"]
        KNN_Model["K-Nearest Neighbors (KNN)\n(Baseline Model & Simulator)"]
        RF_Model["Random Forest Classifier\n(Ensemble Bagging Winner)"]
    end

    subgraph Interpretability ["Khối Trí Tuệ Nhân Tạo Giải Thích"]
        SHAP_Engine["SHAP TreeExplainer\n(Game Theory Attribution)"]
    end

    DataPrep --> Modeling
    Modeling --> SHAP_Engine
```

---

## 2. Cơ Chế Hoạt Động Của Các Kỹ Thuật Tiền Xử Lý Dữ Liệu

### 2.1. Thuật toán KNN Imputer (Điền khuyết bằng Láng giềng gần nhất)
- **Bài toán đặt ra:** Tập dữ liệu CKD có tỷ lệ thiếu dữ liệu rất cao (ví dụ: `rbc` thiếu 38%, `rc` thiếu 32.75%). Nếu điền bằng giá trị trung bình (Mean) hoặc trung vị (Median), ta sẽ phá vỡ mối liên kết tương quan tự nhiên giữa các chỉ số của bệnh nhân.
- **Nguyên lý hoạt động:** KNN Imputer tìm kiếm $K$ bệnh nhân ($K=5$) có hồ sơ xét nghiệm "gần giống nhất" với bệnh nhân đang bị khuyết để suy luận giá trị bị thiếu.
- **Công thức khoảng cách điều chỉnh khi có dữ liệu khuyết:**
  Để tính khoảng cách giữa 2 bệnh nhân $u$ và $v$ khi một số cột bị khuyết, thuật toán sử dụng khoảng cách Euclid có chuẩn hóa trọng số theo số lượng đặc trưng chung khả dụng:
  $$d(u, v) = \sqrt{\frac{p}{p_{\text{chung}}} \sum_{i \in \text{chung}} (u_i - v_i)^2}$$
  *Trong đó:* $p$ là tổng số đặc trưng (14 cột số), $p_{\text{chung}}$ là số lượng cột mà cả 2 bệnh nhân $u$ và $v$ đều có giá trị hợp lệ.
- **Công thức nội suy giá trị khuyết:**
  Giá trị điền khuyết $x_{\text{new}}$ tại vị trí bị thiếu của bệnh nhân $u$ được tính bằng trung bình có trọng số nghịch đảo khoảng cách từ 5 láng giềng gần nhất:
  $$x_{\text{new}} = \frac{\sum_{k=1}^{5} w_k \cdot x_k}{\sum_{k=1}^{5} w_k} \quad \text{với} \quad w_k = \frac{1}{d(u, v_k)}$$

---

### 2.2. Kỹ thuật SimpleImputer (Mode) & LabelEncoder
- **SimpleImputer (Chiến lược Most Frequent):** Dành riêng cho 10 biến phân loại (`htn`, `dm`, `cad`, `pe`...). Thuật toán tìm giá trị xuất hiện nhiều nhất (Yếu vị - Mode) trên tập huấn luyện $X_{\text{train}}$ và điền vào các ô trống.
- **LabelEncoder:** Ánh xạ tập hợp nhãn chuỗi rời rạc $\mathcal{S}$ sang không gian số nguyên $\mathbb{Z}$:
  $$f: \mathcal{S} \to \{0, 1\}$$
  Ví dụ: `normal` $\to 0$, `abnormal` $\to 1$; `no` $\to 0$, `yes` $\to 1$.

---

### 2.3. Thuật toán StandardScaler (Chuẩn hóa Z-Score)
- **Bài toán đặt ra:** Các chỉ số xét nghiệm có thang đo cực kỳ chênh lệch:
  - Số lượng bạch cầu (`wc`): $2.200 - 26.400 \text{ cells/cumm}$
  - Đạm nước tiểu (`al`): $0 - 5$
  - Trọng lượng riêng nước tiểu (`sg`): $1.005 - 1.025$
  Nếu không chuẩn hóa, các thuật toán đo khoảng cách (KNN) hoặc giải thích (SHAP) sẽ bị chi phối hoàn toàn bởi chỉ số có giá trị tuyệt đối lớn như `wc`, làm triệt tiêu hoàn toàn ảnh hưởng của `al` hay `sg`.
- **Công thức chuẩn hóa Z-Score:**
  Mỗi giá trị đặc trưng $x$ được dịch chuyển về phân phối có kỳ vọng $\mu = 0$ và phương sai $\sigma^2 = 1$:
  $$z = \frac{x - \mu}{\sigma}$$
  *Trong đó:*
  $$\mu = \frac{1}{N} \sum_{i=1}^{N} x_i, \quad \sigma = \sqrt{\frac{1}{N} \sum_{i=1}^{N} (x_i - \mu)^2}$$
- **Quy tắc chống rò rỉ:** Các tham số $\mu$ và $\sigma$ **chỉ được tính trên tập Train (320 mẫu)** và áp dụng nguyên vẹn để chuẩn hóa tập Test và các mẫu suy đoán mới qua API.

---

## 3. Cơ Chế Thuật Toán K-Nearest Neighbors (KNN Baseline & Simulator)

Thuật toán KNN được dùng làm **Baseline đối sánh trong [train.py](file:///D:/MchicneLearning/ai_service/train.py)** và làm **Module mô phỏng trực quan tương tác trong [KNNSimulator.jsx](file:///D:/MchicneLearning/frontend/src/pages/KNNSimulator.jsx)**.

```mermaid
flowchart TD
    QueryPoint["Bệnh nhân mới X_q\n(Tọa độ 24 chiều đã chuẩn hóa)"] --> CalcDist["Tính khoảng cách Euclid tới tất cả N bệnh nhân trong kho"]
    CalcDist --> SortDist["Sắp xếp tăng dần theo khoảng cách"]
    SortDist --> PickK["Lấy K láng giềng gần nhất (K = 5)"]
    PickK --> Vote["Bỏ phiếu theo luật đa số (Majority Voting)"]
    Vote --> Decision{"Số phiếu CKD > Số phiếu Not CKD ?"}
    Decision -->|Đúng| ResCKD["Kết luận: Mắc CKD (Nguy cơ cao)"]
    Decision -->|Sai| ResHealthy["Kết luận: Bình thường (Not CKD)"]
```

### 3.1. Không gian hình học & Công thức khoảng cách Euclid
Mỗi bệnh nhân là một điểm dữ liệu biểu diễn bởi véc-tơ 24 chiều: $\mathbf{x} = (x_1, x_2, \dots, x_{24}) \in \mathbb{R}^{24}$.
Khoảng cách giữa bệnh nhân mới $\mathbf{x}_q$ và một hồ sơ trong cơ sở dữ liệu $\mathbf{x}_i$ được tính bằng metric Euclid:
$$D(\mathbf{x}_q, \mathbf{x}_i) = \sqrt{\sum_{j=1}^{24} (x_{q,j} - x_{i,j})^2}$$

### 3.2. Cơ chế bỏ phiếu số đông (Majority Voting)
Gọi $\mathcal{N}_K(\mathbf{x}_q)$ là tập hợp $K$ bệnh nhân có khoảng cách nhỏ nhất tới $\mathbf{x}_q$. Nhãn dự đoán $\hat{y}$ được xác định bởi hàm số chỉ vị trí $\mathbb{I}$:
$$\hat{y} = \arg\max_{c \in \{0, 1\}} \sum_{i \in \mathcal{N}_K(\mathbf{x}_q)} \mathbb{I}(y_i = c)$$
Xác suất tự tin (Confidence score) được tính bằng tỷ lệ số phiếu của nhóm áp đảo:
$$P(y = 1 \mid \mathbf{x}_q) = \frac{1}{K} \sum_{i \in \mathcal{N}_K(\mathbf{x}_q)} \mathbb{I}(y_i = 1)$$

### 3.3. Vì sao KNN bị đánh bại bởi Random Forest trong dự án này?
1. **Lời nguyền số chiều (Curse of Dimensionality):** Khi không gian lên tới 24 chiều, các điểm dữ liệu trở nên cực kỳ thưa thớt (sparse). Khoảng cách giữa điểm gần nhất và điểm xa nhất dần trở nên xấp xỉ nhau, làm mờ đi ranh giới phân định.
2. **Không có cơ chế đánh giá trọng số đặc trưng:** KNN coi 24 đặc trưng có tầm quan trọng ngang hàng nhau. Trong thực tế, Creatinine (`sc`) hay Albumin (`al`) có ý nghĩa sinh học gấp nhiều lần so với Giới tính hay Bạch cầu. Do đó, KNN bị nhiễu và **bỏ sót tới 4 ca bệnh (Recall chỉ đạt 92%)**.

---

## 4. Cơ Chế Thuật Toán Random Forest (Rừng Cây Ngẫu Nhiên - Mô Hình Tuyển Chọn)

Random Forest thuộc trường phái **Học tập tập hợp (Ensemble Learning)** kết hợp kỹ thuật **Bagging (Bootstrap Aggregating)** và **Không gian con ngẫu nhiên (Random Subspace / Feature Bagging)**.

```mermaid
flowchart TD
    Dataset["Tập Huấn Luyện D (320 mẫu)"] --> Boot1["Bootstrap Sample D1 (Rút có hoàn lại)"]
    Dataset --> Boot2["Bootstrap Sample D2 (Rút có hoàn lại)"]
    Dataset --> BootN["Bootstrap Sample D100 (Rút có hoàn lại)"]
    
    Boot1 --> Tree1["Cây Quyết Định 1\n(Xét m=5 đặc trưng ngẫu nhiên)"]
    Boot2 --> Tree2["Cây Quyết Định 2\n(Xét m=5 đặc trưng ngẫu nhiên)"]
    BootN --> Tree100["Cây Quyết Định 100\n(Xét m=5 đặc trưng ngẫu nhiên)"]
    
    InputX["Bệnh nhân mới X"] --> Tree1
    InputX --> Tree2
    InputX --> Tree100
    
    Tree1 --> Pred1["Dự đoán: CKD"]
    Tree2 --> Pred2["Dự đoán: CKD"]
    Tree100 --> PredN["Dự đoán: Not CKD"]
    
    Pred1 --> Voting["Bộ Bầu Chọn Đa Số (Majority Vote)"]
    Pred2 --> Voting
    PredN --> Voting
    
    Voting --> FinalOut["Kết luận cuối cùng: CKD (Độ tin cậy: 98.75%)"]
```

### 4.1. Kỹ thuật Bootstrap Sampling & Out-Of-Bag (OOB)
- Từ tập dữ liệu gốc $D$ gồm $N = 320$ mẫu, với mỗi cây trong tổng số $B = 100$ cây (`n_estimators=100`), thuật toán rút ngẫu nhiên $N$ mẫu **có hoàn lại (with replacement)** để tạo tập $D_b$.
- Về mặt xác suất toán học, xác suất một mẫu không được chọn vào cây thứ $b$ là:
  $$\lim_{N \to \infty} \left(1 - \frac{1}{N}\right)^N = \frac{1}{e} \approx 36.8\%$$
- Điều này có nghĩa mỗi cây chỉ học trên khoảng **63.2% dữ liệu duy nhất**, 36.8% dữ liệu còn lại đóng vai trò như tập kiểm thử độc lập nội bộ (Out-of-Bag), giúp cây có góc nhìn đa dạng và không bị phụ thuộc vào bất kỳ mẫu dữ liệu cá biệt nào.

### 4.2. Kỹ thuật Feature Bagging & Tiêu chuẩn Phân nhánh Gini Impurity
- Tại mỗi nút (node) của cây quyết định, thay vì duyệt toàn bộ $p = 24$ đặc trưng để tìm điểm cắt tốt nhất, Random Forest chỉ chọn ngẫu nhiên một tập con gồm:
  $$m = \sqrt{p} = \sqrt{24} \approx 5 \text{ đặc trưng}$$
- **Độ tinh khiết Gini (Gini Impurity):** Đo lường mức độ hỗn loạn của các nhãn tại một nút $t$:
  $$I_G(t) = 1 - \sum_{i=0}^{1} p_i^2 = 1 - (p_{\text{ckd}}^2 + p_{\text{notckd}}^2)$$
- Thuật toán chọn đặc trưng $j$ và ngưỡng cắt $\theta$ sao cho **Độ giảm Gini (Gini Gain)** đạt cực đại:
  $$\Delta I_G = I_G(t) - \left( \frac{N_L}{N_t} I_G(t_L) + \frac{N_R}{N_t} I_G(t_R) \right)$$

### 4.3. Cơ chế Giảm Phương Sai (Variance Reduction) của Random Forest
Một cây quyết định đơn lẻ có độ sâu lớn thường có độ lệch (Bias) thấp nhưng phương sai (Variance) rất cao (dễ bị Overfitting - học vẹt).
Nếu có $B$ cây quyết định độc lập, mỗi cây có phương sai $\sigma^2$ và hệ số tương quan cặp giữa các cây là $\rho$. Phương sai của toàn bộ rừng được tính theo công thức:
$$\text{Var}(\text{Forest}) = \rho \sigma^2 + \frac{1 - \rho}{B} \sigma^2$$
- Nhờ kỹ thuật **Feature Bagging**, các cây bị ép phải học các đặc trưng khác nhau (cây này học `sc`, cây kia học `hemo`), làm hệ số tương quan $\rho$ giảm xuống rất thấp.
- Khi tăng số lượng cây lên $B = 100$, thành phần $\frac{1 - \rho}{B} \sigma^2$ triệt tiêu dần về 0.
- Kết quả: **Random Forest duy trì được độ lệch cực thấp của cây quyết định, đồng thời giảm phương sai xuống mức tối thiểu**, giải thích tại sao mô hình đạt **Accuracy 98.75% và Recall 98.00%** trên tập test mà không hề bị học vẹt.

---

## 5. Cơ Chế Trí Tuệ Nhân Tạo Có Thể Giải Thích (Explainable AI - SHAP)

Trong y tế, mô hình học máy không được phép là một "hộp đen" (Black box). Bác sĩ phải hiểu được **vì sao** mô hình kết luận bệnh nhân này mắc CKD. Dự án sử dụng thuật toán **SHAP (Shapley Additive exPlanations)**.

### 5.1. Nền tảng Lý thuyết Trò chơi Hợp tác (Cooperative Game Theory)
SHAP coi bài toán dự đoán như một "trò chơi", trong đó:
- Các "người chơi" là **24 đặc trưng xét nghiệm** ($x_1, x_2, \dots, x_{24}$).
- "Tiền thưởng" của trò chơi là **kết quả dự đoán độ rủi ro CKD** của mô hình $f(x)$.
- **Giá trị Shapley ($\phi_j$)** đo lường mức độ đóng góp công bằng của đặc trưng thứ $j$ vào quyết định cuối cùng, sau khi đã xét qua tất cả các tổ hợp liên minh đặc trưng có thể có.

Công thức toán học tính giá trị Shapley:
$$\phi_j(x) = \sum_{S \subseteq F \setminus \{j\}} \frac{|S|!(|F| - |S| - 1)!}{|F|!} \left[ f(S \cup \{j\}) - f(S) \right]$$
*Trong đó:*
- $F$ là tập hợp đầy đủ 24 đặc trưng.
- $S$ là một tập hợp con các đặc trưng không chứa đặc trưng $j$.
- $f(S)$ là dự đoán của mô hình khi chỉ có tập đặc trưng $S$.
- $[f(S \cup \{j\}) - f(S)]$ là đóng góp biên (Marginal contribution) của đặc trưng $j$ khi được bổ sung vào liên minh $S$.

### 5.2. Thuật toán Tối ưu hóa TreeExplainer
Việc tính toán giá trị Shapley theo định nghĩa gốc đòi hỏi độ phức tạp theo hàm mũ $\mathcal{O}(2^{|F|}) = 2^{24} \approx 16.7$ triệu phép tính cho mỗi ca chẩn đoán (bất khả thi trong thời gian thực).
Dự án sử dụng module **`shap.TreeExplainer`**, khai thác cấu trúc phân nhánh cây nhị phân của Random Forest để rút ngắn thời gian tính toán xuống độ phức tạp đa thức:
$$\mathcal{O}(T \cdot L \cdot D^2)$$
*Trong đó:* $T = 100$ cây, $L$ là số lá tối đa, $D$ là độ sâu tối đa của cây. Nhờ đó, việc trích xuất 24 giá trị SHAP trên API FastAPI hoàn thành chỉ trong **vài chục mili-giây**.

### 5.3. Tính chất Cộng tính Cục bộ (Additive Local Feature Attribution)
Tại giao diện người dùng [Diagnose.jsx](file:///D:/MchicneLearning/frontend/src/pages/Diagnose.jsx), kết quả chẩn đoán thỏa mãn phương trình phân tích đóng góp tuyệt đối:
$$f(x) = \phi_0 + \sum_{j=1}^{24} \phi_j(x)$$
- $\phi_0$: Giá trị kỳ vọng cơ sở (Tỷ lệ mắc bệnh trung bình trong quần thể mẫu huấn luyện $\sim 62.5\%$).
- $\phi_j(x) > 0$: Chỉ số thứ $j$ kéo nguy cơ mắc bệnh tăng lên (Hiển thị thanh màu đen kèm dấu `+` trên giao diện, ví dụ Creatinine cao $+0.45$).
- $\phi_j(x) < 0$: Chỉ số thứ $j$ kéo nguy cơ mắc bệnh giảm xuống (Yếu tố bảo vệ an toàn, ví dụ Hemoglobin cao $-0.32$).

---

## 6. Tổng Kết & Đối Chiếu Khoa Học

| Thuật toán / Kỹ thuật | Vai trò trong dự án | Cơ chế cốt lõi | Lý do lựa chọn |
| :--- | :--- | :--- | :--- |
| **KNN Imputer** | Tiền xử lý dữ liệu khuyết | Nội suy Euclid có chuẩn hóa trọng số | Giữ nguyên cấu trúc tương quan đa biến, tốt hơn Mean/Median |
| **StandardScaler** | Tiền xử lý thang đo | Chuẩn hóa Z-Score $\mu=0, \sigma=1$ | Triệt tiêu sai số thang đo giữa tế bào máu ($10^4$) và đạm niệu ($10^0$) |
| **KNN Classifier** | Mô hình cơ sở (Baseline) & Mô phỏng UI | Khoảng cách không gian đa chiều + Bỏ phiếu đa số | Trực quan, dễ biểu diễn đồ họa cho sinh viên/bác sĩ quan sát |
| **Random Forest** | Mô hình chẩn đoán chính | Ensemble Bagging 100 cây + Feature Subspace | Giảm phương sai triệt để, kháng nhiễu, Recall đạt **98.00%** |
| **SHAP TreeExplainer** | Trí tuệ Nhân tạo Giải thích (XAI) | Lý thuyết trò chơi liên minh Lloyd Shapley | Minh bạch hóa 24 yếu tố rủi ro cho từng bệnh nhân cụ thể |
