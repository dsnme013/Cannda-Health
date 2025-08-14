import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import postgres from 'postgres';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../../.env') });

const sql = postgres(process.env.DATABASE_URL);

async function runMigrations() {
  console.log('Running database migrations...');
  
  // Create migrations table if it doesn't exist
  await sql`
    CREATE TABLE IF NOT EXISTS migrations (
      id SERIAL PRIMARY KEY,
      filename VARCHAR(255) UNIQUE NOT NULL,
      executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  // Get list of migration files
  const migrationsDir = path.join(__dirname, '../migrations');
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    // Check if migration has been run
    const existing = await sql`
      SELECT * FROM migrations WHERE filename = ${file}
    `.then(rows => rows[0]);

    if (existing) {
      console.log(`Skipping ${file} (already executed)`);
      continue;
    }

    // Run migration
    console.log(`Running ${file}...`);
    const content = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    
    try {
      await sql.unsafe(content);
      
      // Record migration
      await sql`
        INSERT INTO migrations (filename) VALUES (${file})
      `;
      
      console.log(`✓ ${file} executed successfully`);
    } catch (error) {
      console.error(`✗ ${file} failed:`, error.message);
      throw error;
    }
  }

  console.log('All migrations completed successfully!');
  await sql.end();
}

runMigrations().catch(error => {
  console.error('Migration failed:', error);
  process.exit(1);
});