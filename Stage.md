Giai đoạn 1: Thiết kế hệ thống & Khởi tạo (System Design & Setup)
Thiết kế luồng nghiệp vụ: Vẽ sơ đồ tương tác từ lúc bác sĩ nhập thông tin đến khi hệ thống trả kết quả chẩn đoán.

Thiết kế cơ sở dữ liệu: Lên cấu trúc bảng cho SQL Server (hoặc cơ sở dữ liệu quan hệ khác) gồm các bảng chính: Users (Bác sĩ/Admin), Patients (Bệnh nhân), Diagnosis_History (Lịch sử chẩn đoán kèm các thông số sinh tồn).

Khởi tạo dự án: Tạo các repository trên GitHub (tách repo riêng cho Frontend, Backend, và AI API để dễ quản lý).

Setup môi trường: Khởi tạo cấu trúc thư mục cho Python (môi trường ảo venv), Node.js/Go, và React.

Giai đoạn 2: Xử lý dữ liệu y tế (Data Engineering)
Thu thập dữ liệu: Tải bộ dữ liệu "Chronic Kidney Disease" từ UCI Machine Learning Repository (định dạng CSV).

Phân tích dữ liệu khám phá (EDA): Dùng thư viện Pandas và Matplotlib/Seaborn để thống kê độ tuổi trung bình, tỷ lệ nam/nữ, và tỷ lệ mắc bệnh trong tập dữ liệu.

Xử lý Missing Values: Code chức năng điền các giá trị xét nghiệm bị thiếu (sử dụng Mean/Median imputation hoặc KNN Imputer).

Mã hóa dữ liệu (Encoding): Chuyển các giá trị dạng chữ (như "yes", "no", "abnormal") về dạng số (0 và 1).

Chuẩn hóa dữ liệu (Scaling): Đưa các chỉ số có thang đo lớn (như lượng đường trong máu) về cùng tỷ lệ với các chỉ số nhỏ để mô hình không bị thiên lệch (dùng MinMaxScaler hoặc StandardScaler).

Giai đoạn 3: Huấn luyện AI & Giải thích mô hình (Model Development)
Tách dữ liệu: Chia tập dữ liệu thành 80% Train (huấn luyện) và 20% Test (kiểm thử).

Huấn luyện (Training): Code và train 2-3 thuật toán khác nhau bằng Scikit-Learn (ví dụ: Random Forest, K-Nearest Neighbors) để so sánh.

Đánh giá mô hình: Tính toán các chỉ số bắt buộc trong y tế: Accuracy (Độ chính xác), Recall (Tỷ lệ bắt được bệnh), và in ra Ma trận nhầm lẫn (Confusion Matrix).

Tích hợp XAI (AI có thể giải thích): Code thư viện SHAP để tính toán xem biến số nào (ví dụ: Albumin, Huyết áp) ảnh hưởng lớn nhất đến quyết định chẩn đoán.

Lưu mô hình: Xuất mô hình đã train tốt nhất và các file scaler ra định dạng .pkl (sử dụng thư viện joblib hoặc pickle).

Giai đoạn 4: Xây dựng AI Service & Backend API
Viết AI API (Python/FastAPI):

Tạo một REST API Endpoint (VD: /api/predict).

Load file .pkl vào bộ nhớ.

Nhận JSON chứa các chỉ số bệnh nhân, đưa qua file scaler, nạp vào mô hình và trả về kết quả JSON (Mắc bệnh/Không mắc bệnh kèm % độ tin cậy và SHAP values).

Xây dựng Web Backend (Go hoặc Node.js):

Tạo API Đăng nhập/Đăng ký (JWT Auth).

Tạo API Quản lý bệnh nhân (CRUD).

Viết logic kết nối: Khi bác sĩ gọi API tạo chẩn đoán mới, Backend Node.js/Go sẽ gửi dữ liệu sang AI API (Python), nhận kết quả về, lưu vào SQL Server và trả về cho Frontend.

Giai đoạn 5: Phát triển Giao diện (React Frontend)
Dựng Layout & Routing: Setup giao diện bằng React và Tailwind CSS (hoặc thư viện UI tương đương).

Trang Quản lý bệnh nhân: Bảng danh sách bệnh nhân, tính năng tìm kiếm, thêm mới hồ sơ.

Form chẩn đoán: Tạo form nhập liệu ~24 chỉ số xét nghiệm y tế. Bắt buộc validate dữ liệu đầu vào (không cho phép nhập chữ vào trường huyết áp, giới hạn khoảng giá trị hợp lý).

Trang Kết quả & Báo cáo: Hiển thị kết quả AI dự đoán. Render biểu đồ trực quan giải thích quyết định của AI (dựa trên dữ liệu SHAP trả về từ backend).

Giai đoạn 6: Kiểm thử (Testing)
Test AI API: Gửi các ca bệnh giả định (biết trước kết quả) qua Postman để xem mô hình có dự đoán đúng không, API có sập khi gửi thiếu trường dữ liệu không.

Integration Test: Kiểm tra luồng dữ liệu từ React -> Web Backend -> AI API -> Web Backend -> React. Đảm bảo dữ liệu không bị thất thoát hoặc sai lệch type.

Giai đoạn 7: Đóng gói & Triển khai (Deployment)
Đóng gói Docker: Viết Dockerfile độc lập cho 3 cục: React Frontend, Go/Node.js Backend, và Python AI API.

Điều phối Container: Viết file docker-compose.yml để liên kết mạng nội bộ giữa các container này và container CSDL (SQL Server).

Deploy lên Server: Cài đặt môi trường trên server Linux (Ubuntu), kéo code từ GitHub, và chạy Docker Compose.

Cấu hình Mạng: Trỏ domain (ví dụ thông qua Cloudflare DNS) về IP của server, setup Nginx/Caddy làm Reverse Proxy và cài đặt chứng chỉ SSL (HTTPS).

Tự động hóa (Tùy chọn): Setup GitHub Actions để mỗi khi push code lên nhánh main, server tự động build lại Docker image và cập nhật hệ thống (CI/CD).