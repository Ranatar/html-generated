@echo off
rem Zapusk lokalnogo servera dlya prosmotrshchika modeli.
rem Kodirovka etogo fayla - CP866 (OEM), chtoby russkie soobshcheniya
rem pravilno vyglyadeli v konsoli cmd.exe na russkoy Windows 7.
rem Poryadok poiska: py -3 (zapuskatel Python), python, node.

cd /d "%~dp0"

where py >nul 2>nul
if not errorlevel 1 goto run_py

where python >nul 2>nul
if not errorlevel 1 goto run_python

where node >nul 2>nul
if not errorlevel 1 goto run_node

echo.
echo Не найден ни Python, ни Node.js.
echo.
echo Установите Python 3.8 (последняя версия для Windows 7):
echo   https://www.python.org/downloads/release/python-3810/
echo   при установке отметьте "Add Python to PATH".
echo Затем снова запустите serve.bat.
echo.
echo Или, если есть Node.js: откройте консоль в этой папке и выполните
echo   node serve.mjs
echo.
goto end

:run_py
py -3 serve.py %*
goto end

:run_python
python serve.py %*
goto end

:run_node
node serve.mjs %*
goto end

:end
pause
