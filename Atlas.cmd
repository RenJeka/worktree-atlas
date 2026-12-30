@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
where git.exe >nul 2>&1 || goto :missing
where node.exe >nul 2>&1 || goto :missing
where npm.cmd >nul 2>&1 || goto :missing
if not exist "node_modules\.bin\tsc.cmd" goto :install
if not exist "node_modules\electron\index.js" goto :install
if not exist "node_modules\.atlas-lock" goto :check
fc /b package-lock.json node_modules\.atlas-lock >nul
if errorlevel 1 goto :install
goto :build

:check
call npm.cmd ls --depth=0 --include=dev >nul 2>&1
if not errorlevel 1 goto :build

:install
echo Встановлення залежностей...
call npm.cmd ci --include=dev --no-audit --no-fund
if errorlevel 1 goto :failed

:build
echo Збірка Worktree Atlas...
call npm.cmd run package
if errorlevel 1 goto :failed
copy /y package-lock.json node_modules\.atlas-lock >nul
if /i not "%~1"=="build" start "" "release\Worktree Atlas\Worktree Atlas.exe"
if errorlevel 1 goto :failed
popd
exit /b 0

:missing
echo Потрібні Git, Node.js 24 та npm у PATH. Перевірте README.md.
:failed
echo Не вдалося завершити збірку або запуск. Перевірте повідомлення вище.
if /i not "%~1"=="build" pause
popd
exit /b 1
