# Building BLOCK OUT! for Android (APK) and iOS

## Local Web Development
```bash
npm install
npm run verify:levels   # Runs BFS solver across all 50 levels
npm run dev             # Starts Vite dev server on port 3000
```

## Building Android APK Locally
Requires Node 24+, Java 21, and Android Studio / Android SDK:
```bash
npm run build
npm install @capacitor/android@^9.2.0
npx cap add android
npx cap sync android
npm run cap:sync-icons
cd android && ./gradlew assembleDebug
```
The output APK is located at `android/app/build/outputs/apk/debug/app-debug.apk`.
Or push to `main` to trigger `.github/workflows/android-apk.yml` and download the APK artifact from GitHub Actions.

## Building iOS App (Mac + Xcode Required)
iOS builds require macOS with Xcode 15+ and CocoaPods installed:
```bash
npm run build
npm install @capacitor/ios
npx cap add ios
npx cap sync ios
npm run cap:sync-icons
npx cap open ios
```
Inside Xcode:
1. Select the **App** target and configure your **Signing & Capabilities** Team.
2. Verify `Bundle Identifier` is `com.yourname.blockout` and `Device Orientation` is **Portrait**.
3. Choose an iPhone simulator or physical iOS device and press **Run (Cmd + R)** or **Product → Archive** for App Store / TestFlight distribution.
