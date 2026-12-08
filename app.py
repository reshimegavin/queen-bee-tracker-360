"""
Queen Bee Tracker 360 — Backend Entry Point.

Streamlit UI has been removed and replaced by the React frontend + FastAPI
integration layer (`api.py`) backed by the preserved ML module (`queen_detector.py`).
"""

import uvicorn

from api import app

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
