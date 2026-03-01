import chalk from 'chalk';
import ora from 'ora';
import { DependencyAnalyzer } from '../analyzer/dependencyAnalyzer';
import { DependencyEvaluator, DependencyHealth } from '../evaluator/dependencyEvaluator';
import { table } from 'table';

export async function scanAction(path: string, options: { json: boolean }) {
  const spinner = ora(chalk.blue('Analyzing dependency health...')).start();
  
  try {
    const analyzer = new DependencyAnalyzer(path);
    const dependencies = await analyzer.analyze();
    const evaluator = new DependencyEvaluator();
    
    // Evaluate in parallel with a concurrency limit (e.g., 5 at a time)
    const results: DependencyHealth[] = [];
    const batchSize = 5;
    
    for (let i = 0; i < dependencies.length; i += batchSize) {
      const batch = dependencies.slice(i, i + batchSize);
      const batchResults = await Promise.all(batch.map(dep => evaluator.evaluate(dep)));
      results.push(...batchResults);
      spinner.text = chalk.blue(`Analyzing dependencies... (${results.length}/${dependencies.length})`);
    }
    
    spinner.succeed(chalk.green(`Analysis complete: ${dependencies.length} packages scanned.`));
    
    const overallScore = Math.round(results.reduce((acc, r) => acc + r.score, 0) / (results.length || 1));
    const scoreColor = overallScore > 80 ? chalk.green : (overallScore > 50 ? chalk.yellow : chalk.red);

    let riskLevel = 'High';
    if (overallScore >= 90) riskLevel = 'Minimal';
    else if (overallScore >= 70) riskLevel = 'Low';
    else if (overallScore >= 40) riskLevel = 'Medium';

    if (options.json) {
      console.log(JSON.stringify({ project: analyzer.getProjectName(), overallScore, riskLevel, results }, null, 2));
    } else {
      console.log(chalk.bold('\ndeprisk - Dependency Risk Advisor'));
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log(`Project:    ${chalk.cyan(analyzer.getProjectName())}`);
      console.log(`Health:     ${scoreColor(overallScore + '%')} (Higher is better)`);
      console.log(`Risk Level: ${scoreColor(riskLevel.toUpperCase())}`);
      console.log(`Packages:   ${dependencies.length}\n`);

      const declining = results.filter(r => r.score < 70 || r.isDeprecated);
      
      if (declining.length > 0) {
        console.log(chalk.yellow(`Found ${declining.length} dependencies that are outdated or declining:\n`));
        
        const tableData = [
          [chalk.bold('Package'), chalk.bold('Score'), chalk.bold('Last Release'), chalk.bold('Trend'), chalk.bold('Status')]
        ];

        declining.sort((a, b) => a.score - b.score).forEach(r => {
          const status = r.isDeprecated ? chalk.red('DEPRECATED') : (r.score < 50 ? chalk.red('Low Maintenance') : chalk.yellow('Declining'));
          const scoreColor = r.score < 50 ? chalk.red : chalk.yellow;
          const trendColor = r.trend === 'increasing' ? chalk.green : (r.trend === 'declining' ? chalk.red : chalk.yellow);
          
          const releaseDate = r.lastRelease === 'unknown' 
            ? 'Unknown' 
            : new Date(r.lastRelease).toLocaleDateString();

          tableData.push([
            r.name,
            scoreColor(r.score.toString() + '%'),
            releaseDate,
            trendColor(r.trend),
            status
          ]);
        });

        console.log(table(tableData));
      } else {
        console.log(chalk.green('All dependencies appear to be healthy and well-maintained!'));
      }
    }
  } catch (error: any) {
    spinner.fail(chalk.red(`Scan failed: ${error.message}`));
    process.exit(1);
  }
}
