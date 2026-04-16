@echo off
echo ======================================
echo   CLEANUP SCRIPT
echo ======================================

:: Hapus folder node_modules
if exist "node_modules" (
    echo Menghapus folder node_modules ...
    rmdir /s /q "node_modules"
)

:: Hapus folder credentials
if exist "credentials" (
    echo Menghapus folder credentials ...
    rmdir /s /q "credentials"
)

:: Hapus semua file dalam folder logs (folder tetap ada)
if exist "logs" (
    echo Menghapus semua file dalam folder logs ...
    del /q "logs\*.*" >nul 2>&1
)

:: Hapus semua file dalam folder log\untuk_db (folder tetap ada)
if exist "log\untuk_db" (
    echo Menghapus semua file dalam folder log\untuk_db ...
    del /q "log\untuk_db\*.*" >nul 2>&1
)

echo ======================================
echo   SELESAI
echo ======================================
pause
