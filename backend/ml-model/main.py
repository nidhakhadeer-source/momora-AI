
import json
import threading
from pathlib import Path

import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from ai_edge_litert.interpreter import Interpreter

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "models"

MODEL_PATH = MODEL_DIR / "momora_maternal_risk.tflite"
LABELS_PATH = MODEL_DIR / "class_names.json"

FEATURE_NAMES = [
    "Age",
    "SystolicBP",
    "DiastolicBP",
    "BS",
    "BodyTemp",
    "HeartRate"
]

if not MODEL_PATH.exists():
    raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

if not LABELS_PATH.exists():
    raise FileNotFoundError(f"Labels not found: {LABELS_PATH}")

with open(LABELS_PATH, "r", encoding="utf-8") as file:
    CLASS_NAMES = json.load(file)

interpreter = Interpreter(model_path=str(MODEL_PATH))
interpreter.allocate_tensors()

input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

model_lock = threading.Lock()

app = FastAPI(
    title="Momora ML Prediction API",
    description="Experimental maternal health classification model",
    version="1.0.0"
)


class HealthMeasurements(BaseModel):
    age: float = Field(gt=0, le=120)
    systolic_bp: float = Field(gt=0, le=300)
    diastolic_bp: float = Field(gt=0, le=200)
    blood_sugar: float = Field(gt=0, le=100)
    body_temp: float = Field(gt=0, le=120)
    heart_rate: float = Field(gt=0, le=300)


@app.get("/")
def home():
    return {
        "success": True,
        "service": "Momora ML API",
        "model": "Maternal Health Classifier"
    }


@app.get("/health")
def health():
    return {
        "success": True,
        "status": "healthy",
        "model_loaded": True,
        "runtime": "LiteRT",
        "features": FEATURE_NAMES,
        "classes": CLASS_NAMES
    }


@app.post("/predict")
def predict(data: HealthMeasurements):
    values = np.array([[
        data.age,
        data.systolic_bp,
        data.diastolic_bp,
        data.blood_sugar,
        data.body_temp,
        data.heart_rate
    ]], dtype=np.float32)

    try:
        with model_lock:
            interpreter.set_tensor(
                input_details[0]["index"], values
            )
            interpreter.invoke()

            probabilities = interpreter.get_tensor(
                output_details[0]["index"]
            )[0]

        predicted_index = int(np.argmax(probabilities))

        return {
            "success": True,
            "model": "Momora Maternal Risk Classifier",
            "estimated_category": CLASS_NAMES[predicted_index],
            "probabilities": {
                name: round(float(probabilities[i]), 4)
                for i, name in enumerate(CLASS_NAMES)
            },
            "notice": (
                "Educational prototype only. "
                "Not validated for medical decisions."
            )
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )

