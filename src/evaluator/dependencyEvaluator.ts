import axios from 'axios';
import { Dependency } from '../analyzer/dependencyAnalyzer';

export interface DependencyHealth {
  name: string;
  currentVersion: string;
  latestVersion: string;
  lastRelease: string;
  isDeprecated: boolean;
  deprecationMessage?: string;
  weeklyDownloads: number;
  monthlyDownloads: number;
  trend: 'increasing' | 'stable' | 'declining';
  score: number;
}

export class DependencyEvaluator {
  private static NPM_REGISTRY_BASE_URL = 'https://registry.npmjs.org/';
  private static NPM_DOWNLOADS_POINT_URL = 'https://api.npmjs.org/downloads/point/';

  public async evaluate(dependency: Dependency): Promise<DependencyHealth> {
    const encodedName = dependency.name.startsWith('@') 
      ? `@${encodeURIComponent(dependency.name.substring(1))}`
      : encodeURIComponent(dependency.name);

    let latestVersion = 'unknown';
    let lastReleaseDate = 'unknown';
    let isDeprecated = false;
    let deprecationMessage: string | undefined = undefined;
    let weeklyDownloads = 0;
    let monthlyDownloads = 0;
    let trend: 'increasing' | 'stable' | 'declining' = 'stable';

    try {
      // 1. Fetch metadata from registry
      try {
        const registryResponse = await axios.get(`${DependencyEvaluator.NPM_REGISTRY_BASE_URL}${encodedName}`, { timeout: 10000 });
        const metadata = registryResponse.data;
        
        latestVersion = metadata['dist-tags']?.latest || 'unknown';
        if (latestVersion !== 'unknown' && metadata.time) {
          lastReleaseDate = metadata.time[latestVersion] || 'unknown';
        }
        
        if (latestVersion !== 'unknown' && metadata.versions?.[latestVersion]) {
          isDeprecated = metadata.versions[latestVersion].deprecated !== undefined;
          deprecationMessage = metadata.versions[latestVersion].deprecated;
        }
      } catch (regError) {
        // Registry fetch failed, but we might still get downloads
      }

      // 2. Fetch downloads (last week and last month)
      try {
        const [weekRes, monthRes] = await Promise.all([
          axios.get(`${DependencyEvaluator.NPM_DOWNLOADS_POINT_URL}last-week/${encodedName}`, { timeout: 10000 }),
          axios.get(`${DependencyEvaluator.NPM_DOWNLOADS_POINT_URL}last-month/${encodedName}`, { timeout: 10000 })
        ]);

        weeklyDownloads = weekRes.data.downloads || 0;
        monthlyDownloads = monthRes.data.downloads || 0;

        // 3. Simple trend
        const weeklyAverage = monthlyDownloads / 4;
        if (weeklyDownloads < weeklyAverage * 0.8) trend = 'declining';
        else if (weeklyDownloads > weeklyAverage * 1.2) trend = 'increasing';
      } catch (dlError) {
        // Downloads fetch failed
      }

      // 4. Scoring logic
      const score = this.calculateScore(lastReleaseDate, weeklyDownloads, isDeprecated, trend);

      return {
        name: dependency.name,
        currentVersion: dependency.version,
        latestVersion,
        lastRelease: lastReleaseDate,
        isDeprecated,
        deprecationMessage,
        weeklyDownloads,
        monthlyDownloads,
        trend,
        score
      };
    } catch (error) {
      return {
        name: dependency.name,
        currentVersion: dependency.version,
        latestVersion: 'unknown',
        lastRelease: 'unknown',
        isDeprecated: false,
        weeklyDownloads: 0,
        monthlyDownloads: 0,
        trend: 'stable',
        score: 0
      };
    }
  }

  private calculateScore(lastReleaseDate: string, downloads: number, isDeprecated: boolean, trend: string): number {
    if (isDeprecated) return 0;
    
    let score = 100;
    
    if (lastReleaseDate !== 'unknown') {
      const lastRelease = new Date(lastReleaseDate).getTime();
      const now = Date.now();
      const monthsSinceRelease = (now - lastRelease) / (1000 * 60 * 60 * 24 * 30);
      
      if (monthsSinceRelease > 24) score -= 40;
      else if (monthsSinceRelease > 12) score -= 20;
    } else {
      // If we don't know the release date, we penalize it slightly
      score -= 20;
    }
    
    if (downloads > 0) {
      if (downloads < 1000) score -= 20;
    } else {
      // No download data, penalize
      score -= 20;
    }

    if (trend === 'declining') score -= 15;
    
    return Math.max(0, score);
  }
}
