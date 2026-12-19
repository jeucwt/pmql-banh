"""Train a daily demand-forecast model for bakery products.

Usage:
    python train.py --csv "path/to/Bakery sales.csv" [--top 10] [--test-days 90]

Input: Kaggle "French Bakery Daily Sales" (one row per ticket line:
date, time, ticket_number, article, Quantity, unit_price).

The model predicts how many units of each product will sell on a given day,
up to 7 days ahead (every feature only uses data at least 7 days old), so the
shop can plan production and ingredient purchases a week in advance.

Outputs (in ./model):
    model.joblib   LightGBM model + metadata
    metrics.json   accuracy vs. the simple "same weekday, last 4 weeks" baseline
"""
import argparse
import json
from pathlib import Path

import holidays
import joblib
import lightgbm as lgb
import numpy as np
import pandas as pd

HORIZON = 7  # days ahead we must be able to forecast

FEATURES = [
    "article", "dow", "month", "dayofyear", "is_holiday", "days_to_holiday",
    "lag7", "lag14", "lag21", "lag28", "dow_mean_4w",
    "roll7_mean", "roll28_mean", "roll28_std", "lag364",
]


def load_daily(csv_path: str, top: int) -> pd.DataFrame:
    df = pd.read_csv(csv_path, index_col=0)
    df["date"] = pd.to_datetime(df["date"])
    df = df[df["Quantity"] > 0]  # drop refunds/corrections

    top_articles = (
        df.groupby("article")["Quantity"].sum().nlargest(top).index.tolist()
    )
    df = df[df["article"].isin(top_articles)]

    open_days = pd.DatetimeIndex(sorted(df["date"].unique()))
    daily = (
        df.groupby(["article", "date"])["Quantity"].sum()
        .unstack("article")
        .reindex(open_days)
        .fillna(0)
    )
    # full calendar so lags count real days; closed days stay NaN
    full = daily.reindex(pd.date_range(open_days.min(), open_days.max()))
    long = full.stack(future_stack=True).rename("qty").reset_index()
    long.columns = ["date", "article", "qty"]
    return long


def add_features(d: pd.DataFrame) -> pd.DataFrame:
    d = d.sort_values(["article", "date"]).copy()
    fr = holidays.France(years=range(d.date.dt.year.min(), d.date.dt.year.max() + 2))
    hol_dates = pd.DatetimeIndex(sorted(fr.keys()))

    d["dow"] = d.date.dt.dayofweek
    d["month"] = d.date.dt.month
    d["dayofyear"] = d.date.dt.dayofyear
    d["is_holiday"] = d.date.isin(hol_dates).astype(int)
    idx = hol_dates.searchsorted(d.date)
    nxt = pd.Series(hol_dates[np.minimum(idx, len(hol_dates) - 1)], index=d.index)
    d["days_to_holiday"] = (nxt - d.date).dt.days.clip(0, 30)

    g = d.groupby("article")["qty"]
    for k in (7, 14, 21, 28):
        d[f"lag{k}"] = g.shift(k)
    d["dow_mean_4w"] = d[["lag7", "lag14", "lag21", "lag28"]].mean(axis=1)
    shifted = g.shift(HORIZON)
    d["roll7_mean"] = shifted.groupby(d.article).transform(lambda s: s.rolling(7, min_periods=3).mean())
    d["roll28_mean"] = shifted.groupby(d.article).transform(lambda s: s.rolling(28, min_periods=7).mean())
    d["roll28_std"] = shifted.groupby(d.article).transform(lambda s: s.rolling(28, min_periods=7).std())
    d["lag364"] = g.shift(364)
    d["article"] = d["article"].astype("category")
    return d


def wape(y, p):
    return float(np.abs(y - p).sum() / np.abs(y).sum())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", required=True)
    ap.add_argument("--top", type=int, default=10)
    ap.add_argument("--test-days", type=int, default=90)
    ap.add_argument("--out", default="model")
    a = ap.parse_args()

    d = add_features(load_daily(a.csv, a.top))
    d = d[d.qty.notna() & d.lag28.notna()]  # open days with enough history

    cutoff = d.date.max() - pd.Timedelta(days=a.test_days)
    train, test = d[d.date <= cutoff], d[d.date > cutoff]

    params = dict(
        objective="poisson", learning_rate=0.03, num_leaves=31,
        min_child_samples=20, subsample=0.8, subsample_freq=1,
        colsample_bytree=0.8, n_estimators=800, verbose=-1,
    )
    model = lgb.LGBMRegressor(**params).fit(train[FEATURES], train.qty)
    pred = model.predict(test[FEATURES])
    base = test.dow_mean_4w.values

    per_article = {}
    for art, t in test.assign(pred=pred).groupby("article", observed=True):
        per_article[art] = {
            "avg_daily_sales": round(float(t.qty.mean()), 1),
            "mae_model": round(float(np.abs(t.qty - t.pred).mean()), 2),
            "mae_baseline": round(float(np.abs(t.qty - t.dow_mean_4w).mean()), 2),
        }
    metrics = {
        "train_period": [str(train.date.min().date()), str(cutoff.date())],
        "test_period": [str(test.date.min().date()), str(test.date.max().date())],
        "articles": list(per_article),
        "wape_model": round(wape(test.qty.values, pred), 4),
        "wape_baseline": round(wape(test.qty.values, base), 4),
        "mae_model": round(float(np.abs(test.qty - pred).mean()), 2),
        "mae_baseline": round(float(np.abs(test.qty - base).mean()), 2),
        "per_article": per_article,
    }

    # refit on all data for production use
    final = lgb.LGBMRegressor(**params).fit(d[FEATURES], d.qty)
    out = Path(a.out)
    out.mkdir(exist_ok=True)
    joblib.dump({"model": final, "features": FEATURES, "articles": list(per_article),
                 "horizon": HORIZON}, out / "model.joblib")
    (out / "metrics.json").write_text(json.dumps(metrics, indent=2, ensure_ascii=False))
    print(json.dumps({k: v for k, v in metrics.items() if k != "per_article"}, indent=2))
    print(pd.DataFrame(per_article).T.to_string())


if __name__ == "__main__":
    main()
