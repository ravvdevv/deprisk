import fs from 'fs/promises';
import path from 'path';

export interface PackageJson {
  name: string;
  version: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

export interface Dependency {
  name: string;
  version: string;
  isDev: boolean;
}

export class DependencyAnalyzer {
  private projectPath: string;
  private packageJsonContent: PackageJson | null = null;

  constructor(projectPath: string) {
    this.projectPath = path.resolve(projectPath);
  }

  public async analyze(): Promise<Dependency[]> {
    const packageJsonPath = path.join(this.projectPath, 'package.json');
    
    try {
      const content = await fs.readFile(packageJsonPath, 'utf-8');
      this.packageJsonContent = JSON.parse(content);
    } catch (error) {
      throw new Error(`Could not find or parse package.json at ${this.projectPath}`);
    }

    const dependencies: Dependency[] = [];

    if (this.packageJsonContent?.dependencies) {
      for (const [name, version] of Object.entries(this.packageJsonContent.dependencies)) {
        dependencies.push({ name, version, isDev: false });
      }
    }

    if (this.packageJsonContent?.devDependencies) {
      for (const [name, version] of Object.entries(this.packageJsonContent.devDependencies)) {
        dependencies.push({ name, version, isDev: true });
      }
    }

    return dependencies;
  }

  public getProjectName(): string {
    return this.packageJsonContent?.name || 'unknown-project';
  }
}
