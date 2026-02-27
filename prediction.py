"""
CityIntel AI - Prediction Script
"""

import sys
import cv2
import numpy as np
import tensorflow as tf

MODEL_PATH = "cityintel_model.h5"

# Load model
model = tf.keras.models.load_model(MODEL_PATH)

# IMPORTANT: Update if folder names change
CLASS_NAMES = ['electricity', 'road', 'sanitation', 'water']

def predict_image(image_path):
    # Read image using OpenCV
    image = cv2.imread(image_path)

    if image is None:
        print("Error: Image not found.")
        return

    # Resize to 224x224
    image = cv2.resize(image, (224, 224))

    # Normalize
    image = image / 255.0

    # Expand dimensions
    image = np.expand_dims(image, axis=0)

    # Predict
    predictions = model.predict(image)
    confidence = np.max(predictions) * 100
    class_index = np.argmax(predictions)
    department = CLASS_NAMES[class_index]

    print(f"\nPredicted Department: {department.upper()}")
    print(f"Confidence: {confidence:.2f}%")

    if confidence < 60:
        print("Manual Review Required")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python prediction.py image_path")
    else:
        predict_image(sys.argv[1])