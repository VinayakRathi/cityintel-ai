"""
Test script for CityIntel Department Prediction Service
Tests the cityintel_model.h5 integration
"""

import requests
import json
import sys

# Configuration
AI_SERVICE_URL = "http://localhost:8000"

def test_health_check():
    """Test if service is running and model is loaded"""
    print("=" * 60)
    print("TEST 1: Health Check")
    print("=" * 60)
    
    try:
        response = requests.get(f"{AI_SERVICE_URL}/health", timeout=5)
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Service Status: {data['status']}")
            print(f"✅ Model Loaded: {data['model_loaded']}")
            print(f"📁 Model Path: {data['model_path']}")
            print(f"📊 Input Size: {data['input_size']}")
            print(f"🏷️ Classes: {data['classes']}")
            return data['model_loaded']
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
            
    except requests.exceptions.ConnectionError:
        print("❌ Cannot connect to AI service. Is it running?")
        print("💡 Start it with: python ai-service/main.py")
        return False
    except Exception as e:
        print(f"❌ Health check error: {str(e)}")
        return False

def test_department_prediction(image_url):
    """Test department prediction with a sample image"""
    print("\n" + "=" * 60)
    print("TEST 2: Department Prediction")
    print("=" * 60)
    print(f"🔍 Testing with image: {image_url}")
    
    try:
        payload = {
            "image_url": image_url
        }
        
        response = requests.post(
            f"{AI_SERVICE_URL}/predict-department-from-image",
            json=payload,
            timeout=15
        )
        
        if response.status_code == 200:
            data = response.json()
            print(f"\n✅ Prediction Successful!")
            print(f"🏢 Department: {data['department']}")
            print(f"📊 Confidence: {data['confidence']*100:.2f}%")
            print(f"🤖 Model Loaded: {data['model_loaded']}")
            print(f"\n📈 All Predictions:")
            for dept, conf in data['all_predictions'].items():
                print(f"   {dept}: {conf*100:.2f}%")
            
            # Check if manual review is required
            if data['confidence'] < 0.60:
                print(f"\n⚠️ Status: Manual Review Required (confidence < 60%)")
            else:
                print(f"\n✅ Status: Auto-Assigned (confidence >= 60%)")
            
            return True
        else:
            print(f"❌ Prediction failed: {response.status_code}")
            print(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Prediction error: {str(e)}")
        return False

def main():
    """Run all tests"""
    print("\n" + "=" * 60)
    print("🧪 CityIntel Department Prediction - Test Suite")
    print("=" * 60)
    
    # Test 1: Health Check
    model_loaded = test_health_check()
    
    if not model_loaded:
        print("\n" + "=" * 60)
        print("❌ TESTS FAILED: Model not loaded")
        print("=" * 60)
        print("\n📝 Troubleshooting:")
        print("1. Ensure cityintel_model.h5 is in models/ directory")
        print("2. Check if AI service is running: python ai-service/main.py")
        print("3. Verify TensorFlow is installed: pip install -r ai-service/requirements_department.txt")
        sys.exit(1)
    
    # Test 2: Department Prediction
    # Use a sample image URL (replace with actual uploaded image)
    sample_image_url = "http://localhost:3000/uploads/evidence_1772101937022_b85a1.jpeg"
    
    print(f"\n💡 Using sample image: {sample_image_url}")
    print(f"💡 Replace with your own image URL for testing")
    
    prediction_success = test_department_prediction(sample_image_url)
    
    # Summary
    print("\n" + "=" * 60)
    if prediction_success:
        print("✅ ALL TESTS PASSED")
    else:
        print("⚠️ SOME TESTS FAILED")
    print("=" * 60)
    
    print("\n📝 Next Steps:")
    print("1. Upload a complaint image through the frontend")
    print("2. Check backend logs for AI prediction results")
    print("3. Verify department is auto-assigned in database")
    print("4. Test with different image types (road, water, electricity, sanitation)")

if __name__ == "__main__":
    main()
