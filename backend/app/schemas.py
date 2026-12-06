import base64
import re
from typing import Optional, Literal
from urllib.parse import unquote
from pydantic import BaseModel, Field, field_validator
from datetime import datetime, timezone

_MAX_IMAGE_DATA_URL_LEN = 450_000
_SVG_SCRIPT_RE = re.compile(r"<\s*(?:script|foreignObject)\b[^>]*>.*?<\s*/\s*(?:script|foreignObject)\s*>", re.IGNORECASE | re.DOTALL)
_SVG_SELF_CLOSING_SCRIPT_RE = re.compile(r"<\s*(?:script|foreignObject)\b[^>]*/>", re.IGNORECASE | re.DOTALL)
_SVG_EVENT_HANDLER_RE = re.compile(r"\s+on[a-z0-9_-]+\s*=\s*(?:\"[^\"]*\"|'[^']*'|[^\s>]+)", re.IGNORECASE)
_SVG_JS_URI_RE = re.compile(r"(?:href|xlink:href)\s*=\s*(?:\"\s*javascript:[^\"]*\"|'\s*javascript:[^']*')", re.IGNORECASE)


def _validate_and_sanitize_image_url(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    clean = value.strip()
    if not clean:
        return None
    if len(clean) > _MAX_IMAGE_DATA_URL_LEN:
        raise ValueError("Image size exceeds maximum allowed payload (~300KB).")

    lower = clean.lower()
    if clean.startswith("/") and not clean.startswith("//"):
        return clean
    if lower.startswith("https://") or lower.startswith("http://"):
        if len(clean) > 500:
            raise ValueError("External image URL must be 500 characters or fewer.")
        return clean

    if lower.startswith("data:image/webp;base64,"):
        b64_part = clean.split(",", 1)[1]
        try:
            raw = base64.b64decode(b64_part, validate=True)
        except Exception as exc:
            raise ValueError("Invalid WebP base64 payload.") from exc
        if len(raw) < 12 or raw[:4] != b"RIFF" or raw[8:12] != b"WEBP":
            raise ValueError("Uploaded WebP payload is not a valid WebP container.")
        return clean

    if lower.startswith("data:image/png;base64,"):
        b64_part = clean.split(",", 1)[1]
        try:
            base64.b64decode(b64_part, validate=True)
        except Exception as exc:
            raise ValueError("Invalid PNG base64 payload.") from exc
        return clean

    if lower.startswith("data:image/svg+xml"):
        if "," not in clean:
            raise ValueError("Invalid SVG data URI format.")
        header, payload = clean.split(",", 1)
        try:
            if ";base64" in header.lower():
                svg_text = base64.b64decode(payload, validate=True).decode("utf-8", errors="strict")
            else:
                svg_text = unquote(payload)
        except Exception as exc:
            raise ValueError("Invalid SVG encoding.") from exc

        if "<svg" not in svg_text.lower():
            raise ValueError("Uploaded SVG does not contain a valid <svg> root element.")

        sanitized = _SVG_SCRIPT_RE.sub("", svg_text)
        sanitized = _SVG_SELF_CLOSING_SCRIPT_RE.sub("", sanitized)
        sanitized = _SVG_EVENT_HANDLER_RE.sub("", sanitized)
        sanitized = _SVG_JS_URI_RE.sub("", sanitized)
        reencoded = base64.b64encode(sanitized.encode("utf-8")).decode("ascii")
        return f"data:image/svg+xml;base64,{reencoded}"

    raise ValueError("Unsupported image format. Use .webp, .svg, or a valid asset path.")

CustomerStatus = Literal["Active", "Blacklisted"]
VehicleCategory = Literal["Motor", "Mobil"]
VehicleStatus = Literal["Available", "Rented", "Maintenance"]
RentalStatus = Literal["Ongoing", "Completed", "Canceled"]

# ==================== Customer Schemas ====================

class CustomerBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    phone: str = Field(..., min_length=8, max_length=20)
    license_number: str = Field(..., min_length=3, max_length=50)
    status: CustomerStatus = "Active"

    @field_validator("license_number")
    @classmethod
    def validate_license(cls, v: str) -> str:
        clean = v.strip()
        if not clean:
            raise ValueError("License number (SIM) cannot be empty or whitespace.")
        return clean

    @field_validator("name", "phone")
    @classmethod
    def strip_whitespace(cls, v: str) -> str:
        return v.strip()

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    phone: Optional[str] = Field(None, min_length=8, max_length=20)
    license_number: Optional[str] = Field(None, min_length=3, max_length=50)
    status: Optional[CustomerStatus] = None

    @field_validator("license_number")
    @classmethod
    def validate_license(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            clean = v.strip()
            if not clean:
                raise ValueError("License number cannot be empty or whitespace.")
            return clean
        return v

class CustomerResponse(CustomerBase):
    id: str
    created_at: str

# ==================== Vehicle Schemas ====================

class VehicleBase(BaseModel):
    model_name: str = Field(..., min_length=2, max_length=100)
    category: VehicleCategory
    plate_number: str = Field(..., min_length=3, max_length=20)
    daily_rate: int = Field(..., gt=0)
    status: VehicleStatus = "Available"
    seats: int = Field(2, ge=1, le=20)
    transmission: str = Field("Matic", max_length=20)
    image_url: Optional[str] = Field(None, max_length=450000)

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, v: Optional[str]) -> Optional[str]:
        return _validate_and_sanitize_image_url(v)

class VehicleCreate(VehicleBase):
    pass

class VehicleUpdate(BaseModel):
    model_name: Optional[str] = Field(None, min_length=2, max_length=100)
    category: Optional[VehicleCategory] = None
    plate_number: Optional[str] = Field(None, min_length=3, max_length=20)
    daily_rate: Optional[int] = Field(None, gt=0)
    status: Optional[VehicleStatus] = None
    seats: Optional[int] = Field(None, ge=1, le=20)
    transmission: Optional[str] = Field(None, max_length=20)
    image_url: Optional[str] = Field(None, max_length=450000)

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, v: Optional[str]) -> Optional[str]:
        return _validate_and_sanitize_image_url(v)

class VehicleResponse(VehicleBase):
    id: str
    created_at: str

# ==================== Rental Schemas ====================

class RentalCreate(BaseModel):
    customer_id: str
    vehicle_id: str
    duration_days: int = Field(..., gt=0, le=90)
    start_date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")

class RentalResponse(BaseModel):
    id: str
    customer_id: str
    vehicle_id: str
    duration_days: int
    daily_rate_snapshot: int
    total_cost: int
    rental_status: RentalStatus
    rented_at: str
    expected_return_at: str
    returned_at: Optional[str] = None
    created_at: str

# ==================== Auth Schemas ====================

UserRole = Literal["admin", "customer"]

class UserRegister(BaseModel):
    email: str = Field(..., min_length=5, max_length=100)
    password: str = Field(..., min_length=6, max_length=100)
    name: str = Field(..., min_length=2, max_length=100)
    phone: str = Field(..., min_length=8, max_length=20)
    license_number: str = Field(..., min_length=3, max_length=50)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        clean = v.strip().lower()
        if "@" not in clean or "." not in clean.split("@")[-1]:
            raise ValueError("Invalid email address format.")
        return clean

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        clean = v.strip()
        if not clean.isdigit():
            raise ValueError("Phone number must contain digits only.")
        return clean

class UserLogin(BaseModel):
    email: str = Field(..., min_length=3, max_length=100)
    password: str = Field(..., min_length=1, max_length=100)

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: UserRole
    customer_id: Optional[str] = None
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
