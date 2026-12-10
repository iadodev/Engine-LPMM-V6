@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Compilando o motor Rust (cargo build --release dentro de rust).
echo Fecha programas pesados e nao fecha esta janela ate terminar.
echo Se nao tiver o cargo, ele para e pede permissao: nao instala nada.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0COMPILAR-RUST.ps1"
set CODIGO=%ERRORLEVEL%
echo.
echo Codigo: %CODIGO%  (0 compilou; 2 cargo ausente, esperando permissao)
echo Resultado: compilar-rust-resultado.txt nesta pasta. Devolve esse arquivo.
dir /b compilar-rust-resultado.txt compilar-rust.log 2>nul
pause
exit /b %CODIGO%
