from fastapi import FastAPI

app = FastAPI(title="Urban Waste Intelligence - ML Service")


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/predict")
async def predict(payload: dict):
    # Placeholder: ML model inference happens here (separate module)
    return {"prediction": None}
