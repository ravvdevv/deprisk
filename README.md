# deprisk

Dependency Risk Advisor for Node.js projects.

Identify maintenance risks, declining trends, and deprecated packages in your project. Deprisk suggests modern alternatives to help minimize technical debt and ensure long-term stability.

## Features

- **Risk Assessment**: Analyze dependencies for maintenance activity, usage trends, and deprecation status.
- **Health Scoring**: Get an overall health score for your project's dependency tree.
- **Trend Detection**: identify packages losing community momentum before they are abandoned.
- **Mitigation Suggestions**: Curated suggestions for modern replacements of high-risk legacy packages.
- **CI/CD Integration**: JSON output for automated build pipeline checks.

## Installation

Install globally via npm:

```bash
npm install -g deprisk
```

Or run directly with npx:

```bash
npx deprisk scan .
```

## Usage

### Scan for Dependency Risk

Analyze the current project to see health scores and risk levels.

```bash
deprisk scan .
```

To output results in JSON format for automation:

```bash
deprisk scan . --json
```

### Get Migration Suggestions

Get recommended modern alternatives for declining or deprecated packages.

```bash
deprisk suggest .
```

## How It Works

Deprisk evaluates risk factors by pulling real-time data from the npm registry and download statistics:

1. **Maintenance**: Time since last update and release frequency.
2. **Deprecation**: Official deprecation status on the npm registry.
3. **Popularity**: Weekly download volume and long-term trends.
4. **Community Health**: Heuristics to detect if a package is gaining or losing users.

## License

MIT [LICENSE](./LICENSE)
