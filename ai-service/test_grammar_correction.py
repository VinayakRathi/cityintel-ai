"""
Test script for Grammar Correction Service
"""

import requests
import json

# Service URL
BASE_URL = "http://localhost:8002"

def test_correction(text, description):
    """Test grammar correction"""
    print(f"\n{'='*60}")
    print(f"TEST: {description}")
    print(f"{'='*60}")
    print(f"Original: {text}")
    
    try:
        response = requests.post(
            f"{BASE_URL}/correct",
            json={"text": text, "preserve_intent": True},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            print(f"Corrected: {data['corrected']}")
            print(f"Confidence: {data['confidence']*100}%")
            print(f"Corrections made: {len(data['corrections'])}")
            
            if data['corrections']:
                print("\nChanges:")
                for i, correction in enumerate(data['corrections'][:5], 1):
                    print(f"  {i}. [{correction['type']}] '{correction['original']}' → '{correction.get('corrected') or correction.get('suggestion')}'")
            
            print("✓ Test passed")
        else:
            print(f"✗ Test failed: {response.status_code}")
            print(response.text)
    
    except Exception as e:
        print(f"✗ Test failed with error: {str(e)}")

def test_service_health():
    """Test service health"""
    print(f"\n{'='*60}")
    print("HEALTH CHECK")
    print(f"{'='*60}")
    
    try:
        response = requests.get(f"{BASE_URL}/", timeout=5)
        if response.status_code == 200:
            print("✓ Service is running")
            print(json.dumps(response.json(), indent=2))
        else:
            print(f"✗ Service returned status {response.status_code}")
    except Exception as e:
        print(f"✗ Service is not available: {str(e)}")

if __name__ == "__main__":
    print("Grammar Correction Service - Test Suite")
    print("="*60)
    
    # Health check
    test_service_health()
    
    # Test cases
    test_cases = [
        {
            "text": "water pipe is leakng from 2 days nobody camed",
            "description": "Spelling and grammar errors"
        },
        {
            "text": "road have big pothol near my home pls repair fast",
            "description": "Multiple errors with informal language"
        },
        {
            "text": "street light not working since last weak pls fix asap",
            "description": "Spelling errors with abbreviations"
        },
        {
            "text": "garbage not collected from many days smell is very bad",
            "description": "Grammar and punctuation issues"
        },
        {
            "text": "drainage is block water is overflow in street",
            "description": "Verb tense and article errors"
        },
        {
            "text": "The water supply has been disrupted for three days.",
            "description": "Already correct text"
        },
        {
            "text": "pls send someone 2 fix the tap its leaking alot",
            "description": "Informal text with numbers and contractions"
        }
    ]
    
    for test_case in test_cases:
        test_correction(test_case["text"], test_case["description"])
    
    print(f"\n{'='*60}")
    print("All tests completed!")
    print(f"{'='*60}\n")
