import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import ts from 'typescript';

// What a client component imports, directly or through other modules, ends up in the scripts of
// the browser. The content must not: it would ship in both languages, with every field it has.
// It follows imports only: it does not see a server component that hands over too much as a prop
// (the whole profile instead of its email). There, the type of the prop is what keeps it out.
const SRC = path.resolve('src');
const FORBIDDEN = ['content/', 'lib/constants/'];

const tsconfig = ts.readConfigFile('tsconfig.json', ts.sys.readFile).config;
const { options } = ts.parseJsonConfigFileContent(tsconfig, ts.sys, process.cwd());

const relative = (file: string) => path.relative(SRC, file).replaceAll('\\', '/');

const isContent = (file: string) => FORBIDDEN.some((folder) => relative(file).startsWith(folder));

// Whether a file starts with a directive ('use client'), and not a function inside it
function hasDirective(file: string, directive: string): boolean {
  const { statements } = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
  for (const statement of statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) {
      return false;
    }
    if (statement.expression.text === directive) {
      return true;
    }
  }
  return false;
}

// The modules of the repo that a file takes to the browser: what it imports, re-exports or loads
// with import(). The browser only gets a reference to a server action, not what it imports.
function importsOf(file: string): string[] {
  if (file.endsWith('.json') || hasDirective(file, 'use server')) {
    return [];
  }
  // Compiled first, which drops the imports that are only types
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: { ...options, jsx: ts.JsxEmit.Preserve },
  });
  const imported = ts.preProcessFile(outputText, true, true).importedFiles.flatMap(({ fileName }) => {
    const resolved = ts.resolveModuleName(fileName, file, options, ts.sys).resolvedModule;
    return resolved && !resolved.isExternalLibraryImport ? [path.resolve(resolved.resolvedFileName)] : [];
  });
  return [...new Set(imported)];
}

// Every module reached from some files, each once, with the shortest chain of imports to it
function reachableFrom(entries: string[]): Map<string, string[]> {
  const chains = new Map(entries.map((entry) => [entry, [relative(entry)]]));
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
    const clientFiles = globSync('**/*.{ts,tsx,js,jsx}', { cwd: SRC })
      .map((file) => path.join(SRC, file))
      .filter((file) => hasDirective(file, 'use client'));
    assert.ok(clientFiles.length > 0, 'no client component found');

    // One line per import that enters the content, not one per component that leads to it
    const leaks = [...reachableFrom(clientFiles)]
      .filter(([file, chain]) => chain.length === 1 || !isContent(file))
      .flatMap(([file, chain]) => importsOf(file).filter(isContent)
        .map((imported) => [...chain, relative(imported)].join(' → ')));

    assert.deepEqual(leaks, []);
  });

  // The same walk from the page, which does read the profile: without this, a walk that
  // stopped resolving the imports would find no leak and pass
  it('would be caught: the walk does reach the profile from the page', () => {
    const reached = reachableFrom([path.join(SRC, 'app/[locale]/page.tsx')]);

    assert.ok(reached.has(path.join(SRC, 'content/profile.json')));
  });
});
