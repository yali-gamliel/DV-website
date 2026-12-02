"""Prepare the AI hiring ridgeline; adapted from the approved Python prototype.

Run from any directory. --check validates the committed JSON without rewriting it.
The source CSV is read only. All displayed quantities are derived from it.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.neighbors import KernelDensity

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "data/raw/fig_4.4.16.csv"
OUTPUT = ROOT / "data/processed/ai_hiring_ridgeline.json"
YEARS = list(range(2018, 2026))
VALUE = "relative_ai_hiring_index"
MIN_MONTHS = 11


def summary(sample):
    a = np.asarray(sample, dtype=float)
    return {
        "n": len(a), "mean": float(a.mean()), "median": float(np.median(a)),
        "std": float(a.std(ddof=1)),
        "q1": float(np.quantile(a, .25)), "q3": float(np.quantile(a, .75)),
        "min": float(a.min()), "max": float(a.max()),
        "positive_count": int((a > 0).sum()),
        "positive_share": float((a > 0).mean()),
    }


def density(sample, grid, bandwidth):
    model = KernelDensity(kernel="gaussian", bandwidth=bandwidth)
    model.fit(np.asarray(sample).reshape(-1, 1))
    return np.exp(model.score_samples(grid.reshape(-1, 1)))


def prepare():
    raw_bytes = SOURCE.read_bytes()
    raw = pd.read_csv(SOURCE)
    if list(raw.columns) != ["date", "country", VALUE]:
        raise ValueError("Unexpected CSV columns")
    data = raw.copy()
    data["country"] = (data.country.astype("string").str.normalize("NFKC")
                       .str.strip().str.replace(r"\s+", " ", regex=True).replace("", pd.NA))
    data["date"] = pd.to_datetime(data.date, format="%m/%d/%y", errors="coerce")
    data[VALUE] = pd.to_numeric(data[VALUE], errors="coerce").replace([np.inf, -np.inf], np.nan)
    missing = {c: int(data[c].isna().sum()) for c in data.columns}
    valid_keys = data.dropna(subset=["country", "date"]).copy()
    valid_keys["period"] = valid_keys.date.dt.to_period("M")
    source_countries = sorted(valid_keys.country.unique().tolist())
    periods = pd.period_range(f"{YEARS[0]}-01", f"{YEARS[-1]}-12", freq="M")
    expected_keys = pd.MultiIndex.from_product([source_countries, periods], names=["country", "period"])
    present_keys = pd.MultiIndex.from_frame(valid_keys[["country", "period"]].drop_duplicates())
    absent_keys = expected_keys.difference(present_keys)
    clean = data.drop_duplicates().dropna().copy()
    clean["year"] = clean.date.dt.year
    clean["month"] = clean.date.dt.month
    if not clean.year.isin(YEARS).all():
        raise ValueError("Unexpected year outside the approved observation window")
    if clean.duplicated(["country", "year", "month"]).any():
        raise ValueError("Conflicting country-month observations")
    annual = clean.groupby(["country", "year"], as_index=False).agg(
        value=(VALUE, "mean"), months_available=("month", "nunique"))
    eligible = annual[annual.months_available >= MIN_MONTHS]
    counts = eligible.groupby("country").year.nunique()
    countries = sorted(counts[counts == len(YEARS)].index.tolist())
    panel = annual[annual.country.isin(countries)].copy()
    excluded = sorted(set(source_countries) - set(countries))
    if len(countries) < 2:
        raise ValueError("Not enough countries for a balanced panel")
    values = panel.value.to_numpy()
    pooled_std = float(values.std(ddof=1))
    bandwidth = pooled_std * len(countries) ** (-1 / 5)
    if not np.isfinite(bandwidth) or bandwidth <= 0:
        raise ValueError("Invalid bandwidth")
    grid = np.linspace(values.min() - 3 * bandwidth, values.max() + 3 * bandwidth, 500)
    rows = []
    sensitivity = []
    for year in YEARS:
        sample = panel.loc[panel.year == year, "value"].to_numpy()
        stats = summary(sample)
        kde = density(sample, grid, bandwidth)
        rows.append({"year": year, "stats": stats, "density": np.column_stack([grid, kde]).tolist()})
        all_stats = summary(annual.loc[annual.year == year, "value"])
        sensitivity.append({
            "year": year, "including_excluded": all_stats,
            "mean_change": all_stats["mean"] - stats["mean"],
            "median_change": all_stats["median"] - stats["median"],
            "positive_share_change": all_stats["positive_share"] - stats["positive_share"],
            "mode_by_bandwidth_multiplier": {
                str(m): float(grid[np.argmax(density(sample, grid, bandwidth * m))])
                for m in [.75, 1.0, 1.25]
            },
        })
    coverage = {
        "raw_rows": len(raw), "raw_columns": len(raw.columns),
        "source_countries": len(source_countries),
        "monthly_periods": int(valid_keys.period.nunique()),
        "date_min": str(valid_keys.date.min().date()), "date_max": str(valid_keys.date.max().date()),
        "exact_duplicates": int(raw.duplicated().sum()), "invalid_counts": missing,
        "valid_monthly_rows": len(clean),
        "absent_country_months": [{"country": c, "month": str(p)} for c, p in absent_keys],
        "annual_rows_before_filter": len(annual), "annual_rows_retained": len(panel),
        "minimum_months_required": MIN_MONTHS, "excluded_countries": excluded,
        "incomplete_country_years": annual.loc[annual.months_available < 12,
                                               ["country", "year", "months_available"]].to_dict("records"),
        "retained_months_min": int(panel.months_available.min()),
        "retained_months_max": int(panel.months_available.max()),
    }
    result = {
        "schema_version": 1,
        "metadata": {
            "title": "The Changing Landscape of AI Hiring",
            "source": "Stanford AI Index 2026 / LinkedIn, Figure 4.4.16",
            "source_file": "data/raw/fig_4.4.16.csv",
            "source_sha256": hashlib.sha256(raw_bytes).hexdigest(),
            "source_url": "https://hai.stanford.edu/assets/files/ai_index_report_2026_chapter_4_economy.pdf#page=43",
            "methodology_url": "https://oecd.ai/en/linkedin",
            "interpretation_status": "Relative AI talent hiring versus overall hiring verified; exact CSV transformation and smoothing window unconfirmed.",
            "aggregation": "Arithmetic mean of available monthly index values; not an independently calculated annual growth rate.",
            "weighting": "Equal country weights in a balanced panel; not a world estimate.",
            "kernel": "gaussian", "bandwidth": bandwidth,
            "bandwidth_rule": "pooled sample standard deviation * n_countries ** (-1/5)",
            "pooled_std": pooled_std, "grid_points": len(grid),
            "grid_padding_bandwidths": 3, "std_ddof": 1,
            "quartiles": "Linear interpolation (NumPy default)",
            "domain": [float(grid[0]), float(grid[-1])],
            "max_density": max(max(p[1] for p in r["density"]) for r in rows),
        },
        "countries": countries, "years": rows,
        "country_values": panel.sort_values(["country", "year"]).to_dict("records"),
        "coverage": coverage, "sensitivity": sensitivity,
    }
    # Independent rounded checkpoints supplied with the approved analysis.
    expected = [
        (.066, .045, .079, 89), (.039, .030, .059, 73),
        (.047, .042, .073, 78), (-.011, -.013, .069, 40),
        (-.069, -.059, .053, 4), (-.051, -.047, .043, 11),
        (.087, .083, .056, 96), (.084, .080, .048, 98),
    ]
    assert raw.shape == (4415, 3) and len(source_countries) == 46
    assert len(periods) == 96 and len(absent_keys) == 1
    assert missing == {"date": 0, "country": 0, VALUE: 3}
    assert coverage["exact_duplicates"] == 0 and len(clean) == 4412
    assert len(annual) == 368 and len(panel) == 360 and len(countries) == 45
    assert panel.months_available.eq(12).all()
    assert abs(bandwidth - .0387) < .00005
    for row, (mean, median, std, positive) in zip(rows, expected):
        s = row["stats"]
        assert all(abs(s[k] - e) <= .0005 for k, e in
                   [("mean", mean), ("median", median), ("std", std)])
        assert round(s["positive_share"] * 100) == positive
        # A padded grid captures essentially all density; do not normalize it.
        area = np.trapezoid([p[1] for p in row["density"]], grid)
        assert .999 < area <= 1.00001
        assert np.isfinite(row["density"]).all()
    assert SOURCE.read_bytes() == raw_bytes
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check JSON matches a fresh computation")
    args = parser.parse_args()
    result = prepare()
    # Sufficient precision for display and numerical checks, stable small output.
    def rounded(obj):
        if isinstance(obj, float):
            return round(obj, 10)
        if isinstance(obj, dict):
            return {k: rounded(v) for k, v in obj.items()}
        if isinstance(obj, list):
            return [rounded(v) for v in obj]
        return obj
    serialized = json.dumps(rounded(result), ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n"
    if args.check:
        assert json.loads(OUTPUT.read_text(encoding="utf-8")) == json.loads(serialized), "Processed JSON is stale"
    else:
        OUTPUT.write_text(serialized, encoding="utf-8", newline="\n")
    print(json.dumps(result["coverage"], indent=2))
    print("Bandwidth:", result["metadata"]["bandwidth"])
    for row in result["years"]:
        s = row["stats"]
        print(f'{row["year"]}: mean={s["mean"]:.6f}, median={s["median"]:.6f}, std={s["std"]:.6f}, positive={s["positive_count"]}/{s["n"]}')
    print("Validation passed; JSON", "verified" if args.check else "written")


if __name__ == "__main__":
    main()
