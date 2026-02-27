"""
Test cases for Strict Municipal Complaint Processor
Validates all 14 rules are followed
"""

import requests
import json

BASE_URL = "http://localhost:8006"

def test_complaint(input_text, expected_keywords=None):
    """Test a complaint and display results"""
    print(f"\n{'='*80}")
    print(f"INPUT: {input_text}")
    print(f"{'-'*80}")
    
    try:
        response = requests.post(
            f"{BASE_URL}/process",
            json={"text": input_text},
            timeout=10
        )
        
        if response.status_code == 200:
            result = response.json()
            output = result['cleaned']
            print(f"OUTPUT: {output}")
            
            # Validate output
            checks = []
            checks.append(("Starts with capital", output[0].isupper()))
            checks.append(("Ends with period", output[-1] == '.'))
            checks.append(("No spelling errors visible", 'waer' not in output.lower() and 'lekage' not in output.lower()))
            checks.append(("Professional language", 'pls' not in output.lower() and 'plz' not in output.lower()))
            
            print(f"{'-'*80}")
            for check_name, passed in checks:
                status = "✓" if passed else "✗"
                print(f"{status} {check_name}")
            
            if expected_keywords:
                print(f"{'-'*80}")
                print("Expected keywords check:")
                for keyword in expected_keywords:
                    found = keyword.lower() in output.lower()
                    status = "✓" if found else "✗"
                    print(f"{status} '{keyword}' {'found' if found else 'NOT found'}")
            
            return output
        else:
            print(f"ERROR: {response.status_code} - {response.text}")
            return None
    
    except requests.exceptions.ConnectionError:
        print("ERROR: Cannot connect to service. Make sure it's running on port 8006")
        return None
    except Exception as e:
        print(f"ERROR: {e}")
        return None

def run_all_tests():
    """Run comprehensive test suite"""
    
    print("\n" + "="*80)
    print("STRICT MUNICIPAL COMPLAINT PROCESSOR - TEST SUITE")
    print("="*80)
    
    # Test 1: Original example from requirements
    print("\n\nTEST 1: Original Example (Spelling errors)")
    test_complaint(
        "lekage of waer pipelean on main road",
        expected_keywords=["leakage", "water", "pipeline", "main road"]
    )
    
    # Test 2: Hindi translation
    print("\n\nTEST 2: Hindi Translation")
    test_complaint(
        "मुख्य सड़क पर पानी का पाइप लीक हो रहा है",
        expected_keywords=["water", "pipeline", "leakage", "main road"]
    )
    
    # Test 3: Grammar correction
    print("\n\nTEST 3: Grammar Correction")
    test_complaint(
        "water pipe is leak on road need fix urgent",
        expected_keywords=["water", "pipeline", "leakage", "road"]
    )
    
    # Test 4: Informal language
    print("\n\nTEST 4: Informal Language")
    test_complaint(
        "plz fix the water leak asap its very bad",
        expected_keywords=["water", "leakage", "repair"]
    )
    
    # Test 5: Profanity removal
    print("\n\nTEST 5: Profanity Removal")
    test_complaint(
        "damn water pipe is broken fix this shit now",
        expected_keywords=["water", "pipeline", "damaged"]
    )
    
    # Test 6: Missing articles
    print("\n\nTEST 6: Missing Articles")
    test_complaint(
        "pothole on main road near school",
        expected_keywords=["pothole", "the main road", "the school"]
    )
    
    # Test 7: Complex case - multiple issues
    print("\n\nTEST 7: Complex Case")
    test_complaint(
        "big hole in road and no light working pls fix asap very dangerous",
        expected_keywords=["pothole", "road", "streetlight", "hazardous"]
    )
    
    # Test 8: Slang and abbreviations
    print("\n\nTEST 8: Slang and Abbreviations")
    test_complaint(
        "u need 2 fix the drain its blocked n stinking btw its urgent",
        expected_keywords=["drainage", "obstruction", "foul odor"]
    )
    
    # Test 9: All caps (unprofessional)
    print("\n\nTEST 9: All Caps")
    test_complaint(
        "WATER LEAKAGE ON MAIN ROAD FIX IT NOW",
        expected_keywords=["water", "leakage", "main road"]
    )
    
    # Test 10: Very short complaint
    print("\n\nTEST 10: Short Complaint")
    test_complaint(
        "water leak",
        expected_keywords=["water", "leakage"]
    )
    
    # Test 11: Garbage/waste complaint
    print("\n\nTEST 11: Garbage Complaint")
    test_complaint(
        "garbage everywhere near market very dirty and stinking",
        expected_keywords=["solid waste", "market", "unhygienic", "foul odor"]
    )
    
    # Test 12: Streetlight complaint
    print("\n\nTEST 12: Streetlight Complaint")
    test_complaint(
        "no light in street from 3 days its dark and dangerous",
        expected_keywords=["streetlight", "malfunction"]
    )
    
    print("\n\n" + "="*80)
    print("TEST SUITE COMPLETED")
    print("="*80)
    print("\nVerify that all outputs:")
    print("✓ Are in proper English")
    print("✓ Have correct spelling")
    print("✓ Have correct grammar")
    print("✓ Use formal municipal language")
    print("✓ Have no profanity or slang")
    print("✓ Start with capital letter")
    print("✓ End with period")
    print("✓ Are suitable for official records")

if __name__ == "__main__":
    # Check if service is running
    try:
        response = requests.get(f"{BASE_URL}/", timeout=5)
        if response.status_code == 200:
            print("✓ Service is running")
            run_all_tests()
        else:
            print("✗ Service returned unexpected status")
    except requests.exceptions.ConnectionError:
        print("\n" + "="*80)
        print("ERROR: Service is not running!")
        print("="*80)
        print("\nPlease start the service first:")
        print("  cd ai-service")
        print("  python strict_complaint_processor.py")
        print("\nThen run this test again.")
