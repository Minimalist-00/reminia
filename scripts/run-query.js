import { Client } from 'pg';
import * as dotenv from 'dotenv';
import * as path from 'path';
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
async function main() {
    const query = process.argv[2];
    if (!query) {
        console.error('Please provide a SQL query as an argument.');
        console.error('Example: npx tsx scripts/run-query.ts "SELECT * FROM users LIMIT 5;"');
        process.exit(1);
    }
    let connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
        console.error('DATABASE_URL is not set in .env.local');
        process.exit(1);
    }
    const client = new Client({ connectionString });
    try {
        await client.connect();
        const res = await client.query(query);
        if (res.command === 'SELECT') {
            console.table(res.rows);
        }
        else {
            console.log(`Success: ${res.command}`);
            if (res.rowCount !== null) {
                console.log(`Affected rows: ${res.rowCount}`);
            }
        }
    }
    catch (err) {
        console.error('Database Error:', err.message || err);
    }
    finally {
        await client.end();
    }
}
main();
