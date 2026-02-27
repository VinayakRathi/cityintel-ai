"""
Test script for strict validation service
Usage: python test_strict_validation.py <image_path> <required_class>
"""

import sys
import requests
import os

API_URL = 'http://localhost:8001'

def test_validation(image_path, required_class):
    """Test the strict validation endpoint"""
    
    print('🧪 Testing Strict Image Validation')
    print('=' * 60)
    print(f'📁 Image: {image_path}')
    print(f'🎯 Required Class: {required_class}')
    print('=' * 60)
    
    # Check if file exists
    if not os.path.exists(image_path):
        print(f'❌ File not found: {image_path}')
        return
    
    # Prepare request
    with open(image_path, 'rb') as f:
        files = {'image': f}
        data = {'required_class': required_class}
        
        print('\n⏳ Sending validation request...\n')
        
        try:
            response = requests.post(
                f'{API_URL}/validate-image',
                files=files,
                data=data,
                timeout=30
            )
            
            result = response.json()
            
            # Display results
            print('📊 VALIDATION RESULTS')
            print('=' * 60)
            print(f"Status: {'✅ SUCCESS' if result.get('success') else '❌ FAILED'}")
            print(f"Message: {result.get('message')}")
            
            if 'data' in result:
                data = result['data']
                print('\n📋 Details:')
                print(f"  Accepted: {'✅ YES' if data.get('accepted') else '❌ NO'}")
                print(f"  Confidence: {data.get('confidence', 0) * 100:.1f}%")
                
                if 'processing_time' in data:
                    print(f"  Processing Time: {data['processing_time']}s")
                
                if data.get('detected_objects'):
                    print(f"\n🔍 Detected Objects ({len(data['detected_objects'])}):")
                    for i, obj in enumerate(data['detected_objects'], 1):
                        print(f"  {i}. {obj['class']} - {obj['confidence'] * 100:.1f}% confidence")
                else:
                    print('\n🔍 No objects detected')
                
                if 'reason' in data:
                    print(f"\n💡 Reason: {data['reason']}")
            
            print('=' * 60)
            
        except requests.exceptions.ConnectionError:
            print('❌ Could not connect to validation service')
            print('Make sure the service is running: python strict_validation_service.py')
        except Exception as e:
            print(f'❌ Error: {e}')

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print('Usage: python test_strict_validation.py <image_path> <required_class>')
        print('\nExamples:')
        print('  python test_strict_validation.py test-garbage.jpg garbage')
        print('  python test_strict_validation.py test-dog.jpg dog')
        print('\nSupported classes:')
        print('  garbage, pothole, dog, cat, cow, car, person, bicycle, traffic_light, bench, chair')
        sys.exit(1)
    
    image_path = sys.argv[1]
    required_class = sys.argv[2]
    
    test_validation(image_path, required_class)
