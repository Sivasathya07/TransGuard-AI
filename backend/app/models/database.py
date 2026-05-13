from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Boolean, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
from app.core.config import settings

_connect_args = {"check_same_thread": False} if settings.DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(settings.DATABASE_URL, connect_args=_connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class Admin(Base):
    __tablename__ = "admins"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role = Column(String, default="admin")  # admin | operator | viewer
    full_name = Column(String, nullable=True)
    totp_secret = Column(String, nullable=True)
    is_2fa_enabled = Column(Boolean, default=False)

class Transformer(Base):
    __tablename__ = "transformers"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    transformer_id = Column(String, unique=True, index=True)
    location = Column(String)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    status = Column(String, default="normal")  # normal | flagged | critical
    flagged_for_inspection = Column(Boolean, default=False)
    alert_threshold = Column(Float, default=0.7)

class FrequencyRecord(Base):
    __tablename__ = "frequency_records"
    id = Column(Integer, primary_key=True, index=True)
    transformer_id = Column(String, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    frequencies = Column(Text)
    magnitudes = Column(Text)
    fault_type = Column(String, nullable=True)
    severity = Column(Float, nullable=True)
    confidence = Column(Float, nullable=True, default=0.0)
    is_anomaly = Column(Boolean, default=False)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    Base.metadata.create_all(bind=engine)
