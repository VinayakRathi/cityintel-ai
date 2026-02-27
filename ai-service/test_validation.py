"""
Test script for image validation service
"""
import requests
import os
import sys

# Configuration
AI_SERVICE_URL = "http://localhost:5001"
BACKEND_URL = "http://localhost:5000"

def test_ai_service_health():
    """Test if AI service is running"""
    print("\n=== Testing AI Service Health ===")
    try:
        response = requests.get(f"{AI_SERVICE_URL}/health", timeout=5)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        return response.status_code == 200
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_supported_classes():
    """Test getting supported classes"""
    print("\n=== Testing Supported Classes ===")
    try:
        response = requests.get(f"{AI_SERVICE_URL}/supported-classes", timeout=5)
        data = response.json()
        print(f"Status Code: {response.status_code}")
        print(f"Number of classes: {len(data.get('classes', []))}")
        print(f"Sample classes: {data.get('classes', [])[:10]}")
        return response.status_code == 200
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_image_validation(image_path, required_class):
    """Test image validation with a sample image"""
    print(f"\n=== Testing Image Validation ===")
    print(f"Image: {image_path}")
    print(f"Required Class: {required_class}")
    
    if not os.path.exists(image_path):
        print(f"❌ Image file not found: {image_path}")
        return False
    
    try:
        with open(image_path, 'rb') as img_file:
            files = {'image': img_file}
            data = {'required_class': required_class}
            
            response = requests.post(
                f"{AI_SERVICE_URL}/validate-image",
                files=files,
                data=data,
                timeout=30
            )
            
            print(f"Status Code: {response.status_code}")
            result = response.json()
            print(f"Response: {result}")
            
            if result.get('accepted'):
                print(f"✅ Image ACCEPTED")
                print(f"   Confidence: {result.get('confidence', 0):.2f}")
            else:
                print(f"❌ Image REJECTED")
                print(f"   Reason: {result.get('message')}")
            
            return True
            
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_backend_health():
    """Test if backend service is running"""
    print("\n=== Testing Backend Health ===")
    try:
        response = requests.get(f"{BACKEND_URL}/api/image-validation/health", timeout=5)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        return response.status_code == 200
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_backend_validation(image_path, required_class):
    """Test image validation through backend"""
    print(f"\n=== Testing Backend Validation ===")
    print(f"Image: {image_path}")
    print(f"Required Class: {required_class}")
    
    if not os.path.exists(image_path):
        print(f"❌ Image file not found: {image_path}")
        return False
    
    try:
        with open(image_path, 'rb') as img_file:
            files = {'image': img_file}
            data = {'required_class': required_class}
            
            response = requests.post(
                f"{BACKEND_URL}/api/image-validation/validate",
                files=files,
                data=data,
                timeout=30
            )
            
            print(f"Status Code: {response.status_code}")
            result = response.json()
            print(f"Response: {result}")
            
            if result.get('success') and result.get('data', {}).get('accepted'):
                print(f"✅ Image ACCEPTED")
                print(f"   Message: {result.get('message')}")
            else:
                print(f"❌ Image REJECTED")
                print(f"   Message: {result.get('message')}")
            
            return True
            
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def run_all_tests():
    """Run all tests"""
    print("=" * 60)
    print("IMAGE VALIDATION SYSTEM - TEST SUITE")
    print("=" * 60)
    
    # Test AI Service
    ai_health = test_ai_service_health()
    if not ai_health:
        print("\n⚠️  AI Service is not running. Start it with:")
        print("   python image_validation_service.py")
        return
    
    test_supported_classes()
    
    # Test Backend
    backend_health = test_backend_health()
    if not backend_health:
        print("\n⚠️  Backend is not running or route not configured.")
        print("   Make sure to add the route to server.js")
    
    # Test with sample image (if provided)
    if len(sys.argv) > 1:
        image_path = sys.argv[1]
        required_class = sys.argv[2] if len(sys.argv) > 2 else "person"
        
        test_image_validation(image_path, required_class)
        
        if backend_health:
            test_backend_validation(image_path, required_class)
    else:
        print("\n" + "=" * 60)
        print("To test with an image, run:")
        print("python test_validation.py <image_path> <required_class>")
        print("\nExample:")
        print("python test_validation.py test_image.jpg person")
        print("=" * 60)

if __name__ == "__main__":
    run_all_tests()
