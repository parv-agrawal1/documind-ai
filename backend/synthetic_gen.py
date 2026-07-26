"""
DocuMind AI - Synthetic Document & Ground-Truth Generator
Generates realistic, noisy unstructured enterprise document texts with paired JSON targets
for LoRA fine-tuning and evaluation benchmark sets.
"""

from typing import Dict, Any, List
import random


class SyntheticDocumentGenerator:
    def __init__(self):
        self.vendors = ["Acme Global Logistics", "Vortex Cybernetics Corp", "Zenith Cloud Systems", "Starlight Biopharma", "Titan Heavy Industries"]
        self.cities = ["San Francisco, CA", "New York, NY", "Austin, TX", "Seattle, WA", "Boston, MA"]

    def generate_sample(self, schema_type: str = "invoice") -> Dict[str, Any]:
        """
        Generates a synthetic raw text document paired with its ground-truth target JSON payload.
        """
        if schema_type == "invoice":
            inv_num = f"INV-2026-{random.randint(1000, 9999)}"
            vendor = random.choice(self.vendors)
            city = random.choice(self.cities)
            subtotal = round(random.uniform(1200.0, 9500.0), 2)
            tax = round(subtotal * 0.08, 2)
            total = round(subtotal + tax, 2)
            
            raw_text = f"""================================================================================
                                COMMERCIAL INVOICE
================================================================================
Vendor: {vendor}
Address: 100 Technology Plaza, {city}
Tax ID: US-98421092-VAT
Date: 2026-07-20
Invoice #: {inv_num}
Payment Terms: Net 30 Days

Bill To:
Nexus Data Infrastructure Inc.
450 Innovation Parkway, Chicago, IL 60611

LINE ITEMS:
--------------------------------------------------------------------------------
1. Enterprise Cloud Cluster Node Provisioning       Qty: 2.0   Unit: ${subtotal/2:.2f}   Total: ${subtotal:.2f}
--------------------------------------------------------------------------------
Subtotal: ${subtotal:.2f}
Tax (8.0%): ${tax:.2f}
Total Due: ${total:.2f}

Please send wire payments to Silicon Valley Bank IBAN: US98SVBK10029301.
Thank you for your business!
================================================================================
"""
            ground_truth = {
                "vendor_name": vendor,
                "invoice_number": inv_num,
                "invoice_date": "2026-07-20",
                "tax_id": "US-98421092-VAT",
                "subtotal": subtotal,
                "tax_amount": tax,
                "total_amount": total,
                "currency": "USD"
            }

        elif schema_type == "contract":
            raw_text = f"""MASTER SERVICES AND MUTUAL NON-DISCLOSURE AGREEMENT

This Agreement is entered into on June 10, 2026 (the "Effective Date"), by and between:
Party A: Horizon Quantum Computing Inc., having its primary place of business in San Jose, CA.
Party B: Apex Global Ventures LLC, located in Wilmington, DE.

1. SCOPE OF SERVICES
Service Provider shall provide specialized high-performance AI inference optimization services.

2. TERM AND TERMINATION
This Agreement shall expire on June 09, 2028. Either party may terminate this agreement without cause upon providing 30 days prior written notice.

3. GOVERNING LAW AND JURISDICTION
This Agreement shall be governed by and construed in accordance with the laws of the State of California. Any disputes shall be submitted exclusively to the courts of Santa Clara County.

4. LIMITATION OF LIABILITY
The maximum aggregate liability under this agreement shall be capped at $1,000,000 USD.
"""
            ground_truth = {
                "title": "MASTER SERVICES AND MUTUAL NON-DISCLOSURE AGREEMENT",
                "document_type": "Master Services Agreement",
                "effective_date": "June 10, 2026",
                "expiration_date": "June 09, 2028",
                "governing_law": "State of California",
                "termination_notice_days": 30,
                "liability_cap_usd": 1000000.00
            }

        else:
            raw_text = """EXECUTIVE RESUME - SARAH L. CONNOR
Email: sarah.connor@cyberdyne.ai | Phone: +1 (555) 019-2831 | Location: Austin, TX

PROFESSIONAL SUMMARY
Senior Machine Learning Architect with 7+ years experience designing high-throughput LLM serving systems, constrained JSON parsing pipelines, and LoRA fine-tuning workflows.

TECHNICAL SKILLS
Python, PyTorch, LLaMA-3, vLLM, HuggingFace PEFT, QLoRA, FastAPI, Kubernetes, Docker, CUDA.

EDUCATION
B.S. in Electrical Engineering & Computer Science - MIT (Graduated 2019, GPA 3.92)

WORK EXPERIENCE
Principal AI Engineer @ Cyberdyne AI Solutions (2022 - Present)
- Architected structured data extraction system processing 10,000+ invoices daily with 94% precision.
"""
            ground_truth = {
                "candidate_name": "SARAH L. CONNOR",
                "email": "sarah.connor@cyberdyne.ai",
                "phone": "+1 (555) 019-2831",
                "location": "Austin, TX",
                "job_title": "Senior Machine Learning Architect"
            }

        return {
            "schema_type": schema_type,
            "raw_text": raw_text,
            "ground_truth": ground_truth
        }
