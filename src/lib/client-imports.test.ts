import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import ts from 'typescript';

// What a client component imports, directly or through other modules, ends up in the scripts of
// the browser. The content must not: it would ship in both languages, with every field it has.
const SRC = path.resolve('src');
const FORBIDDEN = ['content/', 'lib/constants/'];

const tsconfig = ts.readConfigFile('tsconfig.json', ts.sys.readFile).config;
const { options } = ts.parseJsonConfigFileContent(tsconfig, ts.sys, process.cwd());

const relative = (file: string) => path.relative(SRC, file).replaceAll('\\', '/');

// The modules of the repo that a file imports, re-exports or loads with import()
function importsOf(file: string): string[] {
  if (file.endsWith('.json')) {
    return [];
  }
  return ts.preProcessFile(readFileSync(file, 'utf8'), true, true).importedFiles.flatMap(({ fileName }) => {
    const resolved = ts.resolveModuleName(fileName, file, options, ts.sys).resolvedModule;
    return resolved && !resolved.isExternalLibraryImport ? [path.resolve(resolved.resolvedFileName)] : [];
  });
}

// Every module reached from a file, with the chain of imports that leads to it
function reachableFrom(entry: string): Map<string, string[]> {
  const chains = new Map([[entry, [relative(entry)]]]);
  // A Map also visits what is added to it while it is being walked
  for (const [file, chain] of chains) {
    for (const imported of importsOf(file)) {
      if (!chains.has(imported)) {
        chains.set(imported, [...chain, relative(imported)]);
      }
    }
  }
  return chains;
}

describe('client components', () => {
  it('never reach the content, so it stays out of the browser files', () => {
    const clientFiles = globSync('**/*.{ts,tsx}', { cwd: SRC })
      .map((file) => path.join(SRC, file))
      .filter((file) => /^\s*['"]use client['"]/m.test(readFileSync(file, 'utf8')));
    assert.ok(clientFiles.length > 0, 'no client component found');

    const leaks = clientFiles.flatMap((file) => [...reachableFrom(file)]
      .filter(([imported]) => FORBIDDEN.some((folder) => relative(imported).startsWith(folder)))
      .map(([, chain]) => chain.join(' → ')));

    assert.deepEqual(leaks, []);
  });

  // The same walk from the page, which does read the profile: without this, a walk that
  // stopped resolving the imports would find no leak and pass
  it('would be caught: the walk does reach the profile from the page', () => {
    const reached = reachableFrom(path.join(SRC, 'app/[locale]/page.tsx'));

    assert.ok(reached.has(path.join(SRC, 'content/profile.json')));
  });
});
