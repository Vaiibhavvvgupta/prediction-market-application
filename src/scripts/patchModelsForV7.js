#!/usr/bin/env node
/**
 * Robust Sequelize TS model patcher
 * - Adds createdAt/updatedAt to interface, OptionalAttributes, init map
 * - Ensures timestamps: true
 * - Optional: fix booleans (isVerified, twoFactorEnabled) to boolean + default false
 * - Optional: fix preferences to JSON (nullable, default null)
 * - Verbose logs; creates .bak only if changes will be written
 *
 * Usage:
 *   node scripts/patch-sequelize-models.js ./models --fix-bool --fix-json --updated-at-literal --verbose
 */

const fs = require('fs');
const path = require('path');

const argv = process.argv.slice(2);
if (!argv[0]) {
  console.log('Usage: node scripts/patch-sequelize-models.js <modelsDir> [--fix-bool] [--fix-json] [--updated-at-literal] [--verbose] [--no-backup]');
  process.exit(1);
}
const modelsDir = path.resolve(argv[0]);
const FIX_BOOL = argv.includes('--fix-bool');
const FIX_JSON = argv.includes('--fix-json');
const USE_UPDATED_AT_LITERAL = argv.includes('--updated-at-literal');
const VERBOSE = argv.includes('--verbose');
const NO_BACKUP = argv.includes('--no-backup');

const BOOL_FIELDS = ['isVerified', 'twoFactorEnabled'];
const JSON_FIELDS = ['preferences'];

function log(...args) { if (VERBOSE) console.log(...args); }

function listFilesRecursively(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFilesRecursively(full));
    else if (entry.isFile() && /\.ts$/.test(entry.name) && entry.name !== 'index.ts') out.push(full);
  }
  return out;
}

function ensureImportForSequelize(src) {
  if (!/import\s*\*\s*as\s*Sequelize\s*from\s*'sequelize'/.test(src)) {
    if (/from\s*'sequelize'/.test(src)) {
      src = src.replace(/(from\s*'sequelize';)/, `$1\nimport * as Sequelize from 'sequelize';`);
    } else {
      src = `import * as Sequelize from 'sequelize';\n${src}`;
    }
  }
  return src;
}

function patchInterface(src, file) {
  return src.replace(/export interface\s+([A-Za-z0-9_]+)Attributes\s*\{([\s\S]*?)\}/, (m, name, body) => {
    let changed = false;
    let updated = body;

    if (!/[\s;]createdAt:\s*Date;/.test(updated)) {
      updated = updated.replace(/\}\s*$/, `  createdAt: Date;\n  updatedAt: Date;\n}`);
      changed = true;
      log(` - [${path.basename(file)}] added createdAt/updatedAt to interface`);
    } else if (!/[\s;]updatedAt:\s*Date;/.test(updated)) {
      updated = updated.replace(/\}\s*$/, `  updatedAt: Date;\n}`);
      changed = true;
      log(` - [${path.basename(file)}] added updatedAt to interface`);
    }

    if (FIX_BOOL) {
      for (const f of BOOL_FIELDS) {
        const re = new RegExp(`(\\b${f}\\s*:\\s*)number\\s*;`);
        if (re.test(updated)) {
          updated = updated.replace(re, `$1boolean;`);
          changed = true;
          log(` - [${path.basename(file)}] ${f}: number -> boolean (interface)`);
        }
      }
    }

    if (FIX_JSON) {
      for (const f of JSON_FIELDS) {
        const reAny = new RegExp(`(\\b${f}\\??\\s*:\\s*)([^;]+);`);
        if (reAny.test(updated)) {
          updated = updated.replace(reAny, `${f}?: Record<string, any> | null;`);
          changed = true;
          log(` - [${path.basename(file)}] ${f} -> Record<string, any> | null (interface)`);
        } else {
          updated = updated.replace(/\}\s*$/, `  ${f}?: Record<string, any> | null;\n}`);
          changed = true;
          log(` - [${path.basename(file)}] ${f} added to interface`);
        }
      }
    }

    return changed ? `export interface ${name}Attributes {${updated}` : m;
  });
}

function patchOptionalAttributes(src, file) {
  return src.replace(/export type\s+([A-Za-z0-9_]+OptionalAttributes)\s*=\s*([^;]+);/, (m, name, list) => {
    let changed = false;
    if (!/"createdAt"/.test(list)) { list += ` | "createdAt"`; changed = true; }
    if (!/"updatedAt"/.test(list)) { list += ` | "updatedAt"`; changed = true; }
    if (changed) log(` - [${path.basename(file)}] OptionalAttributes +createdAt +updatedAt`);
    return changed ? `export type ${name} = ${list};` : m;
  });
}

function patchInit(src, file) {
  // try to match .init({ FIELDS }, { OPTIONS })
  const re = /\.init\s*\(\s*\{([\s\S]*?)\}\s*,\s*\{([\s\S]*?)\}\s*\)/m;
  if (!re.test(src)) {
    // brute-force: add createdAt/updatedAt fields and timestamps if we can find table options block
    log(` - [${path.basename(file)}] .init not matched — applying brute-force additions`);
    // Add createdAt/updatedAt field blocks after last field-like line
    src = src.replace(/(tableName\s*:\s*['"][^'"]+['"][\s\S]*?timestamps\s*:\s*)(false)/, (mm, pre) => {
      log(`   -> timestamps: false -> true`);
      return `${pre}true`;
    });
    // Append fields just before the first options brace attempt (best-effort)
    src = src.replace(/(\.init\s*\(\s*\{[\s\S]*?)(\}\s*,\s*\{)/m, (mm, head, tail) => {
      const updatedAt = USE_UPDATED_AT_LITERAL
        ? `updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },`
        : `updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },`;
      return `${head}
        createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
        ${updatedAt}
      ${tail}`;
    });
    return src;
  }

  return src.replace(re, (m, fieldsBlock, optionsBlock) => {
    let f = fieldsBlock;
    let o = optionsBlock;
    let changed = false;

    if (!/\bcreatedAt\s*:\s*\{[\s\S]*?DataTypes\.DATE/.test(f)) {
      f = f.trimEnd() + `,
        createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') }`;
      changed = true;
      log(` - [${path.basename(file)}] +createdAt field in init`);
    }
    if (!/\bupdatedAt\s*:\s*\{[\s\S]*?DataTypes\.DATE/.test(f)) {
      const updatedAt = USE_UPDATED_AT_LITERAL
        ? `updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') }`
        : `updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') }`;
      f = f.trimEnd() + `,\n        ${updatedAt}`;
      changed = true;
      log(` - [${path.basename(file)}] +updatedAt field in init`);
    }

    // booleans
    if (FIX_BOOL) {
      for (const field of BOOL_FIELDS) {
        const before = f;
        f = f.replace(new RegExp(`(${field}\\s*:\\s*\\{[\\s\\S]*?type:\\s*)DataTypes\\.[A-Z_0-9]+`, 'm'), `$1DataTypes.BOOLEAN`);
        f = f.replace(
          new RegExp(`(${field}[\\s\\S]*?defaultValue:\\s*)(0|1)`, 'm'),
          (mm, pre, val) => `${pre}${val === '1' ? 'true' : 'false'}`
        );
        if (f !== before) log(` - [${path.basename(file)}] ${field} -> BOOLEAN + boolean default`);
      }
    }

    // JSONs
    if (FIX_JSON) {
      for (const field of JSON_FIELDS) {
        const blockRe = new RegExp(`(${field}\\s*:\\s*\\{[\\s\\S]*?\\})`, 'm');
        if (blockRe.test(f)) {
          f = f.replace(blockRe, (whole) => {
            let w = whole.replace(/type:\s*DataTypes\.[A-Z_0-9]+/m, 'type: DataTypes.JSON');
            if (!/allowNull\s*:/.test(w)) w = w.replace(/\}\s*$/, `, allowNull: true }`);
            else w = w.replace(/allowNull\s*:\s*(false|0)/, 'allowNull: true');
            if (!/defaultValue\s*:/.test(w)) w = w.replace(/\}\s*$/, `, defaultValue: null }`);
            else w = w.replace(/defaultValue\s*:\s*[^,}]+/, 'defaultValue: null');
            return w;
          });
          log(` - [${path.basename(file)}] ${field} -> JSON, allowNull true, default null`);
        } else {
          f = f.trimEnd() + `,\n        ${field}: { type: DataTypes.JSON, allowNull: true, defaultValue: null }`;
          log(` - [${path.basename(file)}] ${field} added as JSON`);
        }
      }
    }

    // timestamps: true
    if (!/timestamps\s*:\s*true/.test(o)) {
      if (/timestamps\s*:\s*false/.test(o)) {
        o = o.replace(/timestamps\s*:\s*false/, 'timestamps: true');
        log(` - [${path.basename(file)}] timestamps: false -> true`);
      } else {
        o = o.replace(/\{/, '{\n        timestamps: true,');
        log(` - [${path.basename(file)}] +timestamps: true (options)`);
      }
      changed = true;
    }

    return `.init({\n      ${f}\n      }, {\n      ${o}\n      })`;
  });
}

function maybeBackup(file) {
  if (NO_BACKUP) return;
  const bak = file + '.bak';
  if (!fs.existsSync(bak)) fs.copyFileSync(file, bak);
}

function run() {
  if (!fs.existsSync(modelsDir) || !fs.statSync(modelsDir).isDirectory()) {
    console.error(`Models dir not found: ${modelsDir}`);
    process.exit(1);
  }

  const files = listFilesRecursively(modelsDir);
  let patched = 0;

  for (const file of files) {
    let src = fs.readFileSync(file, 'utf8');
    const original = src;

    src = ensureImportForSequelize(src);
    const beforeInterface = src;
    src = patchInterface(src, file);
    const beforeOptional = src;
    src = patchOptionalAttributes(src, file);
    const beforeInit = src;
    src = patchInit(src, file);

    if (src !== original) {
      maybeBackup(file);
      fs.writeFileSync(file, src, 'utf8');
      patched++;
      if (VERBOSE) {
        console.log(`Patched: ${file}`);
        if (beforeInterface === src) log('   (interface unchanged)');
        if (beforeOptional === src) log('   (optional attrs unchanged)');
        if (beforeInit === src) log('   (init unchanged)');
      }
    } else if (VERBOSE) {
      console.log(`No changes needed: ${file}`);
    }
  }

  console.log(`\n✅ Finished. Patched ${patched} file(s). ${NO_BACKUP ? '(no backups)' : 'Backups created with .bak extension.'}`);
}

run();
