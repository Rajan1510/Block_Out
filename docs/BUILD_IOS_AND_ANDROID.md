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

## Device Compatibility Notes
- **Android 9+ (API 28+)**: `scripts/sync-native-icons.mjs` locks `minSdkVersion = 26` and portrait orientation, and the responsive viewport (`--app-height` + `ResizeObserver`) fits all phone and tablet screen ratios.
- **iOS 11+**: The web/PWA bundle compiles to `es2018` / `safari11` with `-webkit-fill-available` + JS `--app-height` fallbacks for iOS 11+ Safari (`Add to Home Screen`). Note that native Capacitor 9 iOS `.ipa` builds require iOS 15+ in Xcode; if you must compile a native `.ipa` specifically for physical iOS 11–14 hardware, use Capacitor 4 (`@capacitor/ios@^4`) on macOS Xcode.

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
