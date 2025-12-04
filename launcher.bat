# launcher.bat - Lancement rapide de l'application
@echo off
echo ============================================
echo  Systeme de Detection de Dechets - IA
echo ============================================
echo.
echo Verification des dependances...
python -m pip install -q -r requirements_gui.txt
echo.
echo Lancement de l'interface...
python app_gui.py
pause
