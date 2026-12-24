import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

function readJson(relativePath: string) {
  return JSON.parse(readFileSync(resolve(root, relativePath), 'utf8'));
}

function parseFrontmatter(text: string) {
  if (!text.startsWith('---\n')) {
    throw new Error('frontmatter must open with ---');
  }
  const rest = text.slice(4);
  const end = rest.indexOf('\n---\n');
  if (end < 0) {
    throw new Error('frontmatter must close with ---');
  }

  const data: Record<string, string> = {};
  for (const line of rest.slice(0, end).split('\n')) {
    if (!line.trim() || line.startsWith(' ') || line.startsWith('\t')) continue;
    const colon = line.indexOf(':');
    if (colon < 0) throw new Error(`invalid frontmatter line: ${line}`);
    data[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return data;
}

describe('manifest and skill parity', () => {
  const pkg = readJson('package.json');
  const server = readJson('server.json');
  const plugin = readJson('.claude-plugin/plugin.json');
  const marketplace = readJson('.claude-plugin/marketplace.json');
  const mcp = readJson('.mcp.json');
  const tsconfig = readJson('tsconfig.json');

  it('keeps versions aligned across package, server, plugin, and MCP args', () => {
    expect(server.version).toBe(pkg.version);
    expect(plugin.version).toBe(pkg.version);
    expect(server.packages[0].version).toBe(pkg.version);
    expect(mcp.mcpServers.splera.args).toContain(`splera-mcp@${pkg.version}`);
  });

  it('keeps package identity aligned with the MCP registry manifest', () => {
    expect(pkg.mcpName).toBe(server.name);
    expect(server.packages[0].identifier).toBe(pkg.name);
  });

  it('requires Claude plugin fields and an icon file on disk', () => {
    for (const field of [
      'name',
      'displayName',
      'version',
      'description',
      'license',
      'homepage',
      'repository',
      'icon',
    ]) {
      expect(typeof plugin[field]).toBe('string');
      expect(plugin[field].length).toBeGreaterThan(0);
    }
    expect(existsSync(resolve(root, plugin.icon))).toBe(true);
  });

  it('points the marketplace entry at the local splera plugin', () => {
    const entry = marketplace.plugins.find((pluginEntry: { name: string }) => pluginEntry.name === 'splera');
    expect(entry).toBeTruthy();
    expect(entry.source).toBe('./');
  });

  it('requires skill frontmatter names to match their directories', () => {
    const skillsDir = resolve(root, 'skills');
    const skillDirs = readdirSync(skillsDir, { withFileTypes: true }).filter((entry) =>
      entry.isDirectory()
    );
    expect(skillDirs.length).toBeGreaterThan(0);

    for (const dir of skillDirs) {
      const skillPath = resolve(skillsDir, dir.name, 'SKILL.md');
      const frontmatter = parseFrontmatter(readFileSync(skillPath, 'utf8'));
      expect(frontmatter.name).toBe(dir.name);
      expect(frontmatter.description.length).toBeGreaterThan(0);
    }
  });

  it('points the CLI binary inside the TypeScript outDir', () => {
    const binPath = pkg.bin['splera-mcp'].replace(/^\.\//, '');
    const outDir = String(tsconfig.compilerOptions.outDir).replace(/^\.\//, '').replace(/\/$/, '');
    expect(binPath.startsWith(`${outDir}/`)).toBe(true);
  });
});
