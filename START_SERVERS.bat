@echo off
echo Starting Cribble 2.0 Creative Suite...
echo.
start "Cribble Next.js Studio (3000)" cmd /k "npm run dev"
start "Cribble Express Backend (4000)" cmd /k "cd server && npm run dev"
start "Cribble Python CrewAI (8000)" cmd /k "cd ai-service && uvicorn main:app --reload --port 8000"
echo All 3 services launched in separate terminals.
