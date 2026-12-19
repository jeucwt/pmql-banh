"""Export the shop's own online sales from MySQL to a CSV that train.py reads.

Usage (Windows PowerShell):
    $env:DB_USER="root"; $env:DB_PASSWORD="..."; python export_shop_sales.py
    python train.py --csv data/shop_sales.csv --test-days 14

Each product is written as its MaBanh (e.g. "5"), so the backend links it to
Banh automatically without editing ai-mapping.json.
Cancelled orders (DaHuy) are left out.
"""
import csv
import os
from pathlib import Path

import pymysql

SQL = """
SELECT DATE(dh.NgayDat) AS date, CAST(ct.MaBanh AS CHAR) AS article, SUM(ct.SoLuong) AS Quantity
FROM DonHang dh
JOIN ChiTietDH ct ON ct.MaDH = dh.MaDH
WHERE dh.TrangThai <> 'DaHuy'
GROUP BY DATE(dh.NgayDat), ct.MaBanh
ORDER BY date
"""


def main():
    conn = pymysql.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3307")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "BakeryDB"),
    )
    with conn, conn.cursor() as cur:
        cur.execute(SQL)
        rows = cur.fetchall()

    out = Path(__file__).parent / "data" / "shop_sales.csv"
    out.parent.mkdir(exist_ok=True)
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["date", "article", "Quantity"])
        w.writerows(rows)
    days = len({r[0] for r in rows})
    print(f"Wrote {len(rows)} rows ({days} days with sales) to {out}")
    if days < 60:
        print("Warning: under 60 days of sales. The model will not be reliable yet.")


if __name__ == "__main__":
    main()
