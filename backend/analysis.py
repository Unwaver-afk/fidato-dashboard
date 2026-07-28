from datetime import date, datetime
import time
import pandas as pd
from sklearn.ensemble import IsolationForest
from sqlmodel import Session, select
from models import engine, Asset, User, Dataset, CompanyReport

RISK_HIGH, RISK_MED, CACHE_TTL = 180, 365, 300
_cache = {}  # {company_name: {"result": result, "ts": timestamp}}


def _load(company_name: str | None = None):
    with Session(engine) as s:
        if company_name:
            assets = s.exec(select(Asset).join(Dataset).where(Dataset.company_name == company_name)).all()
            users = s.exec(select(User).join(Dataset).where(Dataset.company_name == company_name)).all()
        else:
            assets = s.exec(select(Asset)).all()
            users = s.exec(select(User)).all()
        return (pd.DataFrame([a.model_dump() for a in assets]),
                pd.DataFrame([u.model_dump() for u in users]))


def _eol_risk(df: pd.DataFrame) -> pd.DataFrame:
    today = date.today()

    def days(s):
        for fmt in ("%Y-%m-%d", "%b %d, %Y", "%m/%d/%Y"):
            try:
                return (datetime.strptime(str(s), fmt).date() - today).days
            except Exception:
                pass
        return None

    df = df.copy()
    df["days_until_eol"] = df["eol_date"].map(days)
    df["risk"] = df["days_until_eol"].map(
        lambda d: "unknown" if d is None else ("high" if d < RISK_HIGH else ("medium" if d < RISK_MED else "low"))
    )
    return df


def _anomalies(df: pd.DataFrame) -> list:
    if len(df) < 5:
        return []
    feat = pd.get_dummies(df[["sign_in_allowed", "assigned_products"]].fillna("none").astype(str))
    flags = IsolationForest(contamination=0.1, random_state=42).fit_predict(feat)
    return [{"email": r.email, "reason": "Anomalous access pattern detected"}
            for r, f in zip(df.itertuples(), flags) if f == -1]


def run_analysis(company_name: str | None = None) -> dict:
    now = time.time()
    cache_key = company_name or "__all__"
    if cache_key in _cache and now - _cache[cache_key]["ts"] < CACHE_TTL:
        return _cache[cache_key]["result"]

    assets, users = _load(company_name)
    if assets.empty and users.empty:
        return {"error": "No data ingested yet"}
    assets = _eol_risk(assets)
    r_vc = assets["risk"].value_counts().to_dict() if not assets.empty else {}
    hr_df = assets[assets["risk"] == "high"][["device_name", "assigned_user", "eol_date", "days_until_eol"]].copy() if not assets.empty else pd.DataFrame()
    hr = []
    for _, row in hr_df.iterrows():
        d = row.to_dict()
        d["days_until_eol"] = int(d["days_until_eol"]) if pd.notna(d.get("days_until_eol")) else None
        hr.append(d)

    # Load company reports if any
    reports_dict = {}
    with Session(engine) as s:
        if company_name:
            reports = s.exec(select(CompanyReport).where(CompanyReport.company_name == company_name)).all()
            for r in reports:
                reports_dict[r.report_type] = r.data

    result = {
        "assets": {
            "total": len(assets),
            "by_type": assets["device_type"].value_counts().to_dict() if not assets.empty else {},
            "by_os": assets["os"].value_counts().to_dict() if not assets.empty else {},
            "eol_risk_counts": r_vc,
            "high_risk_assets": hr
        },
        "users": {
            "total": len(users),
            "active": int((users["sign_in_allowed"] == True).sum()) if not users.empty else 0,
            "inactive": int((users["sign_in_allowed"] == False).sum()) if not users.empty else 0,
            "by_product": users["assigned_products"].value_counts().to_dict() if not users.empty else {}
        },
        "anomalies": _anomalies(users),
        "backup_utilization": None,
        "reports": reports_dict
    }
    _cache[cache_key] = {"result": result, "ts": now}
    return result

