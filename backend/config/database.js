import postgres from 'postgres';

let sql;

export const connectDatabase = async () => {
  const connectionString = process.env.DATABASE_URL || 
    'postgresql://postgres:localpass123@localhost:5432/healthcare';
  
  sql = postgres(connectionString, {
    max: 20,
    idle_timeout: 30,
    connect_timeout: 10,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });

  try {
    await sql`SELECT 1`;
    console.log('✅ Connected to PostgreSQL');
  } catch (error) {
    console.error('❌ PostgreSQL connection failed:', error);
    throw error;
  }

  return sql;
};

export const getDB = () => {
  if (!sql) {
    throw new Error('Database not initialized. Call connectDatabase first.');
  }
  return sql;
};

export default getDB;