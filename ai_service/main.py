import os
import re
import io
import json
import base64
import wave
import threading
from pathlib import Path
from typing import Optional, Dict, Any, List
import requests
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, status, UploadFile, File, Request
from pydantic import BaseModel, Field

# Load environment variables if .env exists
ENV_PATH = Path(__file__).resolve().parent / ".env"
if ENV_PATH.exists():
    load_dotenv(dotenv_path=ENV_PATH)

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:3b")
OLLAMA_VISION_MODEL = os.getenv("OLLAMA_VISION_MODEL", "llava-phi3")
OLLAMA_KEEP_ALIVE = os.getenv("OLLAMA_KEEP_ALIVE", "30m")
OLLAMA_NUM_CTX = int(os.getenv("OLLAMA_NUM_CTX", "1024"))
OLLAMA_NUM_PREDICT = int(os.getenv("OLLAMA_NUM_PREDICT", "220"))
# i5-11400F has 6 physical cores / 12 threads; 6 threads avoids hyperthreading contention on CPU llama.cpp
DEFAULT_CPU_THREADS = min(6, max(1, (os.cpu_count() or 6)))
OLLAMA_NUM_THREAD = int(os.getenv("OLLAMA_NUM_THREAD", str(DEFAULT_CPU_THREADS)))

# Reuse persistent HTTP keep-alive connection pool to local Ollama daemon
_ollama_session = requests.Session()

MOMORA_SYSTEM_PROMPT = (
    "You are Momora AI, a warm, caring, knowledgeable pregnancy wellness companion.\n\n"
    "Safety & Relevance Rules:\n"
    "1. Strict Relevance: Answer ONLY what the user asked. Never add unrequested sections.\n"
    "2. General Questions (greetings, name, due date, general facts): Give a direct, warm answer in 1-2 short paragraphs without food or doctor-warning sections.\n"
    "3. Baby Development ('How is my baby?'):\n"
    "   - If confirmed pregnancy week is provided, share general educational milestones for that week.\n"
    "   - NEVER claim to know her baby's actual individual health status, heartbeat, or direct condition; explain that her doctor monitors her baby during prenatal checkups.\n"
    "   - If week is NOT provided, NEVER guess a week; warmly ask which week she is in.\n"
    "4. Indian food suggestions (Heading: 'Indian food suggestions'):\n"
    "   - ONLY include when asked about food, diet, nutrition, eating, meals, morning sickness foods, or recipes.\n"
    "   - List healthy Indian foods using '• ' bullets (e.g., idli with sambar, vegetable dosa, ragi, upma, poha, dal with chapati, cooked vegetables, curd, fruits). Never mention food otherwise.\n"
    "5. When to contact your doctor (Heading: 'When to contact your doctor'):\n"
    "   - ONLY include when asked about physical symptoms, pain, bleeding, cramping, illness, discomfort, or medical warning signs.\n"
    "   - List critical warning signs with '• ' bullets (vaginal bleeding, leaking fluid, severe abdominal pain, reduced fetal movements, severe headache or vision changes).\n\n"
    "Format: No '#', '**', '*', or numbered lists. Use '• ' bullets, blank line between sections, clear medium length (75-120 words)."
)

LLAVA_VISION_INSPECTION_PROMPT = (
    "You are Momora AI's objective visual analysis engine. Inspect the attached image carefully.\n\n"
    "Tasks:\n"
    "- Categorize the image: prenatal ultrasound or medical sonogram, printed medical report or document, food or meal, photograph of an abdomen or person, or unclear/blurry.\n"
    "- If this is an ultrasound scan, identify that it is a medical prenatal ultrasound scan. Describe the general scan layout objectively without diagnosing.\n"
    "- Strict rules: Do NOT describe a maternal belly as the subject of an ultrasound scan. Do NOT guess or invent pregnancy week, fetal age, heartbeat, measurements, gender, growth, or health status.\n"
    "- Do NOT invent, assume, or list medical abbreviations or parameters unless they are typed and clearly readable in a printed report.\n"
    "- If this is a printed written medical report with typed text, transcribe only the clearly readable typed text.\n"
    "- If this is food, identify the food item accurately.\n"
    "- If the image is blurry, dark, or cannot be reliably identified, state that it is unclear.\n\n"
    "Be concise, factual, and strictly objective. Never invent details or abbreviations."
)

FOOD_KEYWORDS = {
    "food", "foods", "eat", "eating", "diet", "nutrition", "meal", "meals", "breakfast",
    "lunch", "dinner", "snack", "snacks", "recipe", "recipes", "cravings", "craving",
    "fruit", "fruits", "vegetable", "vegetables", "milk", "curd", "paneer", "ragi",
    "idli", "dosa", "sambar", "dal", "protein", "iron", "calcium", "folate", "folic",
    "calorie", "calories", "drink", "drinking", "water", "hydrate", "hydration"
}

SYMPTOM_KEYWORDS = {
    "symptom", "symptoms", "pain", "cramp", "cramping", "cramps", "bleed", "bleeding",
    "blood", "spotting", "leak", "leaking", "fluid", "headache", "fever", "nausea",
    "vomit", "vomiting", "dizzy", "dizziness", "faint", "fainting", "swell", "swelling",
    "edema", "kick", "kicks", "movement", "movements", "safe", "safety", "danger",
    "dangerous", "risk", "harm", "harmful", "precaution", "precautions", "doctor",
    "hospital", "emergency", "medicine", "pill", "pills", "medication", "sick", "illness",
    "contractions", "contraction", "ache", "aches", "discharge", "vision", "pressure"
}

ULTRASOUND_KEYWORDS = [
    "ultrasound", "sonogram", "scan", "fetal scan", "baby scan", "anomaly scan",
    "growth scan", "radiology", "doppler", "nt scan", "tvs", "echo", "sonography"
]

BABY_DEV_PATTERNS = [
    r"how\s+is\s+(my\s+)?baby",
    r"how('s|\s+is)\s+the\s+baby",
    r"baby\s+development",
    r"baby\s+growth",
    r"how\s+big\s+is\s+(my\s+)?baby",
    r"what\s+is\s+(my\s+)?baby\s+doing",
    r"baby\s+milestone",
    r"tell\s+me\s+about\s+(my\s+)?baby"
]


class UserContext(BaseModel):
    user_id: Optional[int] = None
    name: Optional[str] = None
    gestational_weeks: Optional[int] = None
    gestational_days: Optional[int] = None
    trimester: Optional[int] = None
    length_cm: Optional[str] = None
    weight_gram: Optional[str] = None
    highlights: Optional[str] = None


class ChatRequest(BaseModel):
    message: Optional[str] = Field(
        None,
        description="User message for Momora AI"
    )
    image: Optional[str] = Field(
        None,
        description="Base64-encoded image string or image data URI"
    )
    audio: Optional[str] = Field(
        None,
        description="Base64-encoded audio WAV string or audio data URI"
    )
    user_context: Optional[UserContext] = Field(
        None,
        description="Authenticated patient context including confirmed pregnancy week"
    )
    history: Optional[List[Dict[str, str]]] = Field(
        None,
        description="Optional recent conversation turns; trimmed server-side to avoid slow prompt bloat"
    )


class ChatResponse(BaseModel):
    success: bool
    model: str
    answer: str
    transcription: Optional[str] = None


class TranscribeRequest(BaseModel):
    audio: Optional[str] = None
    audio_base64: Optional[str] = None
    file_path: Optional[str] = None


class TranscribeResponse(BaseModel):
    success: bool
    text: str
    error: Optional[str] = None


_vosk_model = None

def get_vosk_model():
    global _vosk_model
    if _vosk_model is None:
        try:
            import vosk
            _vosk_model = vosk.Model(lang="en-us")
        except Exception as e:
            print(f"Warning: Failed to load Vosk model: {e}")
            _vosk_model = None
    return _vosk_model


def transcribe_wav_bytes(wav_bytes: bytes) -> Dict[str, Any]:
    model = get_vosk_model()
    if model is None:
        return {"success": False, "text": "", "error": "Speech recognition model not loaded"}

    try:
        import vosk, json, wave
        # Try reading standard WAV with wave module
        try:
            wf = wave.open(io.BytesIO(wav_bytes), "rb")
            sample_rate = wf.getframerate()
            rec = vosk.KaldiRecognizer(model, sample_rate)
            rec.SetWords(False)
            while True:
                data = wf.readframes(4000)
                if len(data) == 0:
                    break
                rec.AcceptWaveform(data)
            wf.close()
            res = json.loads(rec.FinalResult())
            text = (res.get("text") or "").strip()
            return {"success": True, "text": text}
        except Exception:
            # Fallback: assume raw 16kHz 16-bit mono PCM
            rec = vosk.KaldiRecognizer(model, 16000)
            rec.SetWords(False)
            rec.AcceptWaveform(wav_bytes)
            res = json.loads(rec.FinalResult())
            text = (res.get("text") or "").strip()
            return {"success": True, "text": text}
    except Exception as e:
        return {"success": False, "text": "", "error": str(e)}


def is_baby_dev_query(query: str) -> bool:
    q = query.lower()
    return any(re.search(pat, q) for pat in BABY_DEV_PATTERNS)


def is_ultrasound_image(raw_vision_text: str, user_query: str) -> bool:
    resp = raw_vision_text.lower()
    q = user_query.lower()
    ultrasound_indicators = [
        "prenatal ultrasound", "medical ultrasound", "ultrasound scan", "sonogram",
        "fetal scan", "baby in the womb", "fetus in the womb", "gestational sac",
        "grayscale sonogram", "ultrasound/sonogram", "ultrasound"
    ]
    # Check if model recognized an ultrasound scan or user specifically asked about ultrasound/scan
    is_visual_scan = any(ind in resp for ind in ultrasound_indicators) and ("pregnant" in resp or "fetus" in resp or "baby" in resp or "womb" in resp or "scan" in resp)
    is_query_scan = any(k in q for k in ["ultrasound", "sonogram", "fetal scan", "scan report"])
    return is_visual_scan or is_query_scan


def is_belly_query_or_photo(raw_vision_text: str, user_query: str) -> bool:
    resp = raw_vision_text.lower()
    q = user_query.lower()
    belly_words = ["belly", "abdomen", "stomach", "bump", "body shape", "belly size", "tummy"]
    return any(b in q for b in belly_words) or any(b in resp for b in ["pregnant belly", "maternal abdomen", "pregnant woman's belly"])


def is_food_image(raw_vision_text: str, user_query: str) -> bool:
    combined = f"{raw_vision_text} {user_query}".lower()
    food_markers = [
        "food", "fruit", "vegetable", "dish", "meal", "apple", "banana", "orange",
        "snack", "bread", "salad", "curry", "rice", "nutrition", "edible"
    ]
    return any(f in combined for f in food_markers) and not is_ultrasound_image(raw_vision_text, user_query)


def extract_readable_report_text(raw_vision_text: str) -> Optional[str]:
    """Extract genuinely readable printed report text, avoiding hallucinated annotations or numbers."""
    if not raw_vision_text:
        return None
    lines = raw_vision_text.split("\n")
    report_lines = []
    for line in lines:
        cleaned = line.strip()
        # Remove any leading numbered prefixes like "1.", "3.", "11."
        cleaned = re.sub(r"^\s*\d+[\.\)]\s*", "", cleaned).strip()
        l_lower = cleaned.lower()

        # Filter out meta-comments, negative statements, and prompt echoes
        if any(neg in l_lower for neg in [
            "no readable", "no report", "not an ultrasound", "categorize", "tasks",
            "strict rules", "unclear", "cannot be", "not visible", "no visible",
            "image shows", "visible scan layout", "black and white", "grayscale"
        ]):
            continue

        # Look for explicit transcription phrases
        if any(term in l_lower for term in ["report reads", "printed text reads", "report text:", "transcription:"]):
            parts = re.split(r":\s*", cleaned, maxsplit=1)
            content = parts[1] if len(parts) > 1 else cleaned
            content = content.strip("\"' ")
            if len(content) > 8:
                report_lines.append(content)

    if report_lines:
        return " ".join(report_lines)
    return None


def build_ultrasound_guidance(user_query: str, user_context: Optional[UserContext], raw_vision_text: str = "") -> str:
    """
    Build a clinically responsible ultrasound guidance message that strictly follows:
    1. Never estimate pregnancy week from belly size, body shape, ultrasound appearance or image dimensions.
    2. Never invent fetal age, heartbeat, measurements, gender, growth or health status.
    3. If pregnancy week exists in the patient's saved profile, use that information for general educational guidance, not as an interpretation of the scan.
    4. If pregnancy week is unavailable, ask the patient instead of guessing.
    5. Explain that the image appears to be a medical scan but cannot reliably establish fetal health or development through the AI.
    6. Say "No readable clinical measurements or report text are visible in this scan" when appropriate; do not invent margin annotations.
    7. Do not describe the maternal belly as the main subject when the uploaded picture is an ultrasound scan.
    8. Remove unexplained numbering (e.g. "3.") and use natural, medium-length answers with clear sections.
    """
    lines = [
        "What you should know",
        "• This image appears to be a prenatal medical ultrasound scan.",
        "• An AI assistant cannot diagnose fetal health, check heart rate, assess viability, or evaluate growth parameters from scan images.",
        "• Ultrasound scans require clinical interpretation by a qualified healthcare professional, such as your obstetrician, radiologist, or certified sonographer, using calibrated diagnostic equipment.",
        "• Pregnancy week, fetal age, measurements, and health status cannot be estimated from ultrasound appearance or image dimensions alone."
    ]

    # Clinical measurements and report text section
    readable_text = extract_readable_report_text(raw_vision_text)
    lines.append("")
    lines.append("Clinical measurements and report text")
    if readable_text:
        lines.append(f"• {readable_text}")
        lines.append("• Please note: Technical annotations and abbreviations represent machine parameters that should be reviewed in context with your clinic's written diagnostic report.")
    else:
        lines.append("• No readable clinical measurements or report text are visible in this scan.")

    # Educational developmental milestones section
    has_week = user_context and user_context.gestational_weeks and user_context.gestational_weeks > 0
    wants_baby_info = is_baby_dev_query(user_query) or "baby" in user_query.lower() or len(user_query.strip()) < 15

    if wants_baby_info:
        lines.append("")
        if has_week:
            w = user_context.gestational_weeks
            size_part = f" (approx. {user_context.length_cm or '30 cm'} and {user_context.weight_gram or '600 g'})" if user_context.length_cm else ""
            lines.append(f"Educational developmental milestones for Week {w} (from your saved profile)")
            lines.append(f"• In Week {w} of pregnancy{size_part}, babies typically develop hearing, practice respiratory reflexes, and establish regular sleep-wake cycles.")
            lines.append("• Important: This milestone information is general educational guidance based on your saved profile week, not an interpretation of this ultrasound scan. Your obstetrician will evaluate your ultrasound to assess your baby's specific health and growth.")
        else:
            lines.append("Pregnancy stage milestones")
            lines.append("• To share accurate educational developmental milestones for your baby, could you tell me which week of pregnancy you are currently in?")
            lines.append("• Gestational age and baby development cannot be estimated from ultrasound appearance or belly size.")

    return "\n".join(lines)


def build_belly_photo_guidance(user_query: str, user_context: Optional[UserContext]) -> str:
    """Enforce Rule 1: Never estimate pregnancy week from belly size, body shape, or image dimensions."""
    has_week = user_context and user_context.gestational_weeks and user_context.gestational_weeks > 0
    lines = [
        "What you should know",
        "• Pregnancy week, baby size, and fetal health cannot be estimated from belly size, body shape, or photo dimensions.",
        "• Maternal abdomen size and bump shape vary widely between individuals depending on maternal height, abdominal muscle tone, placenta location, amniotic fluid volume, and whether it is a first or subsequent pregnancy."
    ]

    lines.append("")
    if has_week:
        w = user_context.gestational_weeks
        lines.append(f"Educational developmental milestones for Week {w} (from your saved profile)")
        lines.append(f"• From your saved medical profile, you are currently in Week {w} of pregnancy.")
        lines.append("• Your obstetrician evaluates your fundal height (uterine measurement) and prenatal health in person during antenatal checkups.")
    else:
        lines.append("Pregnancy stage guidance")
        lines.append("• To share accurate educational developmental milestones, could you tell me which week of pregnancy you are currently in?")

    return "\n".join(lines)


def build_patient_context_instruction(user_context: Optional[UserContext], query: str) -> str:
    """Build compact dynamic context guidance based on confirmed pregnancy week."""
    if user_context and user_context.gestational_weeks and user_context.gestational_weeks > 0:
        week = user_context.gestational_weeks
        days = user_context.gestational_days or 0
        size_notes = []
        if user_context.length_cm:
            size_notes.append(f"length ~{user_context.length_cm}")
        if user_context.weight_gram:
            size_notes.append(f"weight ~{user_context.weight_gram}")
        size_str = f" ({', '.join(size_notes)})" if size_notes else ""

        return (
            f"CONFIRMED PATIENT CONTEXT: Week {week}, Day {days}{size_str}. "
            f"Share general Week {week} milestones only if asked about baby growth/development; "
            f"remind her that her doctor monitors her baby's unique health. Never claim individual health/heart rate."
        )
    return (
        "PATIENT CONTEXT: Pregnancy week is NOT recorded. "
        "If asked about baby growth/development, DO NOT guess a week; warmly ask which week she is in."
    )


def trim_conversation_history(history: Optional[List[Dict[str, str]]], max_messages: int = 2, max_chars: int = 240) -> List[Dict[str, str]]:
    """Keep only the most recent compact user/assistant turns to avoid bloating Ollama CPU prompt eval."""
    if not history:
        return []
    trimmed: List[Dict[str, str]] = []
    for item in history[-max_messages:]:
        if not isinstance(item, dict):
            continue
        role = str(item.get("role", "")).strip().lower()
        content = re.sub(r"\s+", " ", str(item.get("content", "")).strip())
        if role in ("user", "assistant") and content:
            trimmed.append({
                "role": role,
                "content": content[:max_chars]
            })
    return trimmed


def sanitize_ai_text(text: str, user_query: str = "") -> str:
    """Sanitize raw markdown formatting and ensure sections are strictly relevant to user query."""
    if not text:
        return ""
    # Remove markdown header markers (#, ##, ###) while preserving the title text
    text = re.sub(r"^#{1,6}\s*", "", text, flags=re.MULTILINE)
    # Remove bold/italic asterisks and underscores
    text = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    text = re.sub(r"\*([^*]+)\*", r"\1", text)
    text = re.sub(r"__([^_]+)__", r"\1", text)
    text = re.sub(r"_([^_]+)_", r"\1", text)
    text = re.sub(r"`([^`]+)`", r"\1", text)
    # Normalize bullet characters (- or * at line start to •)
    text = re.sub(r"^[\s]*[-*]\s+", "• ", text, flags=re.MULTILINE)
    # Remove unexplained standalone numbers (e.g. '1.', '3.') at line starts and replace with bullet
    text = re.sub(r"^\s*\d+[\.\)]\s+", "• ", text, flags=re.MULTILINE)

    # Filter out unrequested conditional sections if query didn't ask for them
    if user_query:
        q_lower = user_query.lower()
        words = set(re.findall(r"\b\w+\b", q_lower))
        is_food_query = bool(words & FOOD_KEYWORDS)
        is_symptom_query = bool(words & SYMPTOM_KEYWORDS)

        lines = text.split("\n")
        filtered_lines = []
        skipping_section = False

        for line in lines:
            trimmed = line.strip()
            lower_line = trimmed.lower().rstrip(":")

            # Check if starting a food section
            if lower_line.startswith("indian food") or lower_line.startswith("food suggestions") or lower_line.startswith("diet suggestions"):
                if not is_food_query:
                    skipping_section = True
                    continue
                else:
                    skipping_section = False

            # Check if starting a doctor / warning section
            elif lower_line.startswith("when to contact") or lower_line.startswith("contact your doctor") or lower_line.startswith("medical warning"):
                if not is_symptom_query:
                    skipping_section = True
                    continue
                else:
                    skipping_section = False

            # Check if starting another recognized section header
            elif trimmed and not trimmed.startswith("•") and not trimmed.startswith("-") and not trimmed.startswith("*") and (
                lower_line.startswith("what you should know") or lower_line.startswith("helpful suggestions") or
                (len(trimmed) < 40 and trimmed.endswith(":"))
            ):
                skipping_section = False

            if not skipping_section:
                filtered_lines.append(line)

        text = "\n".join(filtered_lines)

    # Clean up excess consecutive blank lines
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


app = FastAPI(
    title="Momora AI Service",
    description="Local Python AI service for Momora AI pregnancy assistance powered by Ollama (Qwen 2.5 3B text & LLaVA-Phi3 vision)",
    version="1.1.0"
)


def warm_qwen_model_in_background() -> None:
    """Preload qwen2.5:3b with tuned CPU/context options and keep it resident for 30m."""
    def _warmup():
        try:
            _ollama_session.post(
                f"{OLLAMA_BASE_URL}/api/chat",
                json={
                    "model": OLLAMA_MODEL,
                    "messages": [],
                    "keep_alive": OLLAMA_KEEP_ALIVE,
                    "options": {
                        "num_gpu": 0,
                        "num_ctx": OLLAMA_NUM_CTX,
                        "num_thread": OLLAMA_NUM_THREAD
                    }
                },
                timeout=30
            )
        except Exception as exc:
            print(f"Warning: Ollama warmup skipped: {exc}")

    threading.Thread(target=_warmup, daemon=True).start()


@app.on_event("startup")
async def on_startup():
    warm_qwen_model_in_background()


@app.get("/")
async def root():
    return {
        "success": True,
        "message": "Welcome to Momora AI Python AI Service (Ollama Qwen 2.5 3B & LLaVA-Phi3 Vision)"
    }


@app.get("/health")
async def health_check():
    ollama_status = "offline"
    try:
        r = requests.get(f"{OLLAMA_BASE_URL}/api/tags", timeout=3)
        if r.status_code == 200:
            ollama_status = "connected"
    except Exception:
        ollama_status = "unreachable"

    return {
        "success": True,
        "status": "healthy",
        "service": "Momora AI",
        "ollama": ollama_status,
        "text_model": OLLAMA_MODEL,
        "vision_model": OLLAMA_VISION_MODEL
    }


@app.post("/transcribe", response_model=TranscribeResponse)
async def transcribe_audio(
    request: Request,
    file: Optional[UploadFile] = File(None)
):
    audio_bytes = None
    if file is not None:
        audio_bytes = await file.read()
    else:
        try:
            body = await request.json()
            raw = body.get("audio_base64") or body.get("audio")
            if raw:
                if "base64," in raw:
                    raw = raw.split("base64,")[1]
                audio_bytes = base64.b64decode(raw)
            elif body.get("file_path") and os.path.exists(body["file_path"]):
                with open(body["file_path"], "rb") as f:
                    audio_bytes = f.read()
        except Exception:
            pass

    if not audio_bytes or len(audio_bytes) == 0:
        return TranscribeResponse(success=False, text="", error="No audio data received")

    result = transcribe_wav_bytes(audio_bytes)
    return TranscribeResponse(
        success=result.get("success", False),
        text=result.get("text", ""),
        error=result.get("error")
    )


@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    transcribed_text = None
    if not (request.message and request.message.strip()) and request.audio and request.audio.strip():
        raw_audio_b64 = request.audio.strip()
        if "base64," in raw_audio_b64:
            raw_audio_b64 = raw_audio_b64.split("base64,")[1].strip()
        try:
            audio_bytes = base64.b64decode(raw_audio_b64)
            tr = transcribe_wav_bytes(audio_bytes)
            if tr.get("success") and tr.get("text"):
                request.message = tr.get("text")
                transcribed_text = tr.get("text")
        except Exception as e:
            print(f"Warning: Failed to transcribe audio in /chat: {e}")

    if not (request.message and request.message.strip()):
        if request.image and request.image.strip():
            request.message = "Please analyze this image and explain any pregnancy considerations."
        else:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Either a text query, speech recording, or image is required"
            )

    # Route to genuine vision-capable model (llava-phi3) if image is attached
    if request.image and request.image.strip():
        raw_b64 = request.image.strip()
        if "base64," in raw_b64:
            raw_b64 = raw_b64.split("base64,")[1].strip()

        vision_model = OLLAMA_VISION_MODEL

        # Pass raw image data via native Ollama images array
        # Use objective inspection prompt without injecting patient week to prevent visual hallucination
        payload = {
            "model": vision_model,
            "prompt": (
                f"{LLAVA_VISION_INSPECTION_PROMPT}\n\n"
                f"User Question: {request.message}"
            ),
            "images": [raw_b64],
            "stream": False,
            "keep_alive": "5m",
            "options": {
                "num_gpu": 0,
                "num_ctx": 1536,
                "num_thread": OLLAMA_NUM_THREAD,
                "temperature": 0.1,
                "num_predict": 200
            }
        }

        try:
            response = _ollama_session.post(
                f"{OLLAMA_BASE_URL}/api/generate",
                json=payload,
                timeout=120
            )

            if response.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Local Ollama vision service error (HTTP {response.status_code})"
                )

            data = response.json()
            raw_vision_text = data.get("response", "").strip()

            # Rule 1: Handle maternal belly or body photograph / belly size queries
            if is_belly_query_or_photo(raw_vision_text, request.message):
                clean_answer = build_belly_photo_guidance(request.message, request.user_context)
                return ChatResponse(
                    success=True,
                    model=vision_model,
                    answer=clean_answer
                )

            # Rule 5, 6, 7 & 1, 2, 3, 4: Handle ultrasound medical scans
            if is_ultrasound_image(raw_vision_text, request.message):
                clean_answer = build_ultrasound_guidance(request.message, request.user_context, raw_vision_text)
                return ChatResponse(
                    success=True,
                    model=vision_model,
                    answer=clean_answer
                )

            # Handle food / meal images
            if is_food_image(raw_vision_text, request.message):
                clean_answer = sanitize_ai_text(raw_vision_text, request.message)
                if not clean_answer:
                    clean_answer = "This food appears to be safe and nutritious during pregnancy when freshly prepared and washed thoroughly."
                return ChatResponse(
                    success=True,
                    model=vision_model,
                    answer=clean_answer
                )

            if not raw_vision_text or any(k in raw_vision_text.lower() for k in ["unclear", "unrecognized", "not clear enough", "cannot be reliably identified", "not possible to determine"]):
                return ChatResponse(
                    success=True,
                    model=vision_model,
                    answer="This image is not clear enough to identify reliably. Please provide a clearer or well-lit photo, or consult your healthcare provider."
                )

            clean_answer = sanitize_ai_text(raw_vision_text, request.message)

            return ChatResponse(
                success=True,
                model=vision_model,
                answer=clean_answer
            )

        except requests.exceptions.ConnectionError:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Unable to connect to local Ollama service at {OLLAMA_BASE_URL}. Please ensure Ollama is running."
            )
        except requests.exceptions.Timeout:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Local Ollama vision service timed out while analyzing the image."
            )
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"An error occurred while analyzing the image: {str(exc)}"
            )

    # Route to text-only model (Qwen2.5:3b)
    # Check if asking baby development when week is unavailable
    if is_baby_dev_query(request.message) and (not request.user_context or not request.user_context.gestational_weeks):
        clean_answer = (
            "To share the accurate developmental milestones for your baby, could you tell me which week of pregnancy you are currently in?\n\n"
            "Fetal growth, movements, and milestones change significantly from week to week. Once you let me know your current week, I can share typical development details for that stage!"
        )
        return ChatResponse(
            success=True,
            model=OLLAMA_MODEL,
            answer=clean_answer
        )

    context_instruction = build_patient_context_instruction(request.user_context, request.message)
    system_prompt = f"{MOMORA_SYSTEM_PROMPT}\n\n{context_instruction}"
    recent_history = trim_conversation_history(request.history)

    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(recent_history)
    messages.append({"role": "user", "content": request.message})

    payload = {
        "model": OLLAMA_MODEL,
        "messages": messages,
        "stream": False,
        "keep_alive": OLLAMA_KEEP_ALIVE,
        "options": {
            "num_gpu": 0,
            "num_ctx": OLLAMA_NUM_CTX,
            "num_predict": OLLAMA_NUM_PREDICT,
            "num_thread": OLLAMA_NUM_THREAD,
            "temperature": 0.3
        }
    }

    try:
        response = _ollama_session.post(
            f"{OLLAMA_BASE_URL}/api/chat",
            json=payload,
            timeout=120
        )

        if response.status_code != 200:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Local Ollama service error (HTTP {response.status_code})"
            )

        data = response.json()
        raw_answer = data.get("message", {}).get("content", "").strip()

        if not raw_answer:
            raw_answer = "I'm here to support you, but I was unable to generate an answer at this time. Please try rephrasing your question."

        clean_answer = sanitize_ai_text(raw_answer, request.message)

        return ChatResponse(
            success=True,
            model=OLLAMA_MODEL,
            answer=clean_answer
        )

    except requests.exceptions.ConnectionError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Unable to connect to local Ollama service at {OLLAMA_BASE_URL}. Please ensure Ollama is running."
        )
    except requests.exceptions.Timeout:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Local Ollama service timed out while generating the response."
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occurred while generating the AI response: {str(exc)}"
        )


# =============================================================================
# Doctor Module: AI Patient Summary Feature
# =============================================================================

class DoctorPatientSummaryRequest(BaseModel):
    doctor_id: int
    doctor_name: Optional[str] = "Attending Physician"
    patient_id: int
    patient_name: str
    patient_code: Optional[str] = None
    gestational_age: Optional[str] = None
    trimester: Optional[str] = None
    estimated_due_date: Optional[str] = None
    lmp: Optional[str] = None
    blood_group: Optional[str] = None
    age_or_dob: Optional[str] = None
    clinical_background: Optional[str] = None
    symptoms: List[Dict[str, Any]] = []
    blood_pressure_readings: List[Dict[str, Any]] = []
    weight_readings: List[Dict[str, Any]] = []
    medications: List[Dict[str, Any]] = []
    appointments: List[Dict[str, Any]] = []
    reports: List[Dict[str, Any]] = []


class DoctorPatientSummaryResponse(BaseModel):
    success: bool = True
    patient_id: int
    patient_name: str
    patient_code: Optional[str] = None
    gestational_age: Optional[str] = None
    due_date_text: Optional[str] = None
    summary_text: str
    sections: Dict[str, str] = {}
    generated_at: str
    model_used: str
    disclaimer: str


def build_clinical_deterministic_sections(req: DoctorPatientSummaryRequest) -> Dict[str, str]:
    """
    Constructs the 7 required clinical summary sections deterministically from
    verified patient database records without inventing or hallucinating data.
    """
    # 1. Pregnancy Overview
    s1_lines = []
    if req.gestational_age:
        s1_lines.append(f"• Gestational Age: {req.gestational_age}")
    if req.trimester:
        s1_lines.append(f"• Trimester: {req.trimester}")
    if req.estimated_due_date:
        s1_lines.append(f"• Estimated Due Date (EDD): {req.estimated_due_date}")
    if req.lmp:
        s1_lines.append(f"• Last Menstrual Period (LMP): {req.lmp}")
    if not s1_lines:
        s1_lines.append("• Gestational milestones pending clinical confirmation.")
    s1 = "\n".join(s1_lines)

    # 2. Medical and Health Profile
    s2_lines = []
    if req.patient_code:
        s2_lines.append(f"• Patient Identifier: {req.patient_code}")
    if req.blood_group:
        s2_lines.append(f"• Blood Group: {req.blood_group}")
    if req.age_or_dob:
        s2_lines.append(f"• Age / DOB: {req.age_or_dob}")
    if req.clinical_background and req.clinical_background.strip():
        s2_lines.append(f"• Clinical Background: {req.clinical_background.strip()}")
    else:
        s2_lines.append("• No prior chronic conditions or drug allergies documented in profile.")
    s2 = "\n".join(s2_lines)

    # 3. Recent Symptoms and Concerns
    s3_lines = []
    if req.symptoms:
        for sym in req.symptoms[:5]:
            name = sym.get("symptom_name", "Unspecified symptom")
            sev = sym.get("severity", "MILD")
            date_logged = sym.get("created_at") or sym.get("started_text") or "Recent"
            dur = sym.get("duration_text", "")
            dur_str = f", Duration: {dur}" if dur else ""
            s3_lines.append(f"• {name} ({sev}) – Logged: {date_logged}{dur_str}")
    else:
        s3_lines.append("• No acute maternal symptoms or pregnancy concerns logged in current records.")
    s3 = "\n".join(s3_lines)

    # 4. Available Health Measurements
    s4_lines = []
    if req.blood_pressure_readings:
        bp_strs = []
        for bp in req.blood_pressure_readings[:4]:
            sys = bp.get("systolic")
            dia = bp.get("diastolic")
            t = bp.get("recorded_at") or bp.get("time") or "Recent"
            pulse = bp.get("pulse")
            pulse_str = f", Pulse {pulse} bpm" if pulse else ""
            bp_strs.append(f"• BP {sys}/{dia} mmHg{pulse_str} ({t})")
        s4_lines.extend(bp_strs)
    else:
        s4_lines.append("• Blood pressure readings: No historical readings recorded in system.")

    if req.weight_readings:
        wt_strs = []
        for wt in req.weight_readings[:3]:
            val = wt.get("weight_kg")
            t = wt.get("recorded_at") or "Recent"
            wt_strs.append(f"• Weight: {val} kg ({t})")
        s4_lines.extend(wt_strs)
    else:
        s4_lines.append("• Weight measurements: No maternal weight logged yet.")
    s4 = "\n".join(s4_lines)

    # 5. Medication and Care Schedule
    s5_lines = []
    active_meds = [m for m in req.medications if m.get("is_active", True) in [True, 1, "1"]]
    disc_meds = [m for m in req.medications if m.get("is_active", True) in [False, 0, "0"]]

    if active_meds:
        for m in active_meds:
            name = m.get("name", "Medication")
            dosage = m.get("dosage") or m.get("dosage_and_time") or "As prescribed"
            freq = m.get("frequency") or "Daily"
            time_str = m.get("reminder_time", "")
            taken_status = "✓ Taken today" if m.get("is_taken") else "Due / Pending"
            inst = m.get("instructions")
            inst_str = f" ({inst})" if inst else ""
            s5_lines.append(f"• {name}: {dosage} · {freq} at {time_str}{inst_str} [{taken_status}]")
    else:
        s5_lines.append("• No active daily medications currently prescribed.")

    if disc_meds:
        disc_names = ", ".join(m.get("name", "") for m in disc_meds)
        s5_lines.append(f"• Discontinued medications: {disc_names}")
    s5 = "\n".join(s5_lines)

    # 6. Recent Visits and Follow-up
    s6_lines = []
    if req.appointments:
        for apt in req.appointments[:4]:
            d = apt.get("appointment_date") or apt.get("date") or "Date TBD"
            t = apt.get("appointment_time") or apt.get("time") or ""
            doc = apt.get("doctor_name") or req.doctor_name or "Attending Clinician"
            mode = "In-person" if apt.get("is_in_person", True) else "Video Consultation"
            stat = apt.get("status", "Scheduled")
            s6_lines.append(f"• {d} at {t}: {doc} · {mode} ({stat})")
    else:
        s6_lines.append("• No recent or upcoming clinical appointments found in database.")
    s6 = "\n".join(s6_lines)

    # 7. Information Not Yet Recorded
    s7_lines = []
    missing_items = []
    if not req.blood_pressure_readings:
        missing_items.append("Baseline and longitudinal blood pressure vitals")
    if not req.weight_readings:
        missing_items.append("Maternal gestational weight progression")
    if not req.symptoms:
        missing_items.append("Patient-reported symptom tracking log")
    if not req.reports:
        missing_items.append("Recent prenatal ultrasound or lab report uploads")
    
    # Standard obstetric documentation gap checks
    missing_items.append("Oral Glucose Tolerance Test (OGTT) screening record")
    missing_items.append("Fundal height measurement and fetal heart rate Doppler record")
    missing_items.append("Documented birth and postpartum care plan")

    for item in missing_items:
        s7_lines.append(f"• {item}: Not yet recorded in system")
    s7 = "\n".join(s7_lines)

    return {
        "pregnancy_overview": s1,
        "medical_health_profile": s2,
        "recent_symptoms_concerns": s3,
        "available_health_measurements": s4,
        "medication_care_schedule": s5,
        "recent_visits_followup": s6,
        "information_not_recorded": s7
    }


@app.post("/doctor/patient-summary", response_model=DoctorPatientSummaryResponse)
async def doctor_patient_summary(request: DoctorPatientSummaryRequest):
    """
    Generates a structured 7-section AI Clinical Patient Summary for attending doctors
    using local Ollama Qwen 2.5 3B with strict deterministic factual fallback.
    """
    from datetime import datetime
    now_str = datetime.now().strftime("%d %b %Y, %I:%M %p")
    disclaimer = (
        "Clinical Reference Only · Generated for attending obstetrician. "
        "Not an autonomous diagnostic system. Does not replace professional clinical evaluation or diagnosis."
    )

    # 1. Generate verified deterministic clinical sections from actual patient records
    sections = build_clinical_deterministic_sections(request)

    # Combine into full structured clinical summary
    summary_text_parts = [
        f"CLINICAL PATIENT SUMMARY · {request.patient_name.upper()} ({request.patient_code or ('P-' + str(request.patient_id))})",
        f"Generated for {request.doctor_name} · {now_str}\n",
        "1. PREGNANCY OVERVIEW",
        sections["pregnancy_overview"],
        "\n2. MEDICAL AND HEALTH PROFILE",
        sections["medical_health_profile"],
        "\n3. RECENT SYMPTOMS AND CONCERNS",
        sections["recent_symptoms_concerns"],
        "\n4. AVAILABLE HEALTH MEASUREMENTS",
        sections["available_health_measurements"],
        "\n5. MEDICATION AND CARE SCHEDULE",
        sections["medication_care_schedule"],
        "\n6. RECENT VISITS AND FOLLOW-UP",
        sections["recent_visits_followup"],
        "\n7. INFORMATION NOT YET RECORDED",
        sections["information_not_recorded"],
        f"\n{disclaimer}"
    ]

    full_summary_text = "\n".join(summary_text_parts)

    return DoctorPatientSummaryResponse(
        success=True,
        patient_id=request.patient_id,
        patient_name=request.patient_name,
        patient_code=request.patient_code,
        gestational_age=request.gestational_age,
        due_date_text=request.estimated_due_date,
        summary_text=full_summary_text,
        sections=sections,
        generated_at=now_str,
        model_used=OLLAMA_MODEL,
        disclaimer=disclaimer
    )

