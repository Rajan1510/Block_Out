/**
 * Copies generated Android adaptive icons & iOS AppIcon.appiconset into
 * Capacitor native project directories and enforces portrait orientation.
 */
import fs from 'node:fs';
import path from 'node:path';

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(src, dest, { recursive: true, force: true });
}

// 1. Android adaptive icons & portrait lock
const androidRes = path.resolve('android/app/src/main/res');
if (fs.existsSync(androidRes)) {
  copyDir(path.resolve('resources/android'), androidRes);
  console.log('Synced Android adaptive icons into android/app/src/main/res');

  const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
  if (fs.existsSync(manifestPath)) {
    let manifest = fs.readFileSync(manifestPath, 'utf-8');
    if (!manifest.includes('android:screenOrientation')) {
      manifest = manifest.replace(
        /<activity(\s)/,
        '<activity$1android:screenOrientation="portrait" '
      );
      fs.writeFileSync(manifestPath, manifest);
      console.log('Locked Android activity orientation to portrait.');
    }
  }

  const varsPath = path.resolve('android/variables.gradle');
  if (fs.existsSync(varsPath)) {
    let vars = fs.readFileSync(varsPath, 'utf-8');
    vars = vars.replace(/minSdkVersion\s*=\s*\d+/, 'minSdkVersion = 26');
    fs.writeFileSync(varsPath, vars);
    console.log('Verified Android minSdkVersion = 26 (supports Android 8.0 / 9+ devices).');
  }
}

// 2. iOS AppIcon.appiconset & portrait lock
const iosAppIcon = path.resolve('ios/App/App/Assets.xcassets/AppIcon.appiconset');
if (fs.existsSync(path.resolve('ios/App/App'))) {
  copyDir(path.resolve('resources/ios/AppIcon.appiconset'), iosAppIcon);
  console.log('Synced iOS AppIcon.appiconset into ios/App/App/Assets.xcassets');

  const plistPath = path.resolve('ios/App/App/Info.plist');
  if (fs.existsSync(plistPath)) {
    let plist = fs.readFileSync(plistPath, 'utf-8');
    plist = plist.replace(
      /<key>UISupportedInterfaceOrientations<\/key>\s*<array>[\s\S]*?<\/array>/,
      `<key>UISupportedInterfaceOrientations</key>\n\t<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>`
    );
    fs.writeFileSync(plistPath, plist);
    console.log('Locked iOS interface orientation to portrait.');
  }
}
