// Native builds launched by the IDE may not inherit the prebuild environment.
const { existsSync } = require('node:fs');
const { join } = require('node:path');
const production = process.env.APP_VARIANT === 'production' || require('./package.json').lierProduction;
const platforms = {};
if (!production && !existsSync(join(__dirname, 'android/app/google-services.json'))) {
  platforms.android = null;
}
if (!production && !existsSync(join(__dirname, 'ios/LierSki/GoogleService-Info.plist'))) {
  platforms.ios = null;
}
module.exports = {
  dependencies: {
    '@react-native-firebase/app': { platforms },
    '@react-native-firebase/analytics': { platforms },
  },
};
