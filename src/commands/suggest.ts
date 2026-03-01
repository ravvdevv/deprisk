import chalk from 'chalk';
import ora from 'ora';
import { DependencyAnalyzer } from '../analyzer/dependencyAnalyzer';
import { DependencyEvaluator } from '../evaluator/dependencyEvaluator';
import { DependencyRecommender } from '../recommender/dependencyRecommender';
import { table } from 'table';

export async function suggestAction(path: string) {
  const spinner = ora(chalk.blue('Fetching recommendations...')).start();
  
  try {
    const analyzer = new DependencyAnalyzer(path);
    const dependencies = await analyzer.analyze();
    const evaluator = new DependencyEvaluator();
    const recommender = new DependencyRecommender();
    
    const results = [];
    const batchSize = 5;
    
    for (let i = 0; i < dependencies.length; i += batchSize) {
      const batch = dependencies.slice(i, i + batchSize);
      const batchEvaluations = await Promise.all(batch.map(dep => evaluator.evaluate(dep)));
      
      for (const health of batchEvaluations) {
        if (health.isDeprecated || health.score < 80) {
          const rec = recommender.getRecommendation(health);
          if (rec) {
            results.push(rec);
          }
        }
      }
      spinner.text = chalk.blue(`Processing recommendations... (${Math.min(i + batchSize, dependencies.length)}/${dependencies.length})`);
    }
    
    spinner.succeed(chalk.green(`Analysis complete: Found ${results.length} improvement opportunities.`));
    
    if (results.length === 0) {
      console.log(chalk.green('\nNo recommendations found. Your dependencies look modern and healthy.'));
      return;
    }

    console.log(chalk.bold('\nModern Alternatives Suggestions'));
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    const tableData = [
      [chalk.bold('Package'), chalk.bold('Suggested Alternative'), chalk.bold('Confidence')]
    ];

    results.forEach(rec => {
      tableData.push([
        rec.original,
        rec.suggested,
        chalk.green(rec.score.toString() + '%')
      ]);
      console.log(`${chalk.cyan.bold(rec.original)} → ${chalk.green.bold(rec.suggested)}`);
      console.log(`${chalk.gray(rec.reason)}\n`);
    });

  } catch (error: any) {
    spinner.fail(chalk.red(`Suggest command failed: ${error.message}`));
    process.exit(1);
  }
}
