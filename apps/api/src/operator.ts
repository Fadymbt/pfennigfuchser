// The only way to become an operator. There is no page or API for it, so
// nobody can get this access through the website:
//   pnpm --filter api operator add erika@example.com
//   pnpm --filter api operator remove erika@example.com
import { loadConfig } from './config.ts';
import { createDatabase } from './database.ts';
import { setOperator } from './manage/operators.ts';

const [action, email] = process.argv.slice(2);

if (!email || (action !== 'add' && action !== 'remove')) {
  console.error('Usage: operator <add|remove> <email>');
  process.exit(1);
}

const db = createDatabase(loadConfig().DATABASE_URL);
const isAdded = action === 'add';

if (await setOperator(db, email, isAdded)) {
  console.log(`${email} is ${isAdded ? 'now' : 'no longer'} an operator.`);
} else {
  console.error(`There is no account with the email ${email}.`);
  process.exitCode = 1;
}
await db.$disconnect();
