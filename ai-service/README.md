# AI dự báo nhu cầu bánh

Service Python dự báo **số bánh bán ra mỗi ngày** (tối đa 7 ngày tới).
Backend Express lấy dự báo này, nhân với `CongThuc`, trừ tồn `Kho` để ra gợi ý nhập nguyên liệu
(trang **Gợi ý nhập hàng (AI)** trong dashboard quản lý).

## Chạy nhanh (Windows, PowerShell)

```powershell
cd ai-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt

# 1. Train (bản demo dùng dữ liệu Kaggle, đặt file vào ai-service/data/)
python train.py --csv "data/Bakery sales.csv"

# 2. Chạy API dự báo ở cổng 8000
uvicorn app:app --port 8000
```

Backend gọi service qua biến `AI_SERVICE_URL` (mặc định `http://localhost:8000`).

## File

| File | Việc |
|---|---|
| `features.py` | Đọc CSV, gộp theo ngày, tạo đặc trưng, hàm `forecast` |
| `train.py` | Train LightGBM, đo độ chính xác, lưu `model/model.joblib` + `model/metrics.json` |
| `app.py` | API FastAPI: `GET /health`, `GET /forecast?days=7` |
| `export_shop_sales.py` | Xuất đơn hàng thật từ MySQL ra `data/shop_sales.csv` để train lại |

## Kết quả demo (Kaggle, 90 ngày cuối 07–09/2022)

| | Sai số trung bình/ngày (MAE) | WAPE |
|---|---|---|
| Trung bình cùng thứ 4 tuần trước | 24.9 cái | 38.8% |
| **LightGBM** | **13.6 cái** | **21.2%** |

Nếu model không thắng được cách trung bình đơn giản (thường gặp khi ít dữ liệu),
`train.py` tự chuyển service sang dùng cách trung bình (`method: baseline_4w`).

## Train lại bằng dữ liệu thật của shop

```powershell
$env:DB_USER="root"; $env:DB_PASSWORD="<mật khẩu>"
python export_shop_sales.py
python train.py --csv data/shop_sales.csv --test-days 14
```

Sản phẩm được ghi bằng `MaBanh`, nên backend tự ghép với bảng `Banh`, không cần sửa `ai-mapping.json`.
