@echo off
call "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars32.bat"
if errorlevel 1 exit /b 1
cl.exe /nologo /utf-8 /O2 /MT /LD /EHa /W3 d3d9_reimu30.cpp /link /DEF:d3d9.def /OUT:d3d9.dll user32.lib kernel32.lib
