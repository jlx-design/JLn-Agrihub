// Build script: bundles the app with esbuild and the styles with Tailwind CSS.
import { build, context } from 'esbuild';
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const watch = process.argv.includes('--watch');
const version = Date.now().toString(36);

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/assets', { recursive: true });
cpSync('public', 'dist', { recursive: true });

const options = {
  entryPoints: ['src/main.jsx'],
  bundle: true,
  minify: !watch,
  sourcemap: watch,
  format: 'esm',
  target: ['es2020', 'safari15'],
  outfile: 'dist/assets/app.js',
  jsx: 'automatic',
  loader: { '.js': 'jsx' },
  define: { 'process.env.NODE_ENV': watch ? '"development"' : '"production"' },
  logLevel: 'info',
};

const html = readFileSync('index.html', 'utf8').replaceAll('__VERSION__', version);
writeFileSync('dist/index.html', html);
// GitHub Pages serves 404.html for unknown paths; send it to the app too.
writeFileSync('dist/404.html', html);
writeFileSync('dist/sw.js', readFileSync('public/sw.js', 'utf8').replaceAll('__VERSION__', version));
writeFileSync('dist/.nojekyll', '');

const css = () => execSync('npx @tailwindcss/cli -i src/styles.css -o dist/assets/app.css' + (watch ? '' : ' --minify'), { stdio: 'inherit' });

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
  css();
  console.log('Watching for changes (CSS builds once; re-run to refresh styles).');
} else {
  await build(options);
  css();
  console.log('Build finished, version', version);
}
