const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'drinkswift_db',
  password: 'king1111',
  port: 5432
});

async function inspectLocal() {
  const tables = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
  console.log('Tables in local drinkswift_db:');
  for (const t of tables.rows) {
    try {
      const count = await pool.query(`SELECT count(*) FROM public."${t.table_name}"`);
      console.log(`- ${t.table_name}: ${count.rows[0].count} rows`);
    } catch (e) {
      console.log(`- ${t.table_name}: error reading (${e.message})`);
    }
  }
  process.exit(0);
}

inspectLocal().catch(err => {
  console.error(err);
  process.exit(1);
});
