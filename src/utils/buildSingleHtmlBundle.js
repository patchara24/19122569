import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function resolveRelativeModule(fromRelPosix, specifier) {
  const dir = path.posix.dirname(fromRelPosix);
  return path.posix.normalize(path.posix.join(dir, specifier));
}

function collectModuleOrder(entryRelPosix) {
  const visited = new Set();
  const visiting = new Set();
  const order = [];

  function dfs(relPosix) {
    if (visited.has(relPosix)) return;
    if (visiting.has(relPosix)) {
      throw new Error(`Circular ES module import detected: ${relPosix}`);
    }
    visiting.add(relPosix);

    const absPath = path.join(ROOT_DIR, relPosix);
    const code = fs.readFileSync(absPath, 'utf8');
    const importRe = /^import\s+\{[^}]+\}\s+from\s+['"]([^'"]+)['"]\s*;?/gm;
    let match;
    while ((match = importRe.exec(code)) !== null) {
      const depRel = resolveRelativeModule(relPosix, match[1]);
      dfs(depRel);
    }

    visiting.delete(relPosix);
    visited.add(relPosix);
    order.push(relPosix);
  }

  dfs(entryRelPosix);
  return order;
}

function transformEsModuleToFactory(relPosix, sourceCode) {
  // Reuse the inlined <style id="nssc-km-pure-css"> directly inside single-file HTML to avoid duplicating CSS
  if (relPosix === 'src/utils/pureHtmlCss.js') {
    return `__esmDefine(${JSON.stringify(relPosix)}, (__exports) => {\n  const el = typeof document !== 'undefined' ? document.getElementById('nssc-km-pure-css') : null;\n  __exports.PURE_HTML_COMPILED_CSS = el ? (el.textContent || '') : '';\n});`;
  }

  // 1. Rewrite top-level named imports -> const { a, b: c } = __esmRequire("src/...");
  const importRe = /^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]\s*;?/gm;
  let transformed = sourceCode.replace(importRe, (_full, specList, rawSpec) => {
    const depId = resolveRelativeModule(relPosix, rawSpec);
    const destructured = specList
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const asMatch = item.match(/^([A-Za-z0-9_$]+)\s+as\s+([A-Za-z0-9_$]+)$/);
        return asMatch ? `${asMatch[1]}: ${asMatch[2]}` : item;
      })
      .join(', ');
    return `const { ${destructured} } = __esmRequire(${JSON.stringify(depId)});`;
  });

  // 2. Strip top-level export keywords and collect exported identifiers
  const exportedNames = [];
  const exportRe = /^export\s+(async\s+function|function|const|let|var|class)\s+([A-Za-z0-9_$]+)/gm;
  transformed = transformed.replace(exportRe, (_full, keyword, ident) => {
    exportedNames.push(ident);
    return `${keyword} ${ident}`;
  });

  const exportFooter =
    exportedNames.length > 0
      ? `\n  Object.assign(__exports, { ${exportedNames.join(', ')} });`
      : '';

  return `__esmDefine(${JSON.stringify(relPosix)}, (__exports, __esmRequire) => {\n${transformed}${exportFooter}\n});`;
}

function collectFilesRecursive(dirAbs, baseRelPosix, out = []) {
  if (!fs.existsSync(dirAbs)) return out;
  for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
    const childAbs = path.join(dirAbs, entry.name);
    const childRel = baseRelPosix ? `${baseRelPosix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      collectFilesRecursive(childAbs, childRel, out);
    } else {
      out.push({
        path: toPosix(childRel),
        content: new Uint8Array(fs.readFileSync(childAbs)),
      });
    }
  }
  return out;
}

export function buildSingleFileHtmlString() {
  const pureCss = fs.readFileSync(path.join(ROOT_DIR, 'src/index.css'), 'utf8');
  const moduleOrder = collectModuleOrder('src/main.js');
  const factories = moduleOrder.map((relPosix) => {
    const code = fs.readFileSync(path.join(ROOT_DIR, relPosix), 'utf8');
    return transformEsModuleToFactory(relPosix, code);
  });

  const bundleJs = [
    '(function () {',
    '  "use strict";',
    '  const __esmModules = Object.create(null);',
    '  const __esmCache = Object.create(null);',
    '  function __esmDefine(id, factory) { __esmModules[id] = factory; }',
    '  function __esmRequire(id) {',
    '    if (__esmCache[id]) return __esmCache[id];',
    '    const exports = Object.create(null);',
    '    __esmCache[id] = exports;',
    '    __esmModules[id](exports, __esmRequire);',
    '    return exports;',
    '  }',
    ...factories,
    '  __esmRequire("src/main.js");',
    '})();',
  ].join('\n');

  // Verify bundled JS parses cleanly with zero syntax errors
  new Function(bundleJs);

  const shellHtml = fs.readFileSync(path.join(ROOT_DIR, 'src/shell.html'), 'utf8');
  const safeInlineCss = pureCss.replace(/<\/style/gi, '<\\/style');
  const safeInlineJs = bundleJs.replace(/<\/script/gi, '<\\/script');

  const html = shellHtml
    .replace('/*__INLINE_PURE_CSS__*/', () => safeInlineCss)
    .replace('/*__INLINE_ES_MODULES__*/', () => safeInlineJs);

  return {
    html,
    pureCss,
    moduleCount: moduleOrder.length,
  };
}

export async function buildSingleFileHtmlZipBytes(singleFileHtml) {
  const { createPureZipUint8Array, DEFAULT_SINGLE_HTML_ZIP_FILENAME } = await import('./googleSitesZip.js');
  const htmlContent = singleFileHtml || buildSingleFileHtmlString().html;
  const assetEntries = collectFilesRecursive(
    path.join(ROOT_DIR, 'public/assets/aistudio'),
    'assets/aistudio'
  );
  const zipFiles = [
    { path: 'index.html', content: htmlContent },
    ...assetEntries,
  ];
  const zipBytes = await createPureZipUint8Array(zipFiles, new Date());
  return {
    zipBytes,
    fileName: DEFAULT_SINGLE_HTML_ZIP_FILENAME,
    fileCount: zipFiles.length,
  };
}

async function runBuild() {
  // 1. Build single-file HTML (Pure CSS + ALL ES Modules in 1 HTML file)
  const { html: singleFileHtml, pureCss, moduleCount } = buildSingleFileHtmlString();

  // 2. Sync Pure CSS -> src/utils/pureHtmlCss.js (for Node/CLI Google Sites export)
  fs.writeFileSync(
    path.join(ROOT_DIR, 'src/utils/pureHtmlCss.js'),
    `// Pure CSS stylesheet bundle for standalone HTML & Google Sites export\nexport const PURE_HTML_COMPILED_CSS = ${JSON.stringify(pureCss)};\n`,
    'utf8'
  );

  // 3. Write bundled single-file index.html
  fs.writeFileSync(path.join(ROOT_DIR, 'index.html'), singleFileHtml, 'utf8');

  // 4. Rebuild standalone Google Sites HTML (public/km-google-sites.html)
  const { INITIAL_KM_STATE } = await import('../data/seedData.js');
  const { generatePureHtmlGoogleSitesPage } = await import('./pureHtmlExport.js');
  const googleSitesHtml = generatePureHtmlGoogleSitesPage(INITIAL_KM_STATE, { assetBaseUrl: '' });
  fs.writeFileSync(path.join(ROOT_DIR, 'public/km-google-sites.html'), googleSitesHtml, 'utf8');

  // 5. Package Single-File HTML + assets/aistudio/* into public/nssc-km-patchara-single-html.zip
  const { zipBytes, fileName, fileCount } = await buildSingleFileHtmlZipBytes(singleFileHtml);
  const zipOutPath = path.join(ROOT_DIR, 'public', fileName);
  fs.writeFileSync(zipOutPath, zipBytes);

  console.log(
    `Built single-file index.html (${singleFileHtml.length} chars, ${moduleCount} ES modules + Pure CSS), public/km-google-sites.html, and public/${fileName} (${fileCount} entries, ${(zipBytes.byteLength / 1024 / 1024).toFixed(2)} MB).`
  );
}

const isDirectCli =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === __filename;

if (isDirectCli) {
  runBuild().catch((err) => {
    console.error('Build failed:', err);
    process.exit(1);
  });
}
