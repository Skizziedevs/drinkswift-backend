const { Pool } = require('pg');
require('dotenv').config();

// Determine whether to use remote Neon DB or local PostgreSQL
const useRemote = process.env.NODE_ENV === 'production' && process.env.DATABASE_URL;

const pool = new Pool(
  useRemote
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false }
      }
    : {
        user: process.env.DB_USER || 'postgres',
        host: process.env.DB_HOST || 'localhost',
        database: process.env.DB_NAME || 'drinkswift_db',
        password: process.env.DB_PASSWORD || 'king1111',
        port: Number(process.env.DB_PORT) || 5432,
        ssl: false
      }
);

console.log(
  useRemote
    ? '📡 Database connected to: Remote Neon PostgreSQL'
    : '💻 Database connected to: Local PostgreSQL (drinkswift_db on localhost:5432)'
);

module.exports = pool;
