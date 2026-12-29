@echo off
title Greenden server
where node >nul 2>nul && (node server.js & goto :eof)
where python >nul 2>nul && (python server.py & goto :eof)
where py >nul 2>nul && (py server.py & goto :eof)
echo Please install Node.js (nodejs.org) or Python (python.org) first.
pause
