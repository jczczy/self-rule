@echo off
REM ============================================================
REM  TangxinVlog cached-video export script (LDPlayer / Windows)
REM  Full tutorial: see README.md in this folder.
REM
REM  What it does:
REM    Cached mp4 files live in the app private directory:
REM      /data/data/<PKG>/app_flutter/m3u8_task/*/*.mp4
REM    Windows Explorer cannot see that directory. This script:
REM      1) connects to LDPlayer over ADB (127.0.0.1:5555)
REM      2) uses root (su) to copy mp4 files to /sdcard/Download/tangxin
REM      3) pulls that folder to the PC destination below
REM
REM  Prerequisites (see README for click-by-click steps):
REM    - LDPlayer running, TangxinVlog installed and logged in
REM    - LDPlayer Settings > Other > ROOT permission: ON
REM    - LDPlayer Settings > Other > ADB debugging: local connection ON
REM    - At least one video cached inside the app (My Cache page)
REM ============================================================

REM Use UTF-8 console so Chinese file names display correctly.
chcp 65001 >nul

REM ------------------------------------------------------------
REM  CUSTOMIZE THESE THREE LINES FOR YOUR OWN PC
REM ------------------------------------------------------------
REM  ADB: full path of adb.exe inside YOUR LDPlayer install folder.
REM       Example below is the author's netbar PC (Z: drive).
REM       Typical home PC: C:\LDPlayer\LDPlayer9\adb.exe
set ADB=Z:\LDPlayer\LDPlayer9\adb.exe

REM  DEST: PC folder that receives the videos.
REM        Files land in %DEST%\tangxin\
set DEST=Z:\download\2

REM  PKG: Android package name of TangxinVlog.
REM       Verify yours with:  adb shell "pm list packages -3"
set PKG=com.android.rwls.gqcvst

REM  NOTE: ADB port 5555 is LDPlayer instance #0.
REM        Instance #1 uses 5557, #2 uses 5559, and so on.
REM        If you use another instance, replace every 5555 below.

REM Create the destination folder first so it exists even on failure.
if not exist "%DEST%\tangxin" mkdir "%DEST%\tangxin"
echo Destination folder ready: %DEST%\tangxin

echo [1/5] Connect emulator...
"%ADB%" connect 127.0.0.1:5555
REM Verify root: output must contain uid=0(root).
REM -s pins the device because LDPlayer also appears as emulator-5554;
REM without -s, adb stops with "more than one device/emulator".
"%ADB%" -s 127.0.0.1:5555 shell su -c id
if errorlevel 1 goto :fail

echo [2/5] List cached mp4 in emulator...
"%ADB%" -s 127.0.0.1:5555 shell "su -c 'ls -lh /data/data/%PKG%/app_flutter/m3u8_task/*/*.mp4'"
if errorlevel 1 goto :fail

echo [3/5] Copy to shared storage...
REM Clear the shared staging folder first, otherwise videos deleted
REM in the app would be pulled again from /sdcard leftovers.
REM Then private dir -> /sdcard/Download/tangxin (adb pull can read /sdcard).
"%ADB%" -s 127.0.0.1:5555 shell "su -c 'rm -rf /sdcard/Download/tangxin; mkdir -p /sdcard/Download/tangxin; cp /data/data/%PKG%/app_flutter/m3u8_task/*/*.mp4 /sdcard/Download/tangxin/'"
if errorlevel 1 goto :fail

echo [4/5] Pull to PC...
REM IMPORTANT: no trailing backslash inside the quotes.
REM "%DEST%\" breaks adb argument parsing (Invalid argument).
"%ADB%" -s 127.0.0.1:5555 pull /sdcard/Download/tangxin "%DEST%"
if errorlevel 1 goto :fail

echo [5/5] Result:
dir "%DEST%\tangxin"
echo Done. Files are in %DEST%\tangxin
pause
exit /b 0

:fail
echo.
echo FAILED at step above. Check: LDPlayer running, ROOT ON, ADB local connection ON.
echo Screenshot this window and send it.
pause
exit /b 1
