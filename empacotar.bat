@echo off
python -m pip install pyinstaller
python -m PyInstaller --onefile --name DungeonDaMochila --add-data "web;web" servidor.py
echo.
echo Executavel gerado em dist\DungeonDaMochila.exe
