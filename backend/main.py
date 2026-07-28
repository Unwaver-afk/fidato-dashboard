import threading
import asyncio
from datetime import datetime

from fastapi import FastAPI, UploadFile, HTTPException, Request, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlmodel import Session, select, text

from models import Asset, User, Dataset, CompanyReport, engine, create_db
from ingestion import parse_excel, parse_pdf, parse_json, clean_and_normalize


app = FastAPI(title="Fidato Dashboard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class QueryBody(BaseModel):
    question: str


def _pull_ollama_models():
    import os, httpx
    base = os.getenv("OLLAMA_URL", "http://localhost:11434")
    for name in ["mistral", "nomic-embed-text"]:
        try:
            httpx.post(f"{base}/api/pull", json={"name": name}, timeout=600)
        except Exception:
            pass


@app.on_event("startup")
def startup():
    create_db()
    threading.Thread(target=_pull_ollama_models, daemon=True).start()


PARSERS = {".xlsx": parse_excel, ".xls": parse_excel, ".pdf": parse_pdf, ".json": parse_json}


CANCELLED_JOBS = set()

class CancelJobRequest(BaseModel):
    job_id: str

@app.post("/api/cancel-job")
def cancel_job(req: CancelJobRequest):
    CANCELLED_JOBS.add(req.job_id)
    return {"ok": True}

@app.post("/api/ingest")
async def ingest(
    request: Request,
    job_id: str = Form(""),
    company_name: str = Form(""),
    file: UploadFile = File(...)
):
    ext = "." + file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    parser = PARSERS.get(ext)
    if not parser:
        raise HTTPException(400, f"Unsupported file type: {ext}")
    file_bytes = await file.read()
    if ext == ".pdf":
        raw = parser(file_bytes, filename=file.filename)
    else:
        raw = parser(file_bytes)
    cleaned = clean_and_normalize(raw)
    warnings: list[str] = []

    final_company = company_name or cleaned.get("company_name") or "Fidato Services"
    cleaned["company_name"] = final_company

    with Session(engine) as session:
        # Create a dataset record for this upload
        ds = Dataset(
            filename=file.filename,
            uploaded_at=datetime.utcnow().isoformat(),
            asset_count=0,
            user_count=0,
            company_name=final_company
        )
        session.add(ds)
        session.flush()  # get ds.id

        # Insert reports if any
        reports = cleaned.get("reports", {})
        if reports:
            for rtype, rdata in reports.items():
                if rdata:
                    rep = CompanyReport(
                        company_name=final_company,
                        report_type=rtype,
                        report_date=datetime.utcnow().strftime("%Y-%m-%d"),
                        data=rdata,
                        dataset_id=ds.id
                    )
                    session.add(rep)

        asset_count = 0
        for i, a in enumerate(cleaned["assets"]):
            if i % 25 == 0:
                await asyncio.sleep(0.01)
                if (job_id and job_id in CANCELLED_JOBS) or await request.is_disconnected():
                    session.rollback()
                    if job_id in CANCELLED_JOBS:
                        CANCELLED_JOBS.remove(job_id)
                    return {"status": "cancelled"}
            if not a.get("serial_number"):
                warnings.append(f"Skipped asset missing serial_number: {a.get('device_name', '?')}")
                continue
            existing = session.exec(select(Asset).where(Asset.serial_number == a["serial_number"])).first()
            if existing:
                for k, v in a.items():
                    if k != "id":
                        setattr(existing, k, v)
                existing.dataset_id = ds.id
            else:
                session.add(Asset(**{k: v for k, v in a.items() if k != "id"}, dataset_id=ds.id))
            asset_count += 1

        user_count = 0
        for i, u in enumerate(cleaned["users"]):
            if i % 25 == 0:
                await asyncio.sleep(0.01)
                if (job_id and job_id in CANCELLED_JOBS) or await request.is_disconnected():
                    session.rollback()
                    if job_id in CANCELLED_JOBS:
                        CANCELLED_JOBS.remove(job_id)
                    return {"status": "cancelled"}
            if not u.get("email"):
                warnings.append(f"Skipped user missing email: {u.get('first_name', '?')}")
                continue
            existing = session.exec(select(User).where(User.email == u["email"])).first()
            if existing:
                for k, v in u.items():
                    if k != "id":
                        setattr(existing, k, v)
                existing.dataset_id = ds.id
            else:
                session.add(User(**{k: v for k, v in u.items() if k != "id"}, dataset_id=ds.id))
            user_count += 1

        ds.asset_count = asset_count
        ds.user_count = user_count
        try:
            if (job_id and job_id in CANCELLED_JOBS) or await request.is_disconnected():
                session.rollback()
                if job_id in CANCELLED_JOBS:
                    CANCELLED_JOBS.remove(job_id)
                return {"status": "cancelled"}
            session.commit()
            session.refresh(ds)
        except Exception as e:
            session.rollback()
            raise HTTPException(status_code=500, detail=str(e))
        ds_id = ds.id
        ds_asset_count = ds.asset_count
        ds_user_count = ds.user_count


    # Clear analysis cache so new data is reflected
    try:
        from analysis import _cache
        _cache["result"] = None
        _cache["ts"] = 0.0
    except Exception:
        pass

    try:
        from rag.engine import ingest_to_rag
        def check_cancelled():
            return job_id and job_id in CANCELLED_JOBS
        
        success = await ingest_to_rag(cleaned, check_cancelled)
        if not success:
            with Session(engine) as cleanup_session:
                ds_to_del = cleanup_session.get(Dataset, ds_id)
                if ds_to_del:
                    cleanup_session.exec(text(f"DELETE FROM asset WHERE dataset_id = {ds_id}"))
                    cleanup_session.exec(text(f"DELETE FROM user WHERE dataset_id = {ds_id}"))
                    cleanup_session.delete(ds_to_del)
                    cleanup_session.commit()
            if job_id in CANCELLED_JOBS:
                CANCELLED_JOBS.remove(job_id)
            return {"status": "cancelled"}
    except Exception as e:
        warnings.append(f"RAG ingestion skipped: {e}")

    return {
        "dataset_id": ds_id,
        "assets_added": ds_asset_count,
        "users_added": ds_user_count,
        "warnings": warnings,
        "company_name": final_company,
    }


# ──────────────────── Dataset Management ────────────────────

@app.get("/api/datasets")
def get_datasets():
    with Session(engine) as session:
        return [d.model_dump() for d in session.exec(select(Dataset)).all()]


@app.get("/api/companies")
def get_companies():
    with Session(engine) as session:
        results = session.exec(select(Dataset.company_name).distinct()).all()
        if not results:
            results = ["Fidato Services"]
        return sorted(list(set(results)))



@app.delete("/api/datasets/{dataset_id}")
def delete_dataset(dataset_id: int):
    with Session(engine) as session:
        ds = session.get(Dataset, dataset_id)
        if not ds:
            raise HTTPException(404, "Dataset not found")
        # Delete all assets and users belonging to this dataset
        for asset in session.exec(select(Asset).where(Asset.dataset_id == dataset_id)).all():
            session.delete(asset)
        for user in session.exec(select(User).where(User.dataset_id == dataset_id)).all():
            session.delete(user)
        # Delete all company reports belonging to this dataset
        for rep in session.exec(select(CompanyReport).where(CompanyReport.dataset_id == dataset_id)).all():
            session.delete(rep)
        session.delete(ds)
        session.commit()
    # Clear analysis cache
    try:
        from analysis import _cache
        _cache["result"] = None
        _cache["ts"] = 0.0
    except Exception:
        pass
    return {"ok": True}


@app.delete("/api/assets/{asset_id}")
def delete_asset(asset_id: int):
    with Session(engine) as session:
        asset = session.get(Asset, asset_id)
        if not asset:
            raise HTTPException(404, "Asset not found")
        session.delete(asset)
        session.commit()
    try:
        from analysis import _cache
        _cache["result"] = None
        _cache["ts"] = 0.0
    except Exception:
        pass
    return {"ok": True}


@app.delete("/api/users/{user_id}")
def delete_user(user_id: int):
    with Session(engine) as session:
        user = session.get(User, user_id)
        if not user:
            raise HTTPException(404, "User not found")
        session.delete(user)
        session.commit()
    try:
        from analysis import _cache
        _cache["result"] = None
        _cache["ts"] = 0.0
    except Exception:
        pass
    return {"ok": True}


# ──────────────────── Existing Endpoints ────────────────────

@app.get("/api/assets")
def get_assets(company: str | None = None):
    with Session(engine) as session:
        if company:
            stmt = select(Asset).join(Dataset).where(Dataset.company_name == company)
            return [a.model_dump() for a in session.exec(stmt).all()]
        return [a.model_dump() for a in session.exec(select(Asset)).all()]


@app.get("/api/users")
def get_users(company: str | None = None):
    with Session(engine) as session:
        if company:
            stmt = select(User).join(Dataset).where(Dataset.company_name == company)
            return [u.model_dump() for u in session.exec(stmt).all()]
        return [u.model_dump() for u in session.exec(select(User)).all()]


@app.get("/api/analysis")
def get_analysis(company: str | None = None):
    from analysis import run_analysis
    return run_analysis(company)



@app.post("/api/query")
def query_endpoint(body: QueryBody):
    from rag.engine import query_rag
    return query_rag(body.question)
