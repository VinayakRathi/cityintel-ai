from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import re
from langdetect import detect, LangDetectException
from deep_translator import GoogleTranslator
import language_tool_python

app = FastAPI(title="AI Complaint Normalizer Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize grammar checker (English)
try:
    grammar_tool = language_tool_python.LanguageTool('en-US')
except Exception as e:
    print(f"Warning: Grammar tool initialization failed: {e}")
    grammar_tool = None

# Profanity word list (expandable)
PROFANITY_WORDS = [
    'damn', 'hell', 'crap', 'shit', 'fuck', 'ass', 'bastard', 'bitch',
    'idiot', 'stupid', 'dumb', 'moron', 'fool', 'jerk', 'wtf', 'omg',
    # Hindi profanity (transliterated)
    'chutiya', 'madarchod', 'bhenchod', 'gandu', 'harami', 'kamina',
    'saala', 'kutta', 'kutte', 'bewakoof', 'pagal', 'ullu'
]

class ComplaintRequest(BaseModel):
    description: str

class ComplaintResponse(BaseModel):
    originalDescription: str
    processedDescription: str
    languageDetected: str
    containsProfanity: bool
    wasTranslated: bool
    grammarCorrected: bool
    profanityRemoved: bool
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

def correct_grammar(text: str) -> tuple[str, bool]:
    """Correct grammar and spelling using LanguageTool"""
    if not grammar_tool:
        return text, False
    
    try:
        matches = grammar_tool.check(text)
        corrected = language_tool_python.utils.correct(text, matches)
        
        # Check if any corrections were made
        grammar_corrected = (corrected != text)
        
        return corrected, grammar_corrected
    except Exception as e:
        print(f"Grammar correction error: {e}")
        return text, False

def detect_and_remove_profanity(text: str) -> tuple[str, bool]:
    """Detect and remove profanity from text"""
    contains_profanity = False
    cleaned_text = text
    
    # Check for profanity (case-insensitive)
    for word in PROFANITY_WORDS:
        pattern = re.compile(r'\b' + re.escape(word) + r'\b', re.IGNORECASE)
        if pattern.search(cleaned_text):
            contains_profanity = True
            # Replace with neutral language
            cleaned_text = pattern.sub('[inappropriate language removed]', cleaned_text)
    
    # Remove excessive punctuation (!!!, ???, etc.)
    cleaned_text = re.sub(r'([!?.]){3,}', r'\1\1', cleaned_text)
    
    # Remove ALL CAPS shouting (convert to sentence case)
    if cleaned_text.isupper() and len(cleaned_text) > 10:
        cleaned_text = cleaned_text.capitalize()
        contains_profanity = True  # Flag as unprofessional
    
    return cleaned_text, contains_profanity

def format_professional_statement(text: str) -> str:
    """Format text into a professional municipal complaint statement"""
    
    # Remove extra whitespace
    text = re.sub(r'\s+', ' ', text).strip()
    
    # Capitalize first letter
    if text:
        text = text[0].upper() + text[1:]
    
    # Ensure proper sentence ending
    if text and not text[-1] in '.!?':
        text += '.'
    
    # Professional terminology replacements
    replacements = {
        r'\bplz\b': 'please',
        r'\bpls\b': 'please',
        r'\bu\b': 'you',
        r'\bur\b': 'your',
        r'\br\b': 'are',
        r'\bthnx\b': 'thank you',
        r'\basap\b': 'as soon as possible',
        r'\bim\b': "I'm",
        r'\bdont\b': "don't",
        r'\bcant\b': "can't",
        r'\bwont\b': "won't",
        r'\bisnt\b': "isn't",
        r'\barent\b': "aren't",
        r'\bdidnt\b': "didn't",
        r'\bhasnt\b': "hasn't",
        r'\bhavent\b': "haven't",
        # Municipal terminology
        r'\bbad smell\b': 'hazardous odor',
        r'\bstink\b': 'foul odor',
        r'\bwater stuck\b': 'waterlogging',
        r'\bno water\b': 'water supply disruption',
        r'\bpipe burst\b': 'pipeline rupture',
        r'\bgarbage everywhere\b': 'accumulation of municipal solid waste',
        r'\btrash\b': 'solid waste',
        r'\bdirty\b': 'unhygienic conditions',
        r'\bbig hole\b': 'significant road cavity',
        r'\bhole in road\b': 'road surface depression',
        r'\bbroken road\b': 'damaged road infrastructure',
        r'\bno light\b': 'streetlight malfunction',
        r'\bwire hanging\b': 'exposed electrical wiring',
        r'\bdrain blocked\b': 'drainage system obstruction',
        r'\bvery bad\b': 'severely deteriorated',
        r'\bnot working\b': 'non-functional',
        r'\bplease fix\b': 'requires immediate rectification',
        r'\burgent\b': 'requires immediate attention',
        r'\bdangerous\b': 'poses safety hazard'
    }
    
    for pattern, replacement in replacements.items():
        text = re.sub(pattern, replacement, text, flags=re.IGNORECASE)
    
    # Add professional framing if too short
    word_count = len(text.split())
    if word_count < 15:
        text = f"This is to bring to your attention that {text.lower()} This matter requires prompt inspection and necessary corrective action by the concerned department."
    
    # Add context based on keywords
    text_lower = text.lower()
    
    if 'pothole' in text_lower or 'road' in text_lower:
        if 'safety' not in text_lower and 'hazard' not in text_lower:
            text += ' This poses a safety hazard to vehicular traffic and pedestrians.'
    
    if 'water' in text_lower and 'leak' in text_lower:
        if 'wastage' not in text_lower:
            text += ' This results in significant water wastage and requires urgent repair.'
    
    if 'garbage' in text_lower or 'waste' in text_lower:
        if 'health' not in text_lower and 'hygiene' not in text_lower:
            text += ' This creates unhygienic conditions and poses public health concerns.'
    
    if 'electric' in text_lower or 'wire' in text_lower:
        if 'safety' not in text_lower and 'hazard' not in text_lower:
            text += ' This constitutes an electrical safety hazard requiring immediate attention.'
    
    # Final cleanup
    text = re.sub(r'\s+', ' ', text)
    text = re.sub(r'\.\.+', '.', text)
    text = re.sub(r'\s\.', '.', text)
    
    return text.strip()

@app.post("/process-complaint", response_model=ComplaintResponse)
async def process_complaint(request: ComplaintRequest):
    """
    AI-powered complaint processor:
    1. Detect language
    2. Translate to English if needed
    3. Correct grammar and spelling
    4. Remove profanity
    5. Format as professional statement
    """
    try:
        original_text = request.description.strip()
        
        if not original_text:
            raise HTTPException(status_code=400, detail="Description cannot be empty")
        
        if len(original_text) < 10:
            raise HTTPException(status_code=400, detail="Description too short. Please provide at least 10 characters.")
        
        # Step 1: Detect language
        detected_lang = detect_language(original_text)
        print(f"Detected language: {detected_lang}")
        
        # Step 2: Translate if not English
        processed_text, was_translated = translate_to_english(original_text, detected_lang)
        print(f"Translation: {was_translated}, Text: {processed_text[:100]}")
        
        # Step 3: Remove profanity
        processed_text, contains_profanity = detect_and_remove_profanity(processed_text)
        print(f"Profanity detected: {contains_profanity}")
        
        # Step 4: Correct grammar
        processed_text, grammar_corrected = correct_grammar(processed_text)
        print(f"Grammar corrected: {grammar_corrected}")
        
        # Step 5: Format as professional statement
        processed_text = format_professional_statement(processed_text)
        
        # Calculate confidence score
        confidence = 0.95
        if detected_lang != 'en':
            confidence -= 0.1
        if contains_profanity:
            confidence -= 0.05
        if len(original_text) < 20:
            confidence -= 0.1
        
        confidence = max(0.5, min(1.0, confidence))
        
        return ComplaintResponse(
            originalDescription=original_text,
            processedDescription=processed_text,
            languageDetected=detected_lang,
            containsProfanity=contains_profanity,
            wasTranslated=was_translated,
            grammarCorrected=grammar_corrected,
            profanityRemoved=contains_profanity,
            confidence=round(confidence, 2)
        )
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error processing complaint: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to process complaint: {str(e)}")

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "AI Complaint Normalizer",
        "features": [
            "Language Detection",
            "Hindi to English Translation",
            "Grammar & Spelling Correction",
            "Profanity Filtering",
            "Professional Formatting"
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
