import requests
import json

# Test the AI Complaint Processor Service
BASE_URL = "http://localhost:8002"

def test_health():
    """Test health endpoint"""
    print("\n=== Testing Health Endpoint ===")
    response = requests.get(f"{BASE_URL}/health")
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")

def test_english_complaint():
    """Test English complaint with grammar errors"""
    print("\n=== Testing English Complaint (Grammar Errors) ===")
    data = {
        "description": "there is big pothole in road near my house its very dangerous plz fix it asap"
    }
    response = requests.post(f"{BASE_URL}/process-complaint", json=data)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")

def test_hindi_complaint():
    """Test Hindi complaint (will be translated)"""
    print("\n=== Testing Hindi Complaint (Translation) ===")
    data = {
        "description": "मेरे घर के पास सड़क पर बहुत बड़ा गड्ढा है। यह बहुत खतरनाक है। कृपया इसे ठीक करें।"
    }
    response = requests.post(f"{BASE_URL}/process-complaint", json=data)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")

def test_profanity_complaint():
    """Test complaint with profanity"""
    print("\n=== Testing Complaint with Profanity ===")
    data = {
        "description": "The damn streetlight is not working for weeks!!! This is stupid and the authorities are idiots!!!"
    }
    response = requests.post(f"{BASE_URL}/process-complaint", json=data)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")

def test_water_complaint():
    """Test water-related complaint"""
    print("\n=== Testing Water Complaint ===")
    data = {
        "description": "water pipe burst near my house water is flowing on road plz send someone urgently"
    }
    response = requests.post(f"{BASE_URL}/process-complaint", json=data)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")

def test_garbage_complaint():
    """Test garbage-related complaint"""
    print("\n=== Testing Garbage Complaint ===")
    data = {
        "description": "garbage not collected for 5 days bad smell everywhere plz clean it"
    }
    response = requests.post(f"{BASE_URL}/process-complaint", json=data)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")

def test_short_complaint():
    """Test very short complaint"""
    print("\n=== Testing Short Complaint ===")
    data = {
        "description": "pothole"
    }
    response = requests.post(f"{BASE_URL}/process-complaint", json=data)
    print(f"Status: {response.status_code}")
    if response.status_code == 400:
        print(f"Error (Expected): {response.json()}")
    else:
        print(f"Response: {json.dumps(response.json(), indent=2)}")

if __name__ == "__main__":
    print("=" * 60)
    print("AI COMPLAINT PROCESSOR SERVICE - TEST SUITE")
    print("=" * 60)
    
    try:
        test_health()
        test_english_complaint()
        test_hindi_complaint()
        test_profanity_complaint()
        test_water_complaint()
        test_garbage_complaint()
        test_short_complaint()
        
        print("\n" + "=" * 60)
        print("ALL TESTS COMPLETED")
        print("=" * 60)
    except requests.exceptions.ConnectionError:
        print("\n❌ ERROR: Cannot connect to service at http://localhost:8002")
        print("Please start the service first:")
        print("  cd ai-service")
        print("  python complaint_processor_service.py")
    except Exception as e:
        print(f"\n❌ ERROR: {e}")
