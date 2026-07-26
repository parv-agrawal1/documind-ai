"""
DocuMind AI - Schema Management Module
Defines industry-grade Pydantic schemas for structured extraction across standard document types:
- Invoices & Receipts
- Commercial Contracts & Legal Agreements
- Candidate Resumes & CVs
- Healthcare EHR & Clinical Records
- Dynamic Custom Schemas
"""

from typing import List, Optional, Dict, Any, Union
from pydantic import BaseModel, Field, validator
import json


class LineItem(BaseModel):
    description: str = Field(..., description="Item or service description")
    quantity: float = Field(default=1.0, description="Quantity purchased")
    unit_price: float = Field(..., description="Price per unit in currency")
    total_price: float = Field(..., description="Calculated line item total")


class InvoiceSchema(BaseModel):
    vendor_name: str = Field(..., description="Name of issuing company or vendor")
    invoice_number: str = Field(..., description="Unique invoice identification number")
    invoice_date: str = Field(..., description="Date invoice was issued (YYYY-MM-DD format preferred)")
    due_date: Optional[str] = Field(None, description="Payment due date")
    tax_id: Optional[str] = Field(None, description="Vendor Tax ID or VAT number")
    billing_address: Optional[str] = Field(None, description="Billing address of customer")
    line_items: List[LineItem] = Field(default_factory=list, description="List of invoiced line items")
    subtotal: float = Field(..., description="Sum of line items before tax")
    tax_amount: float = Field(default=0.0, description="Tax or VAT amount")
    total_amount: float = Field(..., description="Final invoice total including tax")
    currency: str = Field(default="USD", description="Three-letter ISO currency code (USD, EUR, GBP, INR, etc.)")
    payment_terms: Optional[str] = Field(None, description="Payment terms (e.g. Net 30, Due on receipt)")


class ContractParty(BaseModel):
    name: str = Field(..., description="Legal name of entity or individual")
    role: str = Field(..., description="Role in agreement (e.g., Service Provider, Client, Vendor, Employer)")
    address: Optional[str] = Field(None, description="Official registered address")


class ContractSchema(BaseModel):
    title: str = Field(..., description="Title of agreement or contract")
    document_type: str = Field(..., description="Classification (e.g., NDA, MSA, SaaS Agreement, Employment)")
    effective_date: str = Field(..., description="Effective commencement date")
    expiration_date: Optional[str] = Field(None, description="Expiration or end date if applicable")
    parties: List[ContractParty] = Field(default_factory=list, description="Contracting parties")
    governing_law: Optional[str] = Field(None, description="State or Jurisdiction governing law")
    jurisdiction: Optional[str] = Field(None, description="Court jurisdiction for disputes")
    termination_notice_days: Optional[int] = Field(None, description="Required written notice period for termination in days")
    liability_cap_usd: Optional[float] = Field(None, description="Maximum liability cap limit in USD")
    confidentiality_period_years: Optional[int] = Field(None, description="Duration of NDA confidentiality in years")
    key_clauses: List[str] = Field(default_factory=list, description="Extracted key clauses or restrictions")


class WorkExperience(BaseModel):
    company: str = Field(..., description="Employer company name")
    role: str = Field(..., description="Job title or designation")
    start_date: Optional[str] = Field(None, description="Start date (e.g., Jan 2022)")
    end_date: Optional[str] = Field(None, description="End date or 'Present'")
    achievements: List[str] = Field(default_factory=list, description="Key responsibilities and quantified accomplishments")


class Education(BaseModel):
    degree: str = Field(..., description="Degree title (e.g., B.S. Computer Science, M.S. Data Science)")
    institution: str = Field(..., description="University or College name")
    graduation_year: Optional[int] = Field(None, description="Graduation year")
    gpa: Optional[str] = Field(None, description="GPA or grade score")


class ResumeSchema(BaseModel):
    candidate_name: str = Field(..., description="Full legal name of candidate")
    email: str = Field(..., description="Email address")
    phone: Optional[str] = Field(None, description="Phone number")
    location: Optional[str] = Field(None, description="City, State, or Country of residence")
    job_title: Optional[str] = Field(None, description="Current or target professional role")
    total_years_experience: Optional[float] = Field(None, description="Estimated total years of professional experience")
    skills: List[str] = Field(default_factory=list, description="Technical skills, frameworks, and tools")
    education: List[Education] = Field(default_factory=list, description="Educational background")
    work_history: List[WorkExperience] = Field(default_factory=list, description="Past work experience entries")


class Prescription(BaseModel):
    medication: str = Field(..., description="Drug name")
    dosage: str = Field(..., description="Dosage amount (e.g., 500mg, 10ml)")
    frequency: str = Field(..., description="Administration frequency (e.g., twice daily, as needed)")


class VitalSigns(BaseModel):
    blood_pressure: Optional[str] = Field(None, description="Blood pressure (e.g. 120/80 mmHg)")
    heart_rate_bpm: Optional[int] = Field(None, description="Heart rate in beats per minute")
    temperature_f: Optional[float] = Field(None, description="Body temperature in Fahrenheit")


class MedicalSchema(BaseModel):
    patient_name: str = Field(..., description="Full patient name")
    patient_id: str = Field(..., description="Medical Record Number (MRN) or Patient ID")
    dob: Optional[str] = Field(None, description="Date of birth")
    visit_date: str = Field(..., description="Encounter or visit date")
    attending_physician: str = Field(..., description="Name of attending doctor/physician")
    chief_complaint: str = Field(..., description="Primary reason for visit")
    diagnosis: List[str] = Field(default_factory=list, description="Diagnoses identified")
    icd10_codes: List[str] = Field(default_factory=list, description="ICD-10 clinical diagnosis codes")
    prescriptions: List[Prescription] = Field(default_factory=list, description="Prescribed medications")
    vitals: Optional[VitalSigns] = Field(None, description="Vital signs record")
    follow_up_days: Optional[int] = Field(None, description="Recommended follow up timeline in days")


# Registry mapping schema keys to Pydantic classes and human descriptions
SCHEMA_REGISTRY = {
    "invoice": {
        "name": "Commercial Invoice",
        "description": "Extract financial totals, line items, vendor details, and payment terms.",
        "model": InvoiceSchema
    },
    "contract": {
        "name": "Legal Contract",
        "description": "Extract contracting parties, effective/expiration dates, governing law, and liability caps.",
        "model": ContractSchema
    },
    "resume": {
        "name": "Candidate Resume / CV",
        "description": "Extract candidate info, skills, education, and detailed work history.",
        "model": ResumeSchema
    },
    "medical": {
        "name": "Clinical EHR Medical Record",
        "description": "Extract patient MRN, chief complaint, ICD-10 diagnosis codes, and prescriptions.",
        "model": MedicalSchema
    }
}


def build_dynamic_pydantic_model(schema_dict: Dict[str, Any]) -> type(BaseModel):
    """
    Creates a dynamic Pydantic BaseModel class at runtime from a dict definition.
    e.g. {'fields': [{'name': 'company_name', 'type': 'str', 'description': '...'}]}
    """
    field_definitions = {}
    type_map = {
        "str": str,
        "int": int,
        "float": float,
        "bool": bool,
        "list_str": List[str]
    }
    
    fields = schema_dict.get("fields", [])
    for field in fields:
        fname = field.get("name")
        ftype = type_map.get(field.get("type", "str"), str)
        fdesc = field.get("description", "")
        frequired = field.get("required", False)
        
        if frequired:
            field_definitions[fname] = (ftype, Field(..., description=fdesc))
        else:
            field_definitions[fname] = (Optional[ftype], Field(None, description=fdesc))
            
    return type("CustomDynamicSchema", (BaseModel,), field_definitions)
