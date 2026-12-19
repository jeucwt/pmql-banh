# AI dự báo nhu cầu bánh (demo)

Mô hình dự đoán **số bánh bán ra mỗi ngày** cho từng loại bánh, xa nhất 7 ngày tới.
Từ số bánh dự báo, nhân với định lượng trong `CongThuc` rồi trừ tồn trong `Kho` để ra gợi ý nhập nguyên liệu.

## Chạy

```bash
cd ai-service
pip install -r requirements.txt
# tải "Bakery sales.csv" (Kaggle French Bakery Daily Sales) vào ai-service/data/
python train.py --csv "data/Bakery sales.csv"
```

Kết quả nằm trong `model/`: `model.joblib` (mô hình) và `metrics.json` (độ chính xác).

## Cách hoạt động

- Gộp từng dòng hóa đơn thành số lượng bán/ngày cho 10 loại bánh bán chạy nhất.
- Đặc trưng: thứ trong tuần, tháng, ngày lễ Pháp, số ngày tới ngày lễ gần nhất,
  doanh số cùng thứ 1–4 tuần trước, trung bình 7/28 ngày (tính đến 7 ngày trước), cùng kỳ năm trước.
  Mọi đặc trưng chỉ dùng dữ liệu cũ hơn 7 ngày, nên dự báo được trước cả tuần.
- Mô hình: LightGBM (objective Poisson), một mô hình chung cho mọi loại bánh.
- Kiểm tra: train đến 2022-07-02, thử trên 90 ngày cuối (07/2022 – 09/2022), so với cách đơn giản
  "trung bình cùng thứ của 4 tuần trước".

## Kết quả (90 ngày cuối)

| | Sai số trung bình/ngày (MAE) | WAPE |
|---|---|---|
| Trung bình cùng thứ 4 tuần | 24.9 cái | 38.8% |
| **LightGBM** | **13.6 cái** | **21.2%** |

Chưa dùng thời tiết (Open-Meteo) vì chưa rõ tiệm trong bộ dữ liệu ở thành phố nào.
