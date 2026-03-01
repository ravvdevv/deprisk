import { DependencyHealth } from '../evaluator/dependencyEvaluator';

export interface Recommendation {
  original: string;
  suggested: string;
  reason: string;
  score: number;
}

export class DependencyRecommender {
  private static MAPPINGS: Record<string, { suggested: string, reason: string }> = {
    'request': { suggested: 'axios', reason: 'request is deprecated and no longer maintained. axios is modern and widely used.' },
    'left-pad': { suggested: 'pad-left', reason: 'legacy package with minimal utility.' },
    'moment': { suggested: 'date-fns', reason: 'moment is in maintenance mode; date-fns is modular and immutable.' },
    'lodash': { suggested: 'native JS methods', reason: 'Many lodash features are now native in modern Node.js/Browsers.' },
    'node-fetch': { suggested: 'undici', reason: 'undici is faster and better supported in modern Node.js environment.' },
    'bluebird': { suggested: 'Native Promise', reason: 'Native Promises are now standard and performant.' }
  };

  public getRecommendation(dependency: DependencyHealth): Recommendation | null {
    const mapping = DependencyRecommender.MAPPINGS[dependency.name];
    if (mapping) {
      return {
        original: dependency.name,
        suggested: mapping.suggested,
        reason: mapping.reason,
        score: 95 // Hardcoded for now
      };
    }
    
    // If not in mapping but deprecated, we could use an AI search or similar logic here.
    return null;
  }
}
