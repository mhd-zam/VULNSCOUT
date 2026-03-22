from pydantic import BaseModel, HttpUrl
from typing import Optional, List
from datetime import datetime
from enum import Enum


class ScanCreate(BaseModel):
    target_url: str
    target_type: str  # github, domain, code
    scan_type: str = "full"  # full, quick, code_only, headers_only
    consent_given: bool
    code_content: Optional[str] = None  # for direct code paste


class ScanResponse(BaseModel):
    id: str
    user_id: str
    target_url: str
    target_type: str
    scan_type: str
    status: str
    risk_score: float
    created_at: datetime
    completed_at: Optional[datetime] = None
    vulnerability_count: Optional[int] = 0
    share_token: Optional[str] = None

    class Config:
        from_attributes = True


class VulnerabilityResponse(BaseModel):
    id: str
    scan_id: str
    module: str
    title: str
    description: Optional[str] = None
    severity: str
    file_path: Optional[str] = None
    line_number: Optional[int] = None
    cve_id: Optional[str] = None
    fix_suggestion: Optional[str] = None
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class ScanDetailResponse(BaseModel):
    scan: ScanResponse
    vulnerabilities: List[VulnerabilityResponse]
    logs: List[dict]


class DashboardStats(BaseModel):
    total_scans: int
    open_vulnerabilities: int
    fixed_issues: int
    avg_risk_score: float
    scans_today: int
    critical_count: int
    high_count: int
    medium_count: int
    low_count: int


class FixRequest(BaseModel):
    vulnerability_id: str


class UserCreate(BaseModel):
    email: str
    name: Optional[str] = None
    supabase_id: str
