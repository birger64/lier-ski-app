const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const plist = require('@expo/plist').default;
const { withAppBuildGradle, withGradleProperties, withPodfile, withXcodeProject } = require('expo/config-plugins');

// Reusing the Android Studio daemon for debug and release exhausted 512 MiB.
function withReleaseGradleMemory(config) {
  return withGradleProperties(config, (mod) => {
    const args = mod.modResults.find(item => item.type === 'property' && item.key === 'org.gradle.jvmargs');
    if (args) {
      args.value = args.value.replace(/-XX:MaxMetaspaceSize=512m\b/, '-XX:MaxMetaspaceSize=1024m');
    }
    return mod;
  });
}

// Android Studio supplies the selected upload key when generating a signed bundle.
// Without it, a release must stay unsigned, never signed with Expo's debug key.
function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    const release = /(buildTypes\s*\{[\s\S]*?\brelease\s*\{)([\s\S]*?)(\n        \})/;
    const source = mod.modResults.contents;
    const body = source.match(release)?.[2];
    if (!body) throw new Error('Check the Android release template before building.');
    const unsigned = body.replace(/^ +signingConfig signingConfigs\.debug\s*$/m, '');
    if (/signingConfig/.test(unsigned)) throw new Error('Unexpected release signing configuration.');
    mod.modResults.contents = source.replace(release, (_, start, _body, end) => start + unsigned + end);
    return mod;
  });
}

// Keep Xcode's General tab in sync with the values Expo writes to Info.plist.
function withReleaseVersion(config) {
  return withXcodeProject(config, (mod) => {
    for (const entry of Object.values(mod.modResults.pbxXCBuildConfigurationSection())) {
      const settings = entry.buildSettings;
      if (settings?.INFOPLIST_FILE) {
        settings.MARKETING_VERSION = config.version;
        settings.CURRENT_PROJECT_VERSION = config.ios.buildNumber;
      }
    }
    return mod;
  });
}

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
  if (process.env.APP_VARIANT !== 'production' && !require('./package.json').lierProduction) return config;
  const production = {
    ...config,
    name: 'Lier Ski',
    version: '4.0.0',
    scheme: 'lierski',
    ios: {
      ...config.ios,
      buildNumber: '15',
      appleTeamId: '6DHWAYNAB8',
      infoPlist: {
        CFBundleDevelopmentRegion: 'nb',
        NSLocationWhenInUseUsageDescription:
          'Kartbiblioteket støtter visning av posisjonen din i løypekartet. Denne versjonen av Lier Ski bruker ikke posisjonen din.',
      },
      bundleIdentifier: 'com.ovensen.lierski',
      googleServicesFile: './firebase/GoogleService-Info.plist',
    },
    android: {
      ...config.android,
      versionCode: 14,
      package: 'com.ovensen.lierski2',
      googleServicesFile: './firebase/google-services.json',
      blockedPermissions: [
        'com.google.android.gms.permission.AD_ID',
        'android.permission.ACCESS_ADSERVICES_AD_ID',
        'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
        'android.permission.ACCESS_COARSE_LOCATION',
        'android.permission.ACCESS_FINE_LOCATION',
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
      ],
    },
    plugins: [
      ...config.plugins,
      '@react-native-firebase/app',
      ['expo-build-properties', {
        ios: {
          useFrameworks: 'static',
          // Both Firebase bridges import non-modular React headers on Expo SDK 54.
          forceStaticLinking: ['RNFBApp', 'RNFBAnalytics'],
        },
      }],
      withAnalyticsPods,
      withReleaseGradleMemory,
      withReleaseSigning,
      withReleaseVersion,
    ],
  };
  verifyFirebase(production);
  return production;
};
