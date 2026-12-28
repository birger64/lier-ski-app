const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const plist = require('@expo/plist').default;
const { withPodfile } = require('expo/config-plugins');

function withAnalyticsPods(config) {
  return withPodfile(config, (mod) => {
    const flags = '$RNFirebaseAsStaticFramework = true\n$RNFirebaseAnalyticsWithoutAdIdSupport = true\n';
    if (!mod.modResults.contents.includes(flags)) {
      mod.modResults.contents = flags + mod.modResults.contents;
    }
    return mod;
  });
}

// Firebase project linked to GA4 property 218074297. Keep both existing app streams.
function verifyFirebase({ ios, android }) {
  const project = 'lier-ski-web-and-apps';
  const apple = plist.parse(readFileSync(join(__dirname, ios.googleServicesFile), 'utf8'));
  const google = JSON.parse(readFileSync(join(__dirname, android.googleServicesFile), 'utf8'));
  const client = google.client.find(({ client_info: info }) =>
    info.android_client_info.package_name === android.package);
  if (
    apple.PROJECT_ID !== project ||
    apple.BUNDLE_ID !== ios.bundleIdentifier ||
    apple.GOOGLE_APP_ID !== '1:118501353839:ios:2398d72b8b8d7ffbcc209a' ||
    google.project_info.project_id !== project ||
    client?.client_info.mobilesdk_app_id !== '1:118501353839:android:ce1ba01f7019ef50cc209a'
  ) {
    throw new Error('Expected the existing Lier Ski Firebase registrations for GA4 property 218074297.');
  }
}

module.exports = ({ config }) => {
  if (process.env.APP_VARIANT !== 'production') return config;
  const production = {
    ...config,
    name: 'Lier Ski',
    scheme: 'lierski',
    ios: {
      ...config.ios,
      bundleIdentifier: 'com.ovensen.lierski',
      googleServicesFile: './firebase/GoogleService-Info.plist',
    },
    android: {
      ...config.android,
      package: 'com.ovensen.lierski2',
      googleServicesFile: './firebase/google-services.json',
      blockedPermissions: ['com.google.android.gms.permission.AD_ID'],
    },
    plugins: [
      ...config.plugins,
      '@react-native-firebase/app',
      ['expo-build-properties', { ios: { useFrameworks: 'static' } }],
      withAnalyticsPods,
    ],
  };
  verifyFirebase(production);
  return production;
};
