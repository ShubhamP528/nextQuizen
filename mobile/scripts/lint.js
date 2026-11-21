// The web app's flat ESLint config in the parent folder would otherwise be picked up first;
// force this project's own .eslintrc (the React Native preset).
const { spawnSync } = require('child_process');
const r = spawnSync(process.execPath, [require('path').join(__dirname, '..', 'node_modules', 'eslint', 'bin', 'eslint.js'), ...(process.argv.slice(2).length ? process.argv.slice(2) : ['.'])], {
  stdio: 'inherit',
  env: { ...process.env, ESLINT_USE_FLAT_CONFIG: 'false' },
});
process.exit(r.status ?? 1);
