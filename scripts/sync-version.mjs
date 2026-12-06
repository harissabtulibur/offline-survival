import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const appVersionPath = path.join(rootDir, 'app.version.json');
const rootPkgPath = path.join(rootDir, 'package.json');
const electronPkgPath = path.join(rootDir, 'electron', 'package.json');
const androidGradlePath = path.join(rootDir, 'android', 'app', 'build.gradle');
const stringsXmlPath = path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'values', 'strings.xml');

const appMeta = JSON.parse(fs.readFileSync(appVersionPath, 'utf8'));

const bumpArg = process.argv.find((a) => a.startsWith('--bump='));
if (bumpArg) {
  const mode = bumpArg.split('=')[1];
  const parts = String(appMeta.version).split('.').map((n) => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.push(0);
  if (mode === 'major') {
    parts[0] += 1;
    parts[1] = 0;
    parts[2] = 0;
  } else if (mode === 'minor') {
    parts[1] += 1;
    parts[2] = 0;
  } else {
    parts[2] += 1;
  }
  appMeta.version = parts.join('.');
  appMeta.buildNumber = (Number(appMeta.buildNumber) || 1) + 1;
  appMeta.releaseDate = new Date().toISOString().slice(0, 10);
  if (Array.isArray(appMeta.changelog)) {
    const exists = appMeta.changelog.some(
      (c) => c.version === appMeta.version && c.buildNumber === appMeta.buildNumber
    );
    if (!exists) {
      appMeta.changelog.unshift({
        version: appMeta.version,
        buildNumber: appMeta.buildNumber,
        date: appMeta.releaseDate,
        notes: [`Pembaruan build ${appMeta.buildNumber} (v${appMeta.version}) dengan dukungan update in-place.`],
      });
    }
  }
  fs.writeFileSync(appVersionPath, JSON.stringify(appMeta, null, 2) + '\n', 'utf8');
}

// Sync root package.json
const rootPkg = JSON.parse(fs.readFileSync(rootPkgPath, 'utf8'));
rootPkg.version = appMeta.version;
rootPkg.author = appMeta.author;
fs.writeFileSync(rootPkgPath, JSON.stringify(rootPkg, null, 2) + '\n', 'utf8');

// Sync electron/package.json if exists
if (fs.existsSync(electronPkgPath)) {
  const electronPkg = JSON.parse(fs.readFileSync(electronPkgPath, 'utf8'));
  electronPkg.version = appMeta.version;
  electronPkg.author = appMeta.author;
  electronPkg.build = electronPkg.build || {};
  electronPkg.build.appId = appMeta.appId;
  electronPkg.build.productName = appMeta.appName;
  if (electronPkg.build.nsis) {
    electronPkg.build.nsis.guid = appMeta.windowsGuid;
  }
  fs.writeFileSync(electronPkgPath, JSON.stringify(electronPkg, null, 2) + '\n', 'utf8');
}

// Sync android/app/build.gradle if exists
if (fs.existsSync(androidGradlePath)) {
  let gradle = fs.readFileSync(androidGradlePath, 'utf8');
  gradle = gradle.replace(/applicationId\s+"[^"]+"/, `applicationId "${appMeta.appId}"`);
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${appMeta.buildNumber}`);
  gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${appMeta.version}"`);
  fs.writeFileSync(androidGradlePath, gradle, 'utf8');
}

// Sync strings.xml if exists
if (fs.existsSync(stringsXmlPath)) {
  let stringsXml = fs.readFileSync(stringsXmlPath, 'utf8');
  stringsXml = stringsXml.replace(
    /<string name="app_name">[^<]*<\/string>/,
    `<string name="app_name">${appMeta.appName}</string>`
  );
  stringsXml = stringsXml.replace(
    /<string name="package_name">[^<]*<\/string>/,
    `<string name="package_name">${appMeta.appId}</string>`
  );
  fs.writeFileSync(stringsXmlPath, stringsXml, 'utf8');
}

console.log(
  `Synced ${appMeta.appName} v${appMeta.version} (buildNumber/versionCode=${appMeta.buildNumber}) by ${appMeta.author}`
);
