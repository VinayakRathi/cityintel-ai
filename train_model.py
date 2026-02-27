"""
CityIntel AI - Smart City Image Classification
Transfer Learning using MobileNetV2
Beginner Friendly Version
"""

import os
import numpy as np
import matplotlib.pyplot as plt
import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.models import Model
from tensorflow.keras.layers import Dense, GlobalAveragePooling2D
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint

# ==============================
# 1. SETTINGS
# ==============================

IMAGE_SIZE = 224
BATCH_SIZE = 32
EPOCHS = 20

TRAIN_DIR = "dataset/train"
TEST_DIR = "dataset/test"

# ==============================
# 2. DATA AUGMENTATION
# ==============================

train_datagen = ImageDataGenerator(
    rescale=1./255,          # Normalize pixels
    rotation_range=20,       # Rotation augmentation
    zoom_range=0.2,          # Zoom augmentation
    horizontal_flip=True,    # Flip images
    validation_split=0.2     # 20% for validation
)

test_datagen = ImageDataGenerator(rescale=1./255)

# ==============================
# 3. LOAD DATA FROM FOLDERS
# ==============================

train_generator = train_datagen.flow_from_directory(
    TRAIN_DIR,
    target_size=(IMAGE_SIZE, IMAGE_SIZE),
    batch_size=BATCH_SIZE,
    class_mode='categorical',
    subset='training'
)

validation_generator = train_datagen.flow_from_directory(
    TRAIN_DIR,
    target_size=(IMAGE_SIZE, IMAGE_SIZE),
    batch_size=BATCH_SIZE,
    class_mode='categorical',
    subset='validation'
)

test_generator = test_datagen.flow_from_directory(
    TEST_DIR,
    target_size=(IMAGE_SIZE, IMAGE_SIZE),
    batch_size=BATCH_SIZE,
    class_mode='categorical'
)

# ==============================
# 4. PRINT CLASS INFORMATION
# ==============================

class_labels = list(train_generator.class_indices.keys())
print("\nDetected Class Labels:", class_labels)

print("\nTotal Images Per Class:")
for class_name in class_labels:
    folder_path = os.path.join(TRAIN_DIR, class_name)
    total_images = len(os.listdir(folder_path))
    print(f"{class_name}: {total_images}")

# ==============================
# 5. LOAD PRETRAINED MODEL
# ==============================

base_model = MobileNetV2(
    weights='imagenet',
    include_top=False,
    input_shape=(IMAGE_SIZE, IMAGE_SIZE, 3)
)

# Freeze base layers
for layer in base_model.layers:
    layer.trainable = False

# ==============================
# 6. ADD CUSTOM LAYERS
# ==============================

x = base_model.output
x = GlobalAveragePooling2D()(x)
x = Dense(128, activation='relu')(x)
predictions = Dense(4, activation='softmax')(x)

model = Model(inputs=base_model.input, outputs=predictions)

# ==============================
# 7. COMPILE MODEL
# ==============================

model.compile(
    optimizer=Adam(),
    loss='categorical_crossentropy',
    metrics=['accuracy']
)

model.summary()

# ==============================
# 8. CALLBACKS
# ==============================

early_stop = EarlyStopping(
    monitor='val_loss',
    patience=5,
    restore_best_weights=True
)

checkpoint = ModelCheckpoint(
    "cityintel_model.h5",
    monitor='val_accuracy',
    save_best_only=True,
    verbose=1
)

# ==============================
# 9. TRAIN MODEL
# ==============================

history = model.fit(
    train_generator,
    validation_data=validation_generator,
    epochs=EPOCHS,
    callbacks=[early_stop, checkpoint]
)

# ==============================
# 10. PLOT ACCURACY GRAPH
# ==============================

plt.plot(history.history['accuracy'])
plt.plot(history.history['val_accuracy'])
plt.title('CityIntel AI - Training vs Validation Accuracy')
plt.xlabel('Epoch')
plt.ylabel('Accuracy')
plt.legend(['Training Accuracy', 'Validation Accuracy'])
plt.show()

print("\nTraining Complete! Best model saved as cityintel_model.h5")