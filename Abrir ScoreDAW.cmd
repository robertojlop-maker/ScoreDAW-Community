@echo off
set "SDAW_EXE=%~dp0artifacts\ScoreDAW-Windows-x64-0.1.32\ScoreDAW.exe"
if not exist "%SDAW_EXE%" set "SDAW_EXE=%~dp0ScoreDAW.exe"
start "" "%SDAW_EXE%" %*
