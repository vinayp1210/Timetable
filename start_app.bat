@echo off
cd /d "%~dp0"
start "" "http://127.0.0.1:5501/login"
".venv\Scripts\python.exe" app.py
