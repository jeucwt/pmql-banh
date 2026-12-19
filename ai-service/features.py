"""Shared data loading + feature engineering for training and serving."""
import holidays
import numpy as np
import pandas as pd

HORIZON = 7  # forecast up to 7 days ahead: every feature uses data >= 7 days old

FEATURES = [
    "article", "dow", "month", "dayofyear", "is_holiday", "days_to_holiday",
    "lag7", "lag14", "lag21", "lag28", "dow_mean_4w",
    "roll7_mean", "roll28_mean", "roll28_std", "lag364",
]


def load_sales_csv(csv_path: str) -> pd.DataFrame:
    """Read ticket lines with columns date, article, Quantity (extra columns ignored)."""
    df = pd.read_csv(csv_path)
    df = df.loc[:, ~df.columns.str.startswith("Unnamed")]
    df["date"] = pd.to_datetime(df["date"]).dt.normalize()
    df["article"] = df["article"].astype(str).str.strip()
    return df[df["Quantity"] > 0]  # drop refunds/corrections


def to_daily(df: pd.DataFrame, top: int) -> pd.DataFrame:
    """Daily units per article on a full calendar. Days the shop was closed stay NaN."""
    top_articles = df.groupby("article")["Quantity"].sum().nlargest(top).index
    df = df[df["article"].isin(top_articles)]

    open_days = pd.DatetimeIndex(sorted(df["date"].unique()))
    daily = (
        df.groupby(["article", "date"])["Quantity"].sum()
        .unstack("article")
        .reindex(open_days)
        .fillna(0)
    )
    full = daily.reindex(pd.date_range(open_days.min(), open_days.max()))
    long = full.stack(future_stack=True).rename("qty").reset_index()
    long.columns = ["date", "article", "qty"]
    return long


def add_features(d: pd.DataFrame, articles: list[str] | None = None) -> pd.DataFrame:
    d = d.sort_values(["article", "date"]).copy()
    years = range(d.date.dt.year.min(), d.date.dt.year.max() + 2)
    hol_dates = pd.DatetimeIndex(sorted(holidays.France(years=years).keys()))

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
    by = shifted.groupby(d.article)
    d["roll7_mean"] = by.transform(lambda s: s.rolling(7, min_periods=3).mean())
    d["roll28_mean"] = by.transform(lambda s: s.rolling(28, min_periods=7).mean())
    d["roll28_std"] = by.transform(lambda s: s.rolling(28, min_periods=7).std())
    d["lag364"] = g.shift(364)
    d["article"] = pd.Categorical(d["article"], categories=articles or sorted(d.article.unique()))
    return d


def forecast(model, history: pd.DataFrame, articles: list[str], days: int,
             use_baseline: bool = False) -> pd.DataFrame:
    """Predict units per article for the `days` days after the end of `history`.

    use_baseline: return the "same weekday, last 4 weeks" average instead of the
    model (train.py turns this on when the model did not beat it).
    """
    if not 1 <= days <= HORIZON:
        raise ValueError(f"days must be between 1 and {HORIZON}")
    last = history.date.max()
    future_dates = pd.date_range(last + pd.Timedelta(days=1), periods=days)
    future = pd.MultiIndex.from_product([future_dates, articles], names=["date", "article"])
    future = future.to_frame(index=False).assign(qty=np.nan)

    frame = add_features(pd.concat([history, future], ignore_index=True), articles)
    rows = frame[frame.date > last]
    if use_baseline:
        pred = rows.dow_mean_4w.fillna(rows.roll28_mean).fillna(0).values
    else:
        pred = np.clip(model.predict(rows[FEATURES]), 0, None)
    return pd.DataFrame({
        "date": rows.date.dt.strftime("%Y-%m-%d").values,
        "article": rows.article.astype(str).values,
        "qty": np.round(pred, 1),
    })
