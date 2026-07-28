from sqlmodel import SQLModel, Field, create_engine
from sqlalchemy import Column, JSON



class Dataset(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    filename: str
    uploaded_at: str | None = None
    asset_count: int = 0
    user_count: int = 0
    company_name: str = Field(default="Fidato Services", index=True)


class CompanyReport(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    company_name: str = Field(index=True)
    report_type: str  # 'backup_saas', 'backup_files', 'edr', 'phishing', 'patch', 'monitoring'
    report_date: str | None = None
    data: dict = Field(default_factory=dict, sa_column=Column(JSON))
    dataset_id: int | None = Field(default=None, foreign_key="dataset.id")


class Asset(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    device_name: str
    assigned_user: str | None = None
    device_type: str | None = None
    model: str | None = None
    serial_number: str = Field(unique=True, index=True)
    os: str | None = None
    eol_date: str | None = None
    created_at: str | None = None
    dataset_id: int | None = Field(default=None, foreign_key="dataset.id")


class User(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    first_name: str | None = Field(default=None, nullable=True)
    last_name: str | None = Field(default=None, nullable=True)
    email: str = Field(unique=True, index=True)
    contact_type: str | None = None
    sign_in_allowed: bool = True
    assigned_products: str | None = None
    created_at: str | None = None
    dataset_id: int | None = Field(default=None, foreign_key="dataset.id")


engine = create_engine("sqlite:///fidato.db", connect_args={"timeout": 30})


def create_db():
    from sqlalchemy import Column, JSON
    from sqlmodel import Session, text
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        session.exec(text("PRAGMA journal_mode=WAL"))
        session.commit()

