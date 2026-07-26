"""
DocuMind AI - Unit Tests Suite (v2.0)
Validates the fully dynamic extraction engine across all 4 document types
with real-world formatting variations. Zero hardcoded-default tolerance.
"""

import sys
import os
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.schemas import SCHEMA_REGISTRY
from backend.extractor import StructuredExtractor
from backend.evaluator import ModelEvaluator
from backend.synthetic_gen import SyntheticDocumentGenerator


class TestSchemaRegistry(unittest.TestCase):
    def test_all_schemas_present(self):
        self.assertIn("invoice", SCHEMA_REGISTRY)
        self.assertIn("contract", SCHEMA_REGISTRY)
        self.assertIn("resume", SCHEMA_REGISTRY)
        self.assertIn("medical", SCHEMA_REGISTRY)


class TestInvoiceExtraction(unittest.TestCase):
    """Test invoice extraction with VARYING document formats."""

    def test_standard_invoice(self):
        extractor = StructuredExtractor()
        text = """
        Vendor: Acme Test Solutions Inc.
        Invoice #: INV-2026-1001
        Date: 2026-07-20
        Due Date: 2026-08-19
        Tax ID: US-TAX-88291
        Bill To: John Doe, 123 Main St, Chicago IL

        Subtotal: $1000.00
        Tax (8%): $80.00
        Total Due: $1080.00
        Payment Terms: Net 30
        """
        result = extractor.extract(text, schema_type="invoice")
        data = result["extracted_data"]

        self.assertEqual(result["status"], "success")
        self.assertIn("Acme Test Solutions Inc", data.get("vendor_name", ""))
        self.assertIn("INV-2026-1001", data.get("invoice_number", ""))
        self.assertEqual(data["subtotal"], 1000.0)
        self.assertEqual(data["tax_amount"], 80.0)
        self.assertEqual(data["total_amount"], 1080.0)

        # Math audit should pass
        audits = result["audit_alerts"]
        math_audits = [a for a in audits if a["code"] == "MATH_VERIFIED"]
        self.assertTrue(len(math_audits) > 0)

    def test_messy_invoice_format(self):
        """Test with non-standard formatting, random whitespace, different labels."""
        extractor = StructuredExtractor()
        text = """
        ====================================================
        BILL FROM:   CloudSync Technologies Ltd.
        Invoice Number:  CS-8834
        Billing Date:  15/07/2026

        BILL TO:
        Nexus Data Corp
        450 Innovation Drive, Austin TX 78701

        SERVICES:
        -----------------------------------------------
        1. Cloud Hosting (Enterprise Tier)     $2,400.00
        2. SSL Certificate Renewal             $199.00
        -----------------------------------------------
        Sub Total:                             $2,599.00
        Sales Tax:                             $207.92
        Grand Total:                           $2,806.92

        Terms: Net 45 Days
        """
        result = extractor.extract(text, schema_type="invoice")
        data = result["extracted_data"]

        self.assertIsNotNone(data.get("vendor_name"))
        self.assertIn("CS-8834", data.get("invoice_number", ""))
        self.assertEqual(data["subtotal"], 2599.0)
        self.assertEqual(data["tax_amount"], 207.92)
        self.assertEqual(data["total_amount"], 2806.92)

        # Line items should be extracted
        self.assertTrue(len(data.get("line_items", [])) >= 1)

    def test_math_mismatch_detected(self):
        """Test that math audit catches discrepancies."""
        extractor = StructuredExtractor()
        text = """
        Vendor: TestCorp
        Invoice #: T-001
        Subtotal: $500.00
        Tax: $50.00
        Total Due: $999.99
        """
        result = extractor.extract(text, schema_type="invoice")
        math_alerts = [a for a in result["audit_alerts"] if a["code"] == "MATH_MISMATCH"]
        self.assertTrue(len(math_alerts) > 0)


class TestContractExtraction(unittest.TestCase):

    def test_standard_contract(self):
        extractor = StructuredExtractor()
        text = """
        MASTER SERVICES AGREEMENT

        This Agreement is entered into as of March 1, 2026, by and between:
        Party A: TechVision Corp, a Delaware corporation
        Party B: DataFlow Analytics LLC, a Texas limited liability company

        1. TERM
        This Agreement shall expire on February 28, 2028.

        2. TERMINATION
        Either party may terminate with 60 days written notice.

        3. GOVERNING LAW
        This Agreement shall be governed by the laws of the State of Delaware.

        4. LIABILITY
        Aggregate liability shall not exceed $2,000,000 USD.

        5. CONFIDENTIALITY
        Confidentiality obligations survive for a period of 5 years.
        """
        result = extractor.extract(text, schema_type="contract")
        data = result["extracted_data"]

        self.assertIn("AGREEMENT", data.get("title", "").upper())
        self.assertIsNotNone(data.get("effective_date"))
        self.assertIn("March 1, 2026", data.get("effective_date", ""))
        self.assertIsNotNone(data.get("governing_law"))
        self.assertIn("Delaware", data.get("governing_law", ""))
        self.assertEqual(data.get("termination_notice_days"), 60)
        self.assertEqual(data.get("liability_cap_usd"), 2000000.0)
        self.assertEqual(data.get("confidentiality_period_years"), 5)
        self.assertTrue(len(data.get("parties", [])) >= 2)


class TestResumeExtraction(unittest.TestCase):

    def test_standard_resume(self):
        extractor = StructuredExtractor()
        text = """
        Sarah L. Connor
        Email: sarah.connor@tech.io | Phone: +1 (555) 019-2831 | Location: Austin, TX

        PROFESSIONAL SUMMARY
        Senior ML Engineer with 7+ years experience in NLP and LLM systems.

        TECHNICAL SKILLS
        Python, PyTorch, TensorFlow, Docker, Kubernetes, AWS, FastAPI, PostgreSQL

        EDUCATION
        B.S. in Computer Science - MIT (Graduated 2019, GPA 3.92)

        WORK EXPERIENCE
        Principal AI Engineer @ Cyberdyne Solutions (Jan 2022 - Present)
        - Designed structured data extraction pipeline processing 10K+ invoices daily.
        - Achieved 94% field-level accuracy using fine-tuned LLaMA-3 model.
        """
        result = extractor.extract(text, schema_type="resume")
        data = result["extracted_data"]

        self.assertIn("Sarah", data.get("candidate_name", ""))
        self.assertEqual(data["email"], "sarah.connor@tech.io")
        self.assertIsNotNone(data.get("phone"))
        self.assertTrue(len(data.get("skills", [])) >= 3)
        self.assertTrue("Python" in data.get("skills", []))
        self.assertTrue(len(data.get("education", [])) >= 1)
        self.assertTrue(len(data.get("work_history", [])) >= 1)


class TestMedicalExtraction(unittest.TestCase):

    def test_standard_medical_record(self):
        extractor = StructuredExtractor()
        text = """
        Patient Name: Maria Rodriguez
        Patient ID (MRN): MRN-44210
        DOB: 1990-03-15
        Visit Date: 2026-07-22
        Physician: Dr. Amanda Chen, MD

        CHIEF COMPLAINT:
        Patient presents with persistent lower back pain radiating to left leg for 2 weeks.

        ASSESSMENT & DIAGNOSIS:
        1. Lumbar Radiculopathy (ICD-10: M54.16)
        2. Lumbar Disc Herniation (ICD-10: M51.16)

        MEDICATIONS:
        - Ibuprofen 600mg - Take every 8 hours with food
        - Cyclobenzaprine 10mg - Take at bedtime for muscle spasm

        VITAL SIGNS:
        Blood Pressure: 130/85 mmHg | Heart Rate: 78 bpm | Temp: 98.4 F

        FOLLOW UP:
        Re-evaluate in 21 days if symptoms persist.
        """
        result = extractor.extract(text, schema_type="medical")
        data = result["extracted_data"]

        self.assertEqual(data["patient_name"], "Maria Rodriguez")
        self.assertIn("MRN-44210", data.get("patient_id", ""))
        self.assertEqual(data["dob"], "1990-03-15")
        self.assertIn("Dr. Amanda Chen", data.get("attending_physician", ""))
        self.assertTrue(len(data.get("diagnosis", [])) >= 1)
        self.assertTrue(len(data.get("icd10_codes", [])) >= 1)
        self.assertIn("M54.16", data["icd10_codes"])
        self.assertTrue(len(data.get("prescriptions", [])) >= 1)
        self.assertIsNotNone(data.get("vitals"))
        self.assertEqual(data.get("follow_up_days"), 21)


class TestEvaluator(unittest.TestCase):

    def test_benchmark_metrics(self):
        evaluator = ModelEvaluator()
        bench = evaluator.run_benchmark(num_samples=5)
        self.assertIn("precision", bench)
        self.assertIn("recall", bench)
        self.assertIn("f1_score", bench)
        self.assertTrue(bench["precision"] > 0)
        self.assertTrue(bench["recall"] > 0)
        self.assertEqual(len(bench["models_comparison"]), 3)


class TestSyntheticGenerator(unittest.TestCase):

    def test_generates_invoice(self):
        gen = SyntheticDocumentGenerator()
        sample = gen.generate_sample("invoice")
        self.assertIn("raw_text", sample)
        self.assertIn("ground_truth", sample)
        self.assertEqual(sample["schema_type"], "invoice")
        self.assertTrue(len(sample["raw_text"]) > 50)


if __name__ == "__main__":
    unittest.main()
