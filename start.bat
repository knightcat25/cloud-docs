@echo off
cd /d %~dp0
echo ================================
echo   Cloud Docs - 启动服务
echo   后端: http://localhost:3000
echo   前端: http://localhost:5173
echo ================================
echo.
call pnpm dev
pause
