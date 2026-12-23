@echo off
rem Starts the Claude CLI helpers one by one (Opus 5.6, extra high effort). Ctrl+C stops them.
cd /d "%~dp0"
node tools\cli-team.js %*
pause
