"""
AI-Powered Grammar and Spelling Correction Service
Automatically corrects spelling and grammar in user complaints
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import re
from textblob import TextBlob
import language_tool_python
from dotenv import load_dotenv
import os

load_dotenv()

app = FastAPI(title="Grammar Correction Service")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize LanguageTool for grammar checking
tool = language_tool_python.LanguageTool('en-US')

class CorrectionRequest(BaseModel):
    text: str
    preserve_intent: bool = True

class CorrectionResponse(BaseModel):
    original: str
    corrected: str
    corrections: list
    confidence: float

def preprocess_text(text: str) -> str:
    """Clean and normalize input text"""
    # Remove extra whitespace
    text = re.sub(r'\s+', ' ', text.strip())
    # Ensure first letter is capitalized
    if text:
        text = text[0].upper() + text[1:]
    return text

def correct_spelling(text: str) -> tuple:
    """Correct spelling using TextBlob"""
    blob = TextBlob(text)
    corrected = str(blob.correct())
    
    spelling_changes = []
    original_words = text.split()
    corrected_words = corrected.split()
    
    for i, (orig, corr) in enumerate(zip(original_words, corrected_words)):
        if orig.lower() != corr.lower():
            spelling_changes.append({
                "type": "spelling",
                "original": orig,
                "corrected": corr,
                "position": i
            })
    
    return corrected, spelling_changes

def correct_grammar(text: str) -> tuple:
    """Correct grammar using LanguageTool"""
    matches = tool.check(text)
    corrected = language_tool_python.utils.correct(text, matches)
    
    grammar_changes = []
    for match in matches:
        if match.replacements:
            grammar_changes.append({
                "type": "grammar",
                "rule": match.ruleId,
                "message": match.message,
                "original": text[match.offset:match.offset + match.errorLength],
                "suggestion": match.replacements[0] if match.replacements else "",
                "context": match.context
            })
    
    return corrected, grammar_changes

def improve_clarity(text: str) -> str:
    """Improve sentence clarity and professionalism"""
    # Common informal to formal replacements
    replacements = {
        r'\bpls\b': 'please',
        r'\bu\b': 'you',
        r'\bur\b': 'your',
        r'\br\b': 'are',
        r'\bthnx\b': 'thank you',
        r'\bthanx\b': 'thank you',
        r'\basap\b': 'as soon as possible',
        r'\bbtw\b': 'by the way',
        r'\bfyi\b': 'for your information',
    }
    
    for pattern, replacement in replacements.items():
        text = re.sub(pattern, replacement, text, flags=re.IGNORECASE)
    
    # Ensure proper sentence ending
    if text and not text[-1] in '.!?':
        text += '.'
    
    return text

def calculate_confidence(original: str, corrected: str, changes: list) -> float:
    """Calculate confidence score for corrections"""
    if original == corrected:
        return 1.0
    
    # Base confidence on number and type of changes
    total_words = len(original.split())
    if total_words == 0:
        return 0.0
    
    change_ratio = len(changes) / total_words
    confidence = max(0.5, 1.0 - (change_ratio * 0.3))
    
    return round(confidence, 2)

@app.get("/")
async def root():
    return {
        "service": "Grammar Correction Service",
        "status": "running",
        "version": "1.0.0"
    }

@app.post("/correct", response_model=CorrectionResponse)
async def correct_text(request: CorrectionRequest):
    """
    Correct spelling and grammar in user complaint text
    """
    try:
        original_text = request.text
        
        if not original_text or len(original_text.strip()) == 0:
            raise HTTPException(status_code=400, detail="Text cannot be empty")
        
        # Step 1: Preprocess
        text = preprocess_text(original_text)
        
        # Step 2: Improve clarity (informal to formal)
        text = improve_clarity(text)
        
        # Step 3: Correct spelling
        text, spelling_changes = correct_spelling(text)
        
        # Step 4: Correct grammar
        text, grammar_changes = correct_grammar(text)
        
        # Combine all changes
        all_changes = spelling_changes + grammar_changes
        
        # Calculate confidence
        confidence = calculate_confidence(original_text, text, all_changes)
        
        return CorrectionResponse(
            original=original_text,
            corrected=text,
            corrections=all_changes,
            confidence=confidence
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Correction failed: {str(e)}")

@app.post("/correct-simple")
async def correct_text_simple(request: CorrectionRequest):
    """
    Simple correction endpoint returning only corrected text
    """
    try:
        result = await correct_text(request)
        return {
            "original": result.original,
            "corrected": result.corrected,
            "explanation": f"Made {len(result.corrections)} corrections with {result.confidence*100}% confidence"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("GRAMMAR_SERVICE_PORT", 8002))
    uvicorn.run(app, host="0.0.0.0", port=port)
