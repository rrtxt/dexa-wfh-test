// Runs the TypeORM CLI against one service's database, loading TypeScript through tsx.
//   npm run migration:generate -- <service> <Name>   diff the entities against the database into a new migration
//   npm run migration:create   -- <service> <Name>   empty migration, for data changes
//   npm run migration:run      -- <service|all> [--fake]
//   npm run migration:revert   -- <service>          undo the latest one
//   npm run migration:show     -- <service|all>
//   npm run migration:check    -- <service|all>      exit 1 if the entities and the database differ
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const SERVICES = ['auth', 'employee', 'attendance'];
const [command, target, ...rest] = process.argv.slice(2);

if (!command || !(SERVICES.includes(target) || (target === 'all' && ['run', 'show', 'check'].includes(command)))) {
  console.error(`Usage: npm run migration:${command ?? '<command>'} -- <${SERVICES.join('|')}${['run', 'show', 'check'].includes(command) ? '|all' : ''}> ...`);
  process.exit(1);
}

const dir = (service) => `apps/${service}-service/src/database`;

function typeorm(service, args) {
  // The root tsconfig only lists references, so point tsx at the app's for experimentalDecorators and paths.
  const env = { ...process.env, TSX_TSCONFIG_PATH: `apps/${service}-service/tsconfig.app.json` };
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'node_modules/typeorm/cli.js', ...args], { stdio: 'inherit', env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

/** Adds the migration files that appeared since `before` to migrations/index.ts. */
function register(service, before) {
  const migrationsDir = `${dir(service)}/migrations`;
  const added = readdirSync(migrationsDir).filter((f) => f !== 'index.ts' && !before.includes(f));
  const indexFile = `${migrationsDir}/index.ts`;
  let index = readFileSync(indexFile, 'utf8');
  for (const file of added) {
    const [, timestamp, name] = file.match(/^(\d+)-(.+)\.ts$/);
    const className = `${name}${timestamp}`;
    index = index
      .replace('\n// Every migration', `import { ${className} } from './${file.replace(/\.ts$/, '.js')}';\n\n// Every migration`)
      .replace(/\n\];\s*$/, `\n  ${className},\n];\n`)
      .replace(/(from '[^']+';)\n\n(import \{)/g, '$1\n$2');
    console.log(`Registered ${className} in ${indexFile}`);
  }
  writeFileSync(indexFile, index);
}

for (const service of target === 'all' ? SERVICES : [target]) {
  const dataSource = ['-d', `${dir(service)}/data-source.ts`];
  console.log(`\n== ${service}-service ==`);
  switch (command) {
    case 'generate':
    case 'create': {
      const [name, ...flags] = rest;
      if (!name) { console.error('Give the migration a name, e.g. AddPhoneToEmployees'); process.exit(1); }
      const before = readdirSync(`${dir(service)}/migrations`);
      const path = `${dir(service)}/migrations/${name}`;
      typeorm(service, command === 'generate'
        ? ['migration:generate', path, ...dataSource, '--pretty', ...flags]
        : ['migration:create', path, ...flags]);
      register(service, before);
      break;
    }
    case 'check':
      typeorm(service, ['migration:generate', `${dir(service)}/migrations/Check`, ...dataSource, '--check']);
      break;
    default:
      typeorm(service, [`migration:${command}`, ...dataSource, ...rest]);
  }
}
