from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base

class Admin(Base):
    __tablename__ = "admins"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    totp_secret = Column(String, nullable=True)
    is_2fa_enabled = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class Transformer(Base):
    __tablename__ = "transformers"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    transformer_id = Column(String, unique=True, index=True, nullable=False)
    location = Column(String, nullable=True)
    status = Column(String, default="normal")  # normal | flagged | critical
    flagged_for_inspection = Column(Boolean, default=False)
    alert_threshold = Column(String, default="medium")  # low | medium | high
    created_at = Column(DateTime, default=datetime.utcnow)
    readings = relationship("FrequencyReading", back_populates="transformer")
    alerts = relationship("Alert", back_populates="transformer")

class FrequencyReading(Base):
    __tablename__ = "frequency_readings"
    id = Column(Integer, primary_key=True, index=True)
    transformer_id = Column(Integer, ForeignKey("transformers.id"))
    frequency_data = Column(JSON, nullable=False)  # {frequencies: [], magnitudes: []}
    prediction = Column(String, nullable=True)      # normal | fault_type
    confidence = Column(Float, nullable=True)
    severity = Column(String, nullable=True)        # low | medium | high
    timestamp = Column(DateTime, default=datetime.utcnow)
    transformer = relationship("Transformer", back_populates="readings")

class Alert(Base):
    __tablename__ = "alerts"
    id = Column(Integer, primary_key=True, index=True)
    transformer_id = Column(Integer, ForeignKey("transformers.id"))
    fault_type = Column(String, nullable=False)
    severity = Column(String, nullable=False)
    message = Column(String, nullable=False)
    is_read = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    transformer = relationship("Transformer", back_populates="alerts")
