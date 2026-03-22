from sqlalchemy import Column, String, Integer, Float, DateTime, Text, Boolean, ForeignKey, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base
import enum
import uuid


def generate_uuid():
    return str(uuid.uuid4())


class ScanStatus(str, enum.Enum):
    QUEUED = "queued"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class ScanType(str, enum.Enum):
    FULL = "full"
    QUICK = "quick"
    CODE_ONLY = "code_only"
    HEADERS_ONLY = "headers_only"


class TargetType(str, enum.Enum):
    GITHUB = "github"
    DOMAIN = "domain"
    CODE = "code"


class Severity(str, enum.Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"
    INFO = "info"


class VulnStatus(str, enum.Enum):
    OPEN = "open"
    FIXED = "fixed"
    IGNORED = "ignored"


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=generate_uuid)
    email = Column(String, unique=True, nullable=False, index=True)
    name = Column(String)
    supabase_id = Column(String, unique=True)
    is_pro = Column(Boolean, default=False, nullable=False, server_default="false")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    scans = relationship("Scan", back_populates="user")


class   Scan(Base):
    __tablename__ = "scans"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    target_url = Column(String, nullable=False)
    target_type = Column(String, nullable=False)
    scan_type = Column(String, nullable=False, default="full")
    status = Column(String, nullable=False, default="queued")
    risk_score = Column(Float, default=0.0)
    consent_given = Column(Boolean, default=False)
    share_token = Column(String, unique=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True))
    error_message = Column(Text)

    user = relationship("User", back_populates="scans")
    vulnerabilities = relationship("Vulnerability", back_populates="scan", cascade="all, delete-orphan")
    logs = relationship("ScanLog", back_populates="scan", cascade="all, delete-orphan")


class Vulnerability(Base):
    __tablename__ = "vulnerabilities"

    id = Column(String, primary_key=True, default=generate_uuid)
    scan_id = Column(String, ForeignKey("scans.id"), nullable=False)
    module = Column(String, nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text)
    severity = Column(String, nullable=False, default="info")
    file_path = Column(String)
    line_number = Column(Integer)
    cve_id = Column(String)
    fix_suggestion = Column(Text)
    status = Column(String, default="open")
    raw_data = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    scan = relationship("Scan", back_populates="vulnerabilities")


class ScanLog(Base):
    __tablename__ = "scan_logs"

    id = Column(String, primary_key=True, default=generate_uuid)
    scan_id = Column(String, ForeignKey("scans.id"), nullable=False)
    message = Column(Text, nullable=False)
    level = Column(String, default="info")
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

    scan = relationship("Scan", back_populates="logs")
