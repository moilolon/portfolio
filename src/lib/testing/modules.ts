import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// Only for the tests: lets Node load the modules of the site that it cannot load by itself.
// Import it first, and load the module under test afterwards with `await import()`.

const SRC = new URL('../../', import.meta.url);

// What an import may leave out, in the order it is looked for
const ENDINGS = ['.ts', '.tsx', '/index.ts'];

// Components of Next.js in CommonJS, whose default export Node leaves inside another object
const NEXT_COMPONENTS = ['next/image', 'next/link'];

const inline = (source: string) => ({
  url: `data:text/javascript,${encodeURIComponent(source)}`,
  format: 'module',
  shortCircuit: true,
});

registerHooks({
  // What Next.js resolves by itself and Node does not: the `@/` alias, imports without extension
  // and `server-only`, which has nothing to do outside a build
  resolve(specifier, context, nextResolve) {
    if (specifier === 'server-only') {
      return inline('');
    }
    if (specifier === 'next/server' || specifier === 'next/og') {
      return nextResolve(`${specifier}.js`, context);
    }
    if (NEXT_COMPONENTS.includes(specifier)) {
      const { url } = nextResolve(`${specifier}.js`, context);
      return inline(`import component from ${JSON.stringify(url)}; export default component.default;`);
    }
    const isOurs = specifier.startsWith('@/')
      || (specifier.startsWith('.') && context.parentURL?.startsWith(SRC.href));
    if (isOurs) {
      const url = specifier.startsWith('@/')
        ? new URL(specifier.slice(2), SRC)
        : new URL(specifier, context.parentURL);
      const ending = ENDINGS.find((end) => existsSync(fileURLToPath(`${url.href}${end}`))) ?? '';
      return nextResolve(`${url.href}${ending}`, context);
    }
    return nextResolve(specifier, context);
  },

  // JSX, which Node does not read, and the JSON files, which it only imports with an attribute
  load(url, context, nextLoad) {
    if (url.startsWith(SRC.href) && url.endsWith('.tsx')) {
      const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
        },
      });
      return { format: 'module', source: outputText, shortCircuit: true };
    }
    if (url.startsWith(SRC.href) && url.endsWith('.json')) {
      const source = `export default ${readFileSync(fileURLToPath(url), 'utf8')}`;
      return { format: 'module', source, shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});
