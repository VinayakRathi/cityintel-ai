"""
Test script for Teachable Machine validation service
Tests all endpoints and validation scenarios
"""
import requests
import os
import sys
from io import BytesIO
from PIL import Image
import numpy as np

# Service URL
BASE_URL = 'http://localhost:5002'
BACKEND_URL = 'http://localhost:3000/api/tm-validation'

def create_test_image(color=(255, 0, 0), size=(224, 224)):
    """Create a simple test image"""
    img = Image.new('RGB', size, color)
    img_bytes = BytesIO()
    img.save(img_bytes, format='JPEG')
    img_bytes.seek(0)
    return img_bytes

def test_health_check():
    """Test 1: Health check endpoint"""
    print("\n" + "="*60)
    print("TEST 1: Health Check")
    print("="*60)
    
    try:
        response = requests.get(f'{BASE_URL}/health', timeout=5)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        
        if response.status_code == 200:
            data = response.json()
            if data.get('model_loaded'):
                print("✓ PASS: Service is healthy and model is loaded")
                return True
            else:
                print("✗ FAIL: Model not loaded")
                return False
        else:
            print("✗ FAIL: Service not responding correctly")
            return False
            
    except requests.exceptions.ConnectionError:
        print("✗ FAIL: Cannot connect to service. Is it running?")
        print("   Run: python teachable_machine_service.py")
        return False
    except Exception as e:
        print(f"✗ FAIL: {str(e)}")
        return False

def test_supported_classes():
    """Test 2: Get supported classes"""
    print("\n" + "="*60)
    print("TEST 2: Supported Classes")
    print("="*60)
    
    try:
        response = requests.get(f'{BASE_URL}/supported-classes', timeout=5)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            classes = data.get('classes', [])
            min_conf = data.get('min_confidence', 0)
            
            print(f"Supported Classes: {classes}")
            print(f"Minimum Confidence: {min_conf}")
            print(f"✓ PASS: Found {len(classes)} classes")
            return True
        else:
            print("✗ FAIL: Could not fetch classes")
            return False
            
    except Exception as e:
        print(f"✗ FAIL: {str(e)}")
        return False

def test_image_validation(required_class='pothole'):
    """Test 3: Image validation with test image"""
    print("\n" + "="*60)
    print(f"TEST 3: Image Validation (required_class={required_class})")
    print("="*60)
    
    try:
        # Create test image
        test_img = create_test_image()
        
        files = {'image': ('test.jpg', test_img, 'image/jpeg')}
        data = {'required_class': required_class}
        
        response = requests.post(
            f'{BASE_URL}/validate-image',
            files=files,
            data=data,
            timeout=30
        )
        
        print(f"Status Code: {response.status_code}")
        result = response.json()
        
        print(f"Accepted: {result.get('accepted')}")
        print(f"Message: {result.get('message')}")
        print(f"Confidence: {result.get('confidence', 0):.2%}")
        print(f"Predicted Class: {result.get('predicted_class')}")
        print(f"Required Class: {result.get('required_class')}")
        
        if 'all_predictions' in result:
            print("\nTop 3 Predictions:")
            for pred in result['all_predictions'][:3]:
                print(f"  - {pred['class']}: {pred['confidence']:.2%}")
        
        if response.status_code == 200:
            print("✓ PASS: Validation completed successfully")
            return True
        else:
            print("✗ FAIL: Validation failed")
            return False
            
    except Exception as e:
        print(f"✗ FAIL: {str(e)}")
        return False

def test_backend_integration():
    """Test 4: Backend API integration"""
    print("\n" + "="*60)
    print("TEST 4: Backend Integration")
    print("="*60)
    
    try:
        # Test health endpoint
        response = requests.get(f'{BACKEND_URL}/health', timeout=5)
        print(f"Backend Health Status: {response.status_code}")
        
        if response.status_code == 200:
            print("✓ PASS: Backend is connected to TM service")
            return True
        else:
            print("✗ FAIL: Backend cannot connect to TM service")
            return False
            
    except requests.exceptions.ConnectionError:
        print("✗ FAIL: Backend not running")
        print("   Run: cd backend && npm start")
        return False
    except Exception as e:
        print(f"✗ FAIL: {str(e)}")
        return False

def test_validation_scenarios():
    """Test 5: Different validation scenarios"""
    print("\n" + "="*60)
    print("TEST 5: Validation Scenarios")
    print("="*60)
    
    scenarios = [
        ('pothole', 'Should validate pothole images'),
        ('garbage', 'Should validate garbage images'),
        ('water_leakage', 'Should validate water leakage images'),
    ]
    
    passed = 0
    total = len(scenarios)
    
    for required_class, description in scenarios:
        print(f"\nScenario: {description}")
        print(f"Required Class: {required_class}")
        
        try:
            test_img = create_test_image()
            files = {'image': ('test.jpg', test_img, 'image/jpeg')}
            data = {'required_class': required_class}
            
            response = requests.post(
                f'{BASE_URL}/validate-image',
                files=files,
                data=data,
                timeout=30
            )
            
            result = response.json()
            print(f"  Result: {result.get('message')}")
            print(f"  Confidence: {result.get('confidence', 0):.2%}")
            
            if response.status_code == 200:
                passed += 1
                print("  ✓ PASS")
            else:
                print("  ✗ FAIL")
                
        except Exception as e:
            print(f"  ✗ FAIL: {str(e)}")
    
    print(f"\nScenarios Passed: {passed}/{total}")
    return passed == total

def test_error_handling():
    """Test 6: Error handling"""
    print("\n" + "="*60)
    print("TEST 6: Error Handling")
    print("="*60)
    
    tests_passed = 0
    
    # Test 6.1: No image provided
    print("\n6.1: No image provided")
    try:
        response = requests.post(
            f'{BASE_URL}/validate-image',
            data={'required_class': 'pothole'},
            timeout=5
        )
        if response.status_code == 400:
            print("  ✓ PASS: Correctly rejected request without image")
            tests_passed += 1
        else:
            print("  ✗ FAIL: Should return 400 for missing image")
    except Exception as e:
        print(f"  ✗ FAIL: {str(e)}")
    
    # Test 6.2: No required_class provided
    print("\n6.2: No required_class provided")
    try:
        test_img = create_test_image()
        files = {'image': ('test.jpg', test_img, 'image/jpeg')}
        
        response = requests.post(
            f'{BASE_URL}/validate-image',
            files=files,
            timeout=5
        )
        if response.status_code == 400:
            print("  ✓ PASS: Correctly rejected request without required_class")
            tests_passed += 1
        else:
            print("  ✗ FAIL: Should return 400 for missing required_class")
    except Exception as e:
        print(f"  ✗ FAIL: {str(e)}")
    
    # Test 6.3: Invalid file type
    print("\n6.3: Invalid file type")
    try:
        files = {'image': ('test.txt', BytesIO(b'not an image'), 'text/plain')}
        data = {'required_class': 'pothole'}
        
        response = requests.post(
            f'{BASE_URL}/validate-image',
            files=files,
            data=data,
            timeout=5
        )
        if response.status_code in [400, 500]:
            print("  ✓ PASS: Correctly rejected invalid file type")
            tests_passed += 1
        else:
            print("  ✗ FAIL: Should reject invalid file types")
    except Exception as e:
        print(f"  ✗ FAIL: {str(e)}")
    
    print(f"\nError Handling Tests Passed: {tests_passed}/3")
    return tests_passed == 3

def run_all_tests():
    """Run all tests"""
    print("\n" + "="*60)
    print("TEACHABLE MACHINE VALIDATION SERVICE - TEST SUITE")
    print("="*60)
    
    results = []
    
    # Run tests
    results.append(("Health Check", test_health_check()))
    results.append(("Supported Classes", test_supported_classes()))
    results.append(("Image Validation", test_image_validation()))
    results.append(("Backend Integration", test_backend_integration()))
    results.append(("Validation Scenarios", test_validation_scenarios()))
    results.append(("Error Handling", test_error_handling()))
    
    # Summary
    print("\n" + "="*60)
    print("TEST SUMMARY")
    print("="*60)
    
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for test_name, result in results:
        status = "✓ PASS" if result else "✗ FAIL"
        print(f"{status}: {test_name}")
    
    print(f"\nTotal: {passed}/{total} tests passed")
    
    if passed == total:
        print("\n🎉 All tests passed! Your TM integration is working correctly.")
        return 0
    else:
        print(f"\n⚠️ {total - passed} test(s) failed. Please review the output above.")
        return 1

if __name__ == '__main__':
    exit_code = run_all_tests()
    sys.exit(exit_code)
