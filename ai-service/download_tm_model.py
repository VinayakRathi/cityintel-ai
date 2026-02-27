"""
Download Teachable Machine model files
Run this script to download your model from Teachable Machine
"""
import requests
import json
import os

MODEL_URL = 'https://teachablemachine.withgoogle.com/models/Q1rPR67bI/'

def download_model():
    """Download model files from Teachable Machine"""
    print("="*60)
    print("Teachable Machine Model Downloader")
    print("="*60)
    print()
    
    # Create directory if needed
    os.makedirs('model', exist_ok=True)
    
    try:
        # Download metadata.json
        print("[1/3] Downloading metadata.json...")
        metadata_url = MODEL_URL + 'metadata.json'
        response = requests.get(metadata_url, timeout=30)
        
        if response.status_code == 200:
            metadata = response.json()
            
            # Save metadata
            with open('model/metadata.json', 'w') as f:
                json.dump(metadata, f, indent=2)
            
            # Extract and save labels
            labels = [label['name'] for label in metadata.get('labels', [])]
            with open('labels.txt', 'w') as f:
                for i, label in enumerate(labels):
                    f.write(f"{i} {label}\n")
            
            print(f"   ✓ Found {len(labels)} classes: {labels}")
            print(f"   ✓ Saved to: labels.txt")
        else:
            print(f"   ✗ Failed to download metadata (status: {response.status_code})")
            return False
        
        # Download model.json
        print("\n[2/3] Downloading model.json...")
        model_json_url = MODEL_URL + 'model.json'
        response = requests.get(model_json_url, timeout=30)
        
        if response.status_code == 200:
            with open('model/model.json', 'wb') as f:
                f.write(response.content)
            print("   ✓ Saved to: model/model.json")
        else:
            print(f"   ✗ Failed to download model.json (status: {response.status_code})")
            return False
        
        # Download weights
        print("\n[3/3] Downloading model weights...")
        
        # Try different weight file names
        weight_files = [
            'group1-shard1of1.bin',
            'weights.bin',
            'model.weights.bin'
        ]
        
        weights_downloaded = False
        for weight_file in weight_files:
            weights_url = MODEL_URL + weight_file
            try:
                response = requests.get(weights_url, timeout=30)
                if response.status_code == 200:
                    with open(f'model/{weight_file}', 'wb') as f:
                        f.write(response.content)
                    print(f"   ✓ Saved to: model/{weight_file}")
                    weights_downloaded = True
                    break
            except:
                continue
        
        if not weights_downloaded:
            print("   ⚠ Could not download weights automatically")
            print("   Please download manually from Teachable Machine:")
            print(f"   1. Go to: {MODEL_URL}")
            print("   2. Export Model → TensorFlow → Keras")
            print("   3. Download and extract to ai-service/")
            return False
        
        print("\n" + "="*60)
        print("✓ Model downloaded successfully!")
        print("="*60)
        print("\nNext steps:")
        print("1. Restart the TM service")
        print("2. Run: python test_teachable_machine.py")
        print()
        return True
        
    except Exception as e:
        print(f"\n✗ Error: {str(e)}")
        print("\nManual download instructions:")
        print("1. Go to: https://teachablemachine.withgoogle.com/")
        print("2. Open your project")
        print("3. Click 'Export Model'")
        print("4. Select 'TensorFlow' → 'Keras'")
        print("5. Download the model")
        print("6. Extract keras_model.h5 and labels.txt to ai-service/")
        return False

if __name__ == '__main__':
    download_model()
