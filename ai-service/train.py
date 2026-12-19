"""Train the daily demand-forecast model.

Usage:
    python train.py --csv "data/Bakery sales.csv" [--top 10] [--test-days 90]

The CSV needs one row per sold line with at least: date, article, Quantity
(Kaggle "French Bakery Daily Sales" has this shape; export_shop_sales.sql
produces the same shape from the shop's own MySQL database).

Outputs (in ./model):
    model.joblib   LightGBM model + recent sales history used to forecast
    metrics.json   accuracy vs. the simple "same weekday, last 4 weeks" baseline
"""
import argparse
import json
from pathlib import Path

import joblib
import lightgbm as lgb
import numpy as np
import pandas as pd

from features import FEATURES, HORIZON, add_features, load_sales_csv, to_daily

PARAMS = dict(
    objective="poisson", learning_rate=0.03, num_leaves=31,
    min_child_samples=20, subsample=0.8, subsample_freq=1,
    colsample_bytree=0.8, n_estimators=800, verbose=-1,
)


def wape(y, p):
    return float(np.abs(y - p).sum() / np.abs(y).sum())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", required=True)
    ap.add_argument("--top", type=int, default=10, help="number of best-selling products to model")
    ap.add_argument("--test-days", type=int, default=90, help="last N days kept aside to measure accuracy")
    ap.add_argument("--out", default="model")
    a = ap.parse_args()

    daily = to_daily(load_sales_csv(a.csv), a.top)
    articles = sorted(daily.article.unique())
    d = add_features(daily, articles)
    d = d[d.qty.notna() & d.lag28.notna()]  # open days with enough history
    if d.empty:
        raise SystemExit("Not enough history: need at least ~5 weeks of sales.")

    cutoff = d.date.max() - pd.Timedelta(days=a.test_days)
    train, test = d[d.date <= cutoff], d[d.date > cutoff]

    model = lgb.LGBMRegressor(**PARAMS).fit(train[FEATURES], train.qty)
    pred = model.predict(test[FEATURES])
    base = test.dow_mean_4w.values

    per_article = {}
    for art, t in test.assign(pred=pred).groupby("article", observed=True):
        per_article[str(art)] = {
            "avg_daily_sales": round(float(t.qty.mean()), 1),
            "mae_model": round(float(np.abs(t.qty - t.pred).mean()), 2),
            "mae_baseline": round(float(np.abs(t.qty - t.dow_mean_4w).mean()), 2),
        }
    metrics = {
        "train_period": [str(train.date.min().date()), str(cutoff.date())],
        "test_period": [str(test.date.min().date()), str(test.date.max().date())],
        "articles": articles,
        "wape_model": round(wape(test.qty.values, pred), 4),
        "wape_baseline": round(wape(test.qty.values, base), 4),
        "mae_model": round(float(np.abs(test.qty - pred).mean()), 2),
        "mae_baseline": round(float(np.abs(test.qty - base).mean()), 2),
        "per_article": per_article,
    }
    # Little data (e.g. a new shop): if the model is not better than the simple
    # average, serve the simple average instead.
    metrics["use_baseline"] = metrics["wape_model"] >= metrics["wape_baseline"]

    # refit on all data for production use
    final = lgb.LGBMRegressor(**PARAMS).fit(d[FEATURES], d.qty)
    history = daily[daily.date > daily.date.max() - pd.Timedelta(days=400)]
    out = Path(a.out)
    out.mkdir(exist_ok=True)
    joblib.dump({
        "model": final, "articles": articles, "horizon": HORIZON,
        "history": history.reset_index(drop=True), "metrics": metrics,
        "use_baseline": metrics["use_baseline"],
    }, out / "model.joblib")
    (out / "metrics.json").write_text(json.dumps(metrics, indent=2, ensure_ascii=False))
    print(json.dumps({k: v for k, v in metrics.items() if k not in ("per_article", "articles")}, indent=2))
    if metrics["use_baseline"]:
        print("Model did not beat the simple average: the service will use the simple average.")
    print(pd.DataFrame(per_article).T.to_string())


if __name__ == "__main__":
    main()
