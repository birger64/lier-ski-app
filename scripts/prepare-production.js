const { execFileSync } = require('node:child_process');
const { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');

const root = join(__dirname, '..');
const pkg = require('../package.json');
const config = require('../app.json').expo;
process.env.APP_VARIANT = 'production';
const release = require('../app.config')({ config });

// A fresh snapshot keeps Xcode signing, Pods and Gradle state separate from development.
const output = join(root, '.production');
mkdirSync(output, { recursive: true });
const cwd = mkdtempSync(join(output, release.version + '-'));
console.log('Production workspace', cwd);
for (const name of [
  'app', 'src', 'assets', 'index.ts', 'styles.d.ts', 'tsconfig.json', 'package-lock.json',
  'app.json', 'app.config.js', 'metro.config.js', 'react-native.config.js', 'firebase.json',
  release.ios.googleServicesFile, release.android.googleServicesFile,
]) {
  cpSync(join(root, name), join(cwd, name), { recursive: true });
}
// Xcode and Android Studio can run Expo without inheriting shell variables.
writeFileSync(join(cwd, 'package.json'), JSON.stringify({ ...pkg, lierProduction: true }, null, 2));
const options = { cwd, stdio: 'inherit' };
execFileSync('npm', ['ci', '--prefer-offline', '--no-audit', '--no-fund'], options);
execFileSync(join(cwd, 'node_modules/.bin/expo'), ['prebuild', '--no-install'], options);
const read = (path) => readFileSync(join(cwd, path), 'utf8');
const gradle = read('android/app/build.gradle');
assert.ok(gradle.includes("applicationId '" + release.android.package + "'"));
assert.ok(gradle.includes('versionCode ' + release.android.versionCode));
assert.ok(gradle.includes('versionName "' + release.version + '"'));
assert.doesNotMatch(gradle.slice(gradle.indexOf('release {')), /signingConfigs\.debug/);
const project = read('ios/LierSki.xcodeproj/project.pbxproj');
assert.ok(project.includes('DEVELOPMENT_TEAM = ' + release.ios.appleTeamId));
assert.ok(project.replaceAll('"', '').includes('PRODUCT_BUNDLE_IDENTIFIER = ' + release.ios.bundleIdentifier + ';'));
assert.ok(project.includes('CURRENT_PROJECT_VERSION = ' + release.ios.buildNumber + ';'));
assert.ok(project.includes('MARKETING_VERSION = ' + release.version + ';'));
const info = require('@expo/plist').default.parse(read('ios/LierSki/Info.plist'));
assert.equal(info.CFBundleVersion, release.ios.buildNumber);
assert.equal(info.CFBundleShortVersionString, release.version);
assert.ok(info.NSLocationWhenInUseUsageDescription?.trim(), 'Missing iOS location purpose string (ITMS-90683)');
console.log('Android Studio:', join(cwd, 'android'));
console.log('Run pod install in', join(cwd, 'ios'), 'then open LierSki.xcworkspace');
