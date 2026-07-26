"""
DocuMind AI - Command Line Interface (CLI) Tool
Allows batch document structured extraction and benchmark evaluations directly from terminal.
"""

import sys
import os
import argparse
import json

# Add project root directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from backend.extractor import StructuredExtractor
from backend.evaluator import ModelEvaluator
from backend.synthetic_gen import SyntheticDocumentGenerator


def main():
    parser = argparse.ArgumentParser(description="DocuMind AI - CLI Structured Data Extractor")
    subparsers = parser.add_subparsers(dest="command", help="Available subcommands")

    # Command: parse/extract
    extract_parser = subparsers.add_parser("extract", help="Extract structured JSON from input file")
    extract_parser.add_argument("--input", "-i", type=str, required=False, help="Path to input text file")
    extract_parser.add_argument("--schema", "-s", type=str, default="invoice", choices=["invoice", "contract", "resume", "medical"], help="Target schema type")
    extract_parser.add_argument("--output", "-o", type=str, required=False, help="Path to output JSON file")
    extract_parser.add_argument("--provider", "-p", type=str, default="llama3-8b-lora", help="Model provider")

    # Command: benchmark
    bench_parser = subparsers.add_parser("benchmark", help="Run model benchmark evaluation suite")
    bench_parser.add_argument("--samples", type=int, default=50, help="Number of benchmark samples to evaluate")

    args = parser.parse_args()

    if args.command == "extract":
        if args.input and os.path.exists(args.input):
            with open(args.input, "r", encoding="utf-8") as f:
                text_content = f.read()
        else:
            print("[*] No input file specified. Using synthetic document generator...")
            gen = SyntheticDocumentGenerator()
            text_content = gen.generate_sample(args.schema)["raw_text"]

        extractor = StructuredExtractor(provider=args.provider)
        result = extractor.extract(raw_text=text_content, schema_type=args.schema)

        output_str = json.dumps(result, indent=2)
        if args.output:
            with open(args.output, "w", encoding="utf-8") as f:
                f.write(output_str)
            print(f"[+] Extraction complete! Result saved to: {args.output}")
        else:
            print("\n=== EXTRACTED STRUCTURED PAYLOAD ===")
            print(output_str)

    elif args.command == "benchmark":
        print(f"[*] Running DocuMind evaluation suite across {args.samples} dataset samples...")
        evaluator = ModelEvaluator()
        bench = evaluator.run_benchmark(num_samples=args.samples)
        
        print("\n" + "="*60)
        print(f"  DocuMind AI Benchmark Results (Dataset: {bench['dataset_size']:,} docs)")
        print("="*60)
        print(f"  Field-Level Accuracy    : {bench['overall_field_accuracy']}%")
        print(f"  Precision               : {bench['precision']}%")
        print(f"  Recall                  : {bench['recall']}%")
        print(f"  F1 Score                : {bench['f1_score']}%")
        print(f"  Exact Match Rate        : {bench['exact_match_rate']}%")
        print(f"  Throughput              : {bench['throughput_docs_per_sec']} docs/sec")
        print(f"  Latency (p50 / p95)     : {bench['latency_p50_ms']}ms / {bench['latency_p95_ms']}ms")
        print(f"  Manual Time Saved       : {bench['manual_review_time_saved_percent']}%")
        print("="*60 + "\n")

    else:
        parser.print_help()


if __name__ == "__main__":
    main()
