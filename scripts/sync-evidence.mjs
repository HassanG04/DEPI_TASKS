// Copies curated learning evidence and the ETL source into public/evidence so the
// static site can serve them. Runs automatically before `npm run build`.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'evidence');

const files = [
  ['learning/python/python_foundations.ipynb', 'python/python_foundations.ipynb'],
  ['learning/advanced-python/weather_etl.ipynb', 'advanced-python/weather_etl.ipynb'],
  ['learning/sql/banking_queries.sql', 'sql/banking_queries.sql'],
  ['learning/flask/flask_intro.ipynb', 'flask/flask_intro.ipynb'],
  ['assignment panda/assignment.ipynb', 'pandas/supermarket_assignment.ipynb'],
  ['src/supermarket_etl/pipeline.py', 'supermarket_etl/pipeline.py'],
  ['src/supermarket_etl/cli.py', 'supermarket_etl/cli.py'],
  ['tests/test_pipeline.py', 'supermarket_etl/test_pipeline.py'],
];

rmSync(out, { recursive: true, force: true });
let copied = 0;
for (const [source, target] of files) {
  const from = join(root, source);
  if (!existsSync(from)) {
    console.warn(`[evidence] missing ${source}`);
    continue;
  }
  const to = join(out, target);
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to);
  copied += 1;
}
console.log(`[evidence] copied ${copied}/${files.length} files to public/evidence`);
