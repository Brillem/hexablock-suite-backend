import { Console } from 'node:console';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const output = new Console({ stdout: process.stdout, stderr: process.stderr });
const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const sourceDirectory = path.resolve(scriptDirectory, '..', 'src');
const protectedLayers = ['domain', 'application'];
const allowedBuiltinsByLayer = new Map([['application', new Set(['node:crypto'])]]);
const jwtProtectedLayers = ['domain', 'application', 'adapters'];
const forbiddenJwtImports = ['jsonwebtoken'];
const forbiddenPasswordHashingImports = ['bcryptjs', 'bcrypt'];
const adapterForbiddenImports = /^(?:pg|express)(?:\/|$)/;
const importPatterns = [
  /\b(?:import|export)\s+[^;\n]*?\sfrom\s*['"]([^'"]+)['"]/g,
  /\bimport\s*['"]([^'"]+)['"]/g,
  /\b(?:import|require)\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
];

async function findTypeScriptFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nestedFiles = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        return findTypeScriptFiles(entryPath);
      }

      return entry.isFile() && entry.name.endsWith('.ts') ? [entryPath] : [];
    }),
  );

  return nestedFiles.flat();
}

function findImports(source) {
  return importPatterns.flatMap((pattern) => {
    pattern.lastIndex = 0;
    return Array.from(source.matchAll(pattern), (match) => match[1]);
  });
}

function relativeImportTarget(sourceFile, specifier) {
  const withoutJavaScriptExtension = specifier.replace(/\.js$/, '.ts');
  const resolvedPath = path.resolve(path.dirname(sourceFile), withoutJavaScriptExtension);
  return path.relative(sourceDirectory, resolvedPath);
}

const violations = [];

for (const layer of jwtProtectedLayers) {
  const layerDirectory = path.join(sourceDirectory, layer);
  const files = await findTypeScriptFiles(layerDirectory);

  for (const file of files) {
    const source = await readFile(file, 'utf8');
    const imports = findImports(source);
    const relativeFile = path.relative(sourceDirectory, file);

    for (const specifier of imports) {
      if (
        forbiddenJwtImports.some(
          (dependency) => specifier === dependency || specifier.startsWith(`${dependency}/`),
        )
      ) {
        violations.push(`${relativeFile}: import "${specifier}" is not allowed in ${layer}`);
      }
    }
  }
}

for (const layer of protectedLayers) {
  const layerDirectory = path.join(sourceDirectory, layer);
  const files = await findTypeScriptFiles(layerDirectory);

  for (const file of files) {
    const source = await readFile(file, 'utf8');
    const imports = findImports(source);
    const relativeFile = path.relative(sourceDirectory, file);

    for (const specifier of imports) {
      if (!specifier.startsWith('.')) {
        if (allowedBuiltinsByLayer.get(layer)?.has(specifier)) {
          continue;
        }
        violations.push(
          `${relativeFile}: external or non-relative import "${specifier}" is not allowed`,
        );
        continue;
      }

      const target = relativeImportTarget(file, specifier);
      const targetLayer = target.split(path.sep)[0];
      const targetIsInsideSource = !target.startsWith(`..${path.sep}`) && target !== '..';
      const targetLayerIsAllowed =
        layer === 'domain'
          ? targetLayer === 'domain'
          : targetLayer === 'application' || targetLayer === 'domain';

      if (!targetIsInsideSource || !targetLayerIsAllowed) {
        violations.push(
          `${relativeFile}: import "${specifier}" crosses the ${layer} dependency boundary`,
        );
      }
    }
  }
}

for (const layer of ['domain', 'application', 'adapters']) {
  const layerDirectory = path.join(sourceDirectory, layer);
  const files = await findTypeScriptFiles(layerDirectory);

  for (const file of files) {
    const source = await readFile(file, 'utf8');
    const imports = findImports(source);
    const relativeFile = path.relative(sourceDirectory, file);

    for (const specifier of imports) {
      if (
        forbiddenPasswordHashingImports.some(
          (dependency) => specifier === dependency || specifier.startsWith(`${dependency}/`),
        )
      ) {
        violations.push(
          `${relativeFile}: import "${specifier}" is not allowed in ${layer}`,
        );
      }
    }
  }
}

const adapterDirectory = path.join(sourceDirectory, 'adapters');
const adapterFiles = await findTypeScriptFiles(adapterDirectory);

for (const file of adapterFiles) {
  const source = await readFile(file, 'utf8');
  const imports = findImports(source);
  const relativeFile = path.relative(sourceDirectory, file);

  for (const specifier of imports) {
    if (adapterForbiddenImports.test(specifier)) {
      violations.push(
        `${relativeFile}: import "${specifier}" is not allowed in the adapters layer`,
      );
    }
  }
}

if (violations.length > 0) {
  output.error('Clean Architecture guard failed:');
  for (const violation of violations) {
    output.error(`- ${violation}`);
  }
  process.exitCode = 1;
} else {
  output.log(
    'Clean Architecture guard passed: dependencies point inward, adapters do not import pg or express, and password hashing stays outside domain, application, and adapters.',
  );
}
