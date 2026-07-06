# Build Instructions (PowerShell - No Android Studio)

## Prerequisites

- **Node.js** >= 18
- **JDK 17** installed at `C:\tools\jdk-17.0.2`
- **Android SDK** at `C:\Users\<username>\AppData\Local\Android\Sdk`
- Platform 33, Build-tools 33.0.1

## Setup Environment Variables

Run these once per PowerShell session:

```powershell
$env:JAVA_HOME = "C:\tools\jdk-17.0.2"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
```

## Build APK

```powershell
# 1. Install dependencies
cd D:\react_native\number-match-game
npm install

# 2. Bundle JS
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res

# 3. Build APK
cd android
.\gradlew.bat assembleDebug

# 4. APK output at:
#    android\app\build\outputs\apk\debug\app-debug.apk
```

## Quick Build (one command)

```powershell
$env:JAVA_HOME = "C:\tools\jdk-17.0.2"; cd D:\react_native\number-match-game; npm install; npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res; cd android; .\gradlew.bat assembleDebug
```

## Run Tests

```powershell
cd D:\react_native\number-match-game
npm test
```

## Troubleshooting

- **JAVA_HOME not set**: Run `$env:JAVA_HOME = "C:\tools\jdk-17.0.2"` before building
- **APK not updating**: Run `cd android; .\gradlew.bat clean assembleDebug` to force rebuild
- **SDK not found**: Set `$env:ANDROID_HOME` to your Android SDK path
