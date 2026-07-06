# Number Match Puzzle Game - Build Script
# Run this in PowerShell to build the APK from scratch

Write-Host "=== Building Number Match Puzzle Game ===" -ForegroundColor Cyan

# Set environment variables
$env:JAVA_HOME = "C:\tools\jdk-17.0.2"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"

Write-Host "JAVA_HOME: $env:JAVA_HOME" -ForegroundColor Gray
Write-Host "ANDROID_HOME: $env:ANDROID_HOME" -ForegroundColor Gray

# Step 1: Install dependencies
Write-Host "`n[1/3] Installing npm dependencies..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "npm install failed!" -ForegroundColor Red; exit 1 }

# Step 2: Bundle JS
Write-Host "`n[2/3] Bundling JavaScript..." -ForegroundColor Yellow
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res
if ($LASTEXITCODE -ne 0) { Write-Host "Bundle failed!" -ForegroundColor Red; exit 1 }

# Step 3: Build APK
Write-Host "`n[3/3] Building APK..." -ForegroundColor Yellow
Set-Location -Path android
.\gradlew.bat assembleDebug
Set-Location -Path ..

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n=== BUILD SUCCESSFUL ===" -ForegroundColor Green
    Write-Host "APK: android\app\build\outputs\apk\debug\app-debug.apk" -ForegroundColor Green
} else {
    Write-Host "`n=== BUILD FAILED ===" -ForegroundColor Red
}
