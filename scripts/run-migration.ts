import { Client } from 'pg';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('Please provide a path to a SQL file.');
    process.exit(1);
  }

  const sql = fs.readFileSync(filePath, 'utf8');

  let connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL is not set in .env.local');
    process.exit(1);
  }

  // Rewrite for direct connection
  connectionString = connectionString.replace('6543', '5432').replace('?pgbouncer=true', '');

  console.log('Connecting with direct connection...');
  const client = new Client({ connectionString });
  try {
    await client.connect();
    console.log('Connected. Executing SQL...');
    await client.query(sql);
    console.log('Migration executed successfully.');
  } catch (err: any) {
    console.error('Database Error:', err.message || err);
  } finally {
    await client.end();
  }
}

main();
