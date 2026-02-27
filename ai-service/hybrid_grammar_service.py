"""
Hybrid Grammar Correction Service
Two-step correction pipeline:
1. LanguageTool API for spelling and grammar correction
2. OpenAI API for professional municipal rewriting and tone standardization
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import re
import os
import openai
import language_tool_python
from langdetect import detect, LangDetectException
from deep_translator import GoogleTranslator
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Hybrid Grammar Correction Service")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize OpenAI
openai.api_key = os.getenv("OPENAI_API_KEY")

# Initialize LanguageTool for grammar checking
try:
    tool = language_tool_python.LanguageTool('en-US')
except Exception as e:
    print(f"Warning: LanguageTool initialization failed: {e}")
    tool = None

class CorrectionRequest(BaseModel):
    text: str
    preserve_intent: bool = True

class CorrectionResponse(BaseModel):
    original: str
    languagetool_corrected: str
    final_corrected: str
    language_detected: str
    was_translated: bool
    corrections_made: int
    confidence: float

def detect_language(text: str) -> str:
    """Detect language of the input text"""
    try:
        lang = detect(text)
        return lang
    except LangDetectException:
        return 'en'  # Default to English if detection fails

def translate_to_english(text: str, source_lang: str) -> tuple[str, bool]:
    """Translate text from source language to English"""
    if source_lang == 'en':
        return text, False
    
    try:
        translator = GoogleTranslator(source=source_lang, target='en')
        translated = translator.translate(text)
        return translated, True
    except Exception as e:
        print(f"Translation error: {e}")
        return text, False

def step1_languagetool_correction(text: str) -> tuple[str, int]:
    """
    STEP 1: Use LanguageTool for spelling and grammar correction
    Returns corrected text and number of corrections made
    """
    if not tool:
        print("LanguageTool not available, skipping step 1")
        return text, 0
    
    try:
        # Get grammar and spelling errors
        matches = tool.check(text)
        
        # Apply corrections
        corrected = language_tool_python.utils.correct(text, matches)
        
        # Count corrections made
        corrections_count = len(matches)
        
        print(f"LanguageTool made {corrections_count} corrections")
        return corrected, corrections_count
        
    except Exception as e:
        print(f"LanguageTool error: {e}")
        return text, 0

def step2_openai_professional_rewrite(text: str) -> str:
    """
    STEP 2: Use OpenAI for professional municipal rewriting
    - Professional tone
    - Municipal terminology
    - Tone standardization
    - Remove informal language
    """
    if not openai.api_key:
        print("OpenAI API key not available, skipping step 2")
        return text
    
    try:
        prompt = f"""You are a professional municipal complaint processor. Your task is to rewrite the following complaint text to make it professional and suitable for municipal records.

RULES:
1. Keep the original meaning and intent intact
2. Use professional municipal terminology
3. Remove informal language and slang
4. Standardize tone to be respectful but clear
5. Do NOT add explanations or extra text
6. Return ONLY the rewritten complaint text
7. Ensure proper sentence structure and flow

Original complaint: "{text}"

Professional rewritten complaint:"""

        response = openai.ChatCompletion.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are a professional municipal complaint processor. Rewrite complaints to be professional and clear while preserving the original meaning."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=300,
            temperature=0.3
        )
        
        rewritten = response.choices[0].message.content.strip()
        
        # Clean up any unwanted formatting
        rewritten = re.sub(r'^["\']|["\']$', '', rewritten)  # Remove quotes
        rewritten = re.sub(r'\s+', ' ', rewritten)  # Normalize whitespace
        
        print(f"OpenAI rewrite completed")
        return rewritten
        
    except Exception as e:
        print(f"OpenAI error: {e}")
        return text

def calculate_confidence(original: str, languagetool_corrected: str, final_corrected: str, corrections_count: int) -> float:
    """Calculate confidence score for the correction process"""
    confidence = 1.0
    
    # Reduce confidence based on number of corrections needed
    if corrections_count > 0:
        confidence -= min(0.2, corrections_count * 0.05)
    
    # Reduce confidence if text changed significantly
    original_words = len(original.split())
    if original_words > 0:
        change_ratio = abs(len(final_corrected.split()) - original_words) / original_words
        confidence -= min(0.1, change_ratio * 0.2)
    
    # Ensure minimum confidence
    confidence = max(0.7, confidence)
    
    return round(confidence, 2)

@app.get("/")
async def root():
    return {
        "service": "Hybrid Grammar Correction Service",
        "status": "running",
        "version": "2.0.0",
        "pipeline": [
            "Step 1: LanguageTool spelling & grammar correction",
            "Step 2: OpenAI professional municipal rewriting"
        ]
    }

@app.post("/correct", response_model=CorrectionResponse)
async def correct_text(request: CorrectionRequest):
    """
    Hybrid correction pipeline:
    1. Detect language and translate if needed
    2. LanguageTool for spelling/grammar correction
    3. OpenAI for professional municipal rewriting
    """
    try:
        original_text = request.text
        
        if not original_text or len(original_text.strip()) == 0:
            raise HTTPException(status_code=400, detail="Text cannot be empty")
        
        # Language detection and translation
        detected_lang = detect_language(original_text)
        text, was_translated = translate_to_english(original_text, detected_lang)
        
        # STEP 1: LanguageTool correction
        languagetool_corrected, corrections_count = step1_languagetool_correction(text)
        
        # STEP 2: OpenAI professional rewriting
        final_corrected = step2_openai_professional_rewrite(languagetool_corrected)
        
        # Calculate confidence
        confidence = calculate_confidence(original_text, languagetool_corrected, final_corrected, corrections_count)
        
        return CorrectionResponse(
            original=original_text,
            languagetool_corrected=languagetool_corrected,
            final_corrected=final_corrected,
            language_detected=detected_lang,
            was_translated=was_translated,
            corrections_made=corrections_count,
            confidence=confidence
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Correction failed: {str(e)}")

@app.post("/correct-simple")
async def correct_text_simple(request: CorrectionRequest):
    """
    Simple correction endpoint returning only final corrected text
    """
    try:
        result = await correct_text(request)
        return {
            "original": result.original,
            "corrected": result.final_corrected,
            "language_detected": result.language_detected,
            "was_translated": result.was_translated,
            "corrections_made": result.corrections_made,
            "confidence": result.confidence
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    languagetool_status = "available" if tool else "unavailable"
    openai_status = "available" if openai.api_key else "unavailable"
    
    return {
        "status": "healthy",
        "service": "Hybrid Grammar Correction Service",
        "components": {
            "languagetool": languagetool_status,
            "openai": openai_status
        },
        "pipeline": [
            "Language detection & translation",
            "LanguageTool spelling & grammar correction",
            "OpenAI professional municipal rewriting"
        ]
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("HYBRID_GRAMMAR_PORT", 8003))
    uvicorn.run(app, host="0.0.0.0", port=port)