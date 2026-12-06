import appVersionData from '../../app.version.json';

export interface AppChangelogEntry {
  version: string;
  buildNumber: number;
  date: string;
  notes: string[];
}

export interface AppInfo {
  appName: string;
  shortName: string;
  appId: string;
  windowsGuid: string;
  version: string;
  buildNumber: number;
  author: string;
  releaseDate: string;
  tagline: string;
  changelog: AppChangelogEntry[];
}

export const APP_INFO: AppInfo = {
  ...appVersionData,
  tagline: 'Your Knowledge. Always Available.',
};
