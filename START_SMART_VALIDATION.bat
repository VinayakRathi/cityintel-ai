@echo off
echo ========================================
echo Starting Smart Image Validation Service
echo ========================================
echo.
echo This service uses cityintel_model.h5 to validate
echo if uploaded images match the selected category.
echo.
echo Port: 8002
echo Model: models/cityintel_model.h5
echo.

cd ai-service
python smart_validation_service.py

pause
