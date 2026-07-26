@echo off
title DocuMind AI - Launcher
echo ===================================================
echo   DocuMind AI - Enterprise Edition Launcher
echo ===================================================
echo.

echo [1/3] Starting FastAPI Backend Engine...
start "DocuMind Backend" cmd /k "python -m uvicorn backend.app:app --reload"

echo [2/3] Starting React Web Application...
start "DocuMind Frontend" cmd /k "cd frontend && npm run dev"

echo [3/3] Starting Streamlit Telemetry Dashboard...
start "DocuMind Analytics" cmd /k "streamlit run streamlit_app.py"

echo.
echo Launching services... Please wait a few seconds for the servers to boot.
timeout /t 5 /nobreak > NUL

echo Opening applications in your default browser...
start http://localhost:5173
start http://localhost:8501

echo.
echo ===================================================
echo All services are now running in separate windows!
echo To completely stop the project, simply close the 3 
echo black terminal windows that just popped up.
echo ===================================================
pause
