# FactoryIQ Python ML Service

This service exposes the same request categories used by the web gateway:

- `maintenance`
- `quality`
- `energy`
- `production`
- `model_lab`

Place authorized model files in `models/` and configure their filenames in `app.py` or environment variables. The repository intentionally excludes trained binary artifacts.

Run:

```bash
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 8000
```

Set `ALLOW_DEMO_FALLBACK=true` only for an academic demonstration. Production should fail closed when a trained model is missing.
