"""Build the May 2026 global interaction and activity-family chart data."""

import argparse
import csv
import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[1]
SOURCE = DATA / "raw/anthropic/aei_claude_ai_2026-06-26.csv"
OUTPUT = DATA / "processed/anthropic_usage_summary.json"
DETAIL = DATA / "processed/anthropic_activity_patterns.json"
GROUPS = {
    "automation": ("directive", "feedback_loop"),
    "augmentation": ("task_iteration", "learning", "validation"),
}
MODES = ("automation", "usage", "augmentation")


def read_metrics():
    nodes = {}
    with SOURCE.open(encoding="utf-8-sig", newline="") as stream:
        rows = csv.reader(stream)
        header = next(rows)
        for row in rows:
            if row[:4] != ["2026-05-01", "2026-06-01", "GLOBAL", "global"]:
                continue
            if row[4:6] not in (["overall", "0"], ["onet", "3"], ["onet", "2"], ["onet", "1"]):
                continue
            record = dict(zip(header, row, strict=True))
            metric = record["metric_id"]
            if metric != "pct" and not metric.startswith("collaboration_"):
                continue
            key = record["node_external_id"]
            node = nodes.setdefault(key, {"name": record["node_name"]})
            value = float(record["value"])
            if node["name"] != record["node_name"] or metric in node or not 0 <= value <= 100:
                raise ValueError(f"Invalid or duplicate metric: {key} {metric}")
            node[metric] = value
    return nodes.pop("-"), nodes


def activity_patterns(hierarchy, nodes):
    result = {}

    def visit(activity):
        key = activity["id"]
        node = nodes[key]
        if key in result or node["pct"] != activity["prevalence"]:
            raise ValueError(f"Unexpected activity: {key}")
        values = {}
        for group, members in GROUPS.items():
            rate = node.get(f"collaboration_bucket_{group}_pct")
            if rate != activity[group]:
                raise ValueError(f"Rate mismatch: {key}")
            raw = {p: node[f"collaboration_{p}_pct"] for p in members}
            if rate is None:
                continue
            base = sum(raw.values())
            if not base and rate:
                raise ValueError(f"Missing pattern weights: {key}")
            for pattern, value in raw.items():
                values[pattern] = rate * value / base if base else 0
        result[key] = values if len(values) == 5 else None
        for child in activity["children"]:
            visit(child)

    for family in hierarchy:
        visit(family)
    if set(result) != set(nodes) or len(result) != 964 or list(result.values()).count(None) != 5:
        raise ValueError("Unexpected May activity coverage")
    return result


def build():
    overall, nodes = read_metrics()
    rates = {g: overall[f"collaboration_bucket_{g}_pct"] for g in GROUPS}
    raw = {p: overall[f"collaboration_{p}_pct"] for group in GROUPS.values() for p in group}
    patterns = {}
    for group, members in GROUPS.items():
        base = sum(raw[p] for p in members)
        for p in members:
            patterns[p] = rates[group] * raw[p] / base

    hierarchy = json.loads((DATA / "processed/anthropic_activity_hierarchy.json").read_text("utf-8"))
    details = activity_patterns(hierarchy, nodes)
    families = []
    for family in hierarchy:
        node = nodes[family["id"]]
        weights = {"usage": node["pct"]}
        for group, members in GROUPS.items():
            if node[f"collaboration_bucket_{group}_pct"] != family[group]:
                raise ValueError(f"Rate mismatch: {family['id']}")
            weights[group] = node["pct"] * sum(node[f"collaboration_{p}_pct"] for p in members) / 100
        if node["pct"] != family["prevalence"] or node["name"] != family["name"]:
            raise ValueError(f"Family mismatch: {family['id']}")
        families.append({"id": family["id"], "name": node["name"], "shares": weights})

    totals = {m: sum(f["shares"][m] for f in families) for m in MODES}
    for f in families:
        f["shares"] = {m: 100 * f["shares"][m] / totals[m] for m in MODES}
    families.sort(key=lambda f: f["shares"]["automation"], reverse=True)
    combined = {}
    for mode in MODES:
        ranked = sorted(families, key=lambda f: f["shares"][mode], reverse=True)
        combined[mode] = sum(f["shares"][mode] for f in ranked[:3])
    unclassified = overall["collaboration_none_pct"]
    if (list(rates.values()) != [48.62, 51.38] or unclassified != 2.61
            or [round(v, 2) for v in patterns.values()] != [32.22, 16.40, 31.22, 16.99, 3.16]
            or round(totals["usage"], 2) != 98.78
            or [round(v, 2) for v in combined.values()] != [51.73, 49.12, 51.77]):
        raise ValueError("Unexpected May 2026 chart totals")
    return {
        "source": SOURCE.name, "month": "2026-05", "geography": "Global",
        "platform": "Claude Chat and Cowork",
        "overall": {"rates": rates, "rawPatterns": raw, "patterns": patterns,
                    "unclassified": unclassified},
        "reportedUsageSum": round(totals["usage"], 2),
        "topThreeShares": combined, "families": families,
    }, details


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--update", action="store_true", help="Refresh changed chart outputs")
    args = parser.parse_args()
    summary, details = build()
    pending = {}
    for path, data in [(OUTPUT, summary), (DETAIL, details)]:
        content = json.dumps(data, indent=2, ensure_ascii=False, allow_nan=False) + "\n"
        if path.exists():
            if path.read_text("utf-8") == content:
                continue
            if not args.update:
                raise FileExistsError(f"Review changes before updating {path.name}")
        pending[path] = content
    for path, content in pending.items():
        path.write_text(content, encoding="utf-8", newline="\n")
        print("Generated", path.name)
    print("Activity coverage:", len(details), "Unavailable:", list(details.values()).count(None))
    print("Top three:", summary["topThreeShares"])
