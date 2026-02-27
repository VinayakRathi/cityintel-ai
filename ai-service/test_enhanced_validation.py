"""
Test Enhanced Image Validation System
Tests category detection and validation for various issue types
"""

import requests
import os
from PIL import Image, ImageDraw, ImageFont
import io

# Configuration
API_URL = "http://localhost:8001"
TEST_IMAGES_DIR = "test_images"

# Ensure test images directory exists
os.makedirs(TEST_IMAGES_DIR, exist_ok=True)

def create_test_image(text, filename, size=(800, 600), color='white', text_color='black'):
    """Create a simple test image with text"""
    img = Image.new('RGB', size, color=color)
    draw = ImageDraw.Draw(img)
    
    # Try to use a font, fallback to default if not available
    try:
        font = ImageFont.truetype("arial.ttf", 40)
    except:
        font = ImageFont.load_default()
    
    # Calculate text position (center)
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    position = ((size[0] - text_width) // 2, (size[1] - text_height) // 2)
    
    draw.text(position, text, fill=text_color, font=font)
    
    filepath = os.path.join(TEST_IMAGES_DIR, filename)
    img.save(filepath)
    return filepath

def test_validation(image_path, required_class, description):
    """Test image validation"""
    print(f"\n{'='*80}")
    print(f"TEST: {description}")
    print(f"Required Class: {required_class}")
    print(f"Image: {image_path}")
    print(f"{'='*80}")
    
    try:
        with open(image_path, 'rb') as f:
            files = {'image': f}
            data = {'required_class': required_class}
            
            response = requests.post(
                f"{API_URL}/validate-image",
                files=files,
                data=data,
                timeout=30
            )
            
            result = response.json()
            
            if result.get('success'):
                print(f"✅ ACCEPTED")
                print(f"   Message: {result.get('message')}")
                if result.get('data'):
                    print(f"   Confidence: {result['data'].get('confidence', 0):.3f}")
                    print(f"   Detected Objects: {result['data'].get('detected_objects', [])}")
            else:
                print(f"❌ REJECTED")
                print(f"   Message: {result.get('message')}")
                if result.get('data'):
                    print(f"   Reason: {result['data'].get('reason')}")
                    print(f"   Detected Objects: {result['data'].get('detected_objects', [])}")
            
            return result
            
    except requests.exceptions.ConnectionError:
        print(f"❌ ERROR: Cannot connect to AI service at {API_URL}")
        print(f"   Make sure the service is running: python strict_validation_service.py")
        return None
    except Exception as e:
        print(f"❌ ERROR: {str(e)}")
        return None

def check_service_health():
    """Check if validation service is running"""
    print("\n" + "="*80)
    print("CHECKING SERVICE HEALTH")
    print("="*80)
    
    try:
        response = requests.get(f"{API_URL}/health", timeout=5)
        if response.status_code == 200:
            data = response.json()
            print("✅ Service is healthy")
            print(f"   Status: {data.get('status')}")
            print(f"   Service: {data.get('service')}")
            print(f"   Model: {data.get('model')}")
            print(f"   Min Confidence: {data.get('min_confidence')}")
            print(f"   Min Resolution: {data.get('min_resolution')}")
            return True
        else:
            print(f"❌ Service returned status code: {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print(f"❌ Cannot connect to service at {API_URL}")
        print(f"   Start the service: python strict_validation_service.py")
        return False
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return False

def get_supported_classes():
    """Get list of supported classes"""
    print("\n" + "="*80)
    print("SUPPORTED CLASSES")
    print("="*80)
    
    try:
        response = requests.get(f"{API_URL}/supported-classes", timeout=5)
        if response.status_code == 200:
            data = response.json()
            if data.get('success'):
                classes = data.get('supported_classes', [])
                print(f"✅ Found {len(classes)} supported classes:")
                for cls in classes:
                    mapping = data.get('class_mapping', {}).get(cls, [])
                    print(f"   - {cls}: {mapping}")
                return classes
        return []
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return []

def run_tests():
    """Run all validation tests"""
    
    # Check service health first
    if not check_service_health():
        print("\n⚠️  Service is not available. Please start it first.")
        return
    
    # Get supported classes
    get_supported_classes()
    
    print("\n" + "="*80)
    print("CREATING TEST IMAGES")
    print("="*80)
    
    # Create test images
    test_cases = [
        # Valid cases
        {
            'text': 'GARBAGE\nBottles & Waste',
            'filename': 'garbage_test.jpg',
            'required_class': 'garbage',
            'description': 'Garbage issue with visible waste',
            'color': 'lightgray'
        },
        {
            'text': 'WATER LEAK\nFlooding',
            'filename': 'water_test.jpg',
            'required_class': 'water',
            'description': 'Water issue with flooding context',
            'color': 'lightblue'
        },
        {
            'text': 'POTHOLE\nRoad Damage',
            'filename': 'pothole_test.jpg',
            'required_class': 'pothole',
            'description': 'Pothole with road context',
            'color': 'gray'
        },
        {
            'text': 'STREET LIGHT\nNot Working',
            'filename': 'electricity_test.jpg',
            'required_class': 'electricity',
            'description': 'Electrical issue with light pole',
            'color': 'yellow'
        },
        
        # Invalid cases (mismatched)
        {
            'text': 'RANDOM IMAGE\nNot Related',
            'filename': 'random_test.jpg',
            'required_class': 'garbage',
            'description': 'Random image for garbage issue (should reject)',
            'color': 'pink'
        },
        {
            'text': 'SELFIE\nPerson Photo',
            'filename': 'selfie_test.jpg',
            'required_class': 'water',
            'description': 'Selfie for water issue (should reject)',
            'color': 'lightgreen'
        }
    ]
    
    # Create test images
    for test_case in test_cases:
        filepath = create_test_image(
            test_case['text'],
            test_case['filename'],
            color=test_case['color']
        )
        print(f"✅ Created: {filepath}")
    
    # Run validation tests
    print("\n" + "="*80)
    print("RUNNING VALIDATION TESTS")
    print("="*80)
    
    results = []
    for test_case in test_cases:
        filepath = os.path.join(TEST_IMAGES_DIR, test_case['filename'])
        result = test_validation(
            filepath,
            test_case['required_class'],
            test_case['description']
        )
        results.append({
            'test_case': test_case,
            'result': result
        })
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    
    total = len(results)
    successful = sum(1 for r in results if r['result'] is not None)
    
    print(f"Total Tests: {total}")
    print(f"Successful: {successful}")
    print(f"Failed: {total - successful}")
    
    print("\n📝 NOTE: These are synthetic test images.")
    print("   For real validation, use actual photos of city issues.")
    print("   The AI detects real objects (bottles, vehicles, people, etc.)")
    print("   Text-only images will likely be rejected unless they contain detectable objects.")

if __name__ == "__main__":
    print("="*80)
    print("ENHANCED IMAGE VALIDATION TEST SUITE")
    print("="*80)
    print("\nThis script tests the enhanced image validation system.")
    print("It creates test images and validates them against different categories.")
    print("\nMake sure the AI service is running on port 8001:")
    print("  python strict_validation_service.py")
    
    input("\nPress Enter to start tests...")
    
    run_tests()
    
    print("\n" + "="*80)
    print("TESTS COMPLETED")
    print("="*80)
    print("\nTest images saved in:", TEST_IMAGES_DIR)
    print("\nTo test with real images:")
    print("  1. Place real issue photos in test_images/")
    print("  2. Modify test_cases in this script")
    print("  3. Run again")
