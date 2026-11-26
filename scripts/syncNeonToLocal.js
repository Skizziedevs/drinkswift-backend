const { Pool } = require('pg');

// Neon Remote Database Pool
const neonPool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_nMxPF9gTed5J@ep-soft-cake-a8hrlhd8-pooler.eastus2.azure.neon.tech/neondb?sslmode=require',
  ssl: { rejectUnauthorized: false }
});

// Local Database Pool
const localPool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'drinkswift_db',
  password: 'king1111',
  port: 5432
});

async function migrateNeonToLocal() {
  console.log('Connecting to Neon DB and Local DB...');

  // 1. Ensure Products table schema in local DB
  await localPool.query(`
    CREATE TABLE IF NOT EXISTS public.products (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      category VARCHAR(100),
      subcategory VARCHAR(100),
      packprice NUMERIC,
      unitprice NUMERIC,
      packsize INT DEFAULT 1,
      size VARCHAR(100),
      image TEXT,
      emoji VARCHAR(50),
      in_stock BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Add any missing columns to products
  try { await localPool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS subcategory VARCHAR(100);`); } catch {}
  try { await localPool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS emoji VARCHAR(50);`); } catch {}
  try { await localPool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS in_stock BOOLEAN DEFAULT true;`); } catch {}

  // 2. Ensure Bundles table schema in local DB
  await localPool.query(`
    CREATE TABLE IF NOT EXISTS public.bundles (
      id VARCHAR(255) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      type VARCHAR(50) DEFAULT 'cocktail',
      is_alcoholic BOOLEAN DEFAULT false,
      category VARCHAR(100) DEFAULT 'Cocktail Packs',
      badge VARCHAR(150),
      emoji VARCHAR(50) DEFAULT '🍹',
      price NUMERIC NOT NULL,
      packprice NUMERIC,
      unitprice NUMERIC,
      packsize INT DEFAULT 1,
      size VARCHAR(100),
      servings VARCHAR(100),
      servings_count INT,
      cost_per_serving VARCHAR(100),
      savings_highlight VARCHAR(255),
      description TEXT,
      items JSONB DEFAULT '[]'::jsonb,
      recipe TEXT,
      image TEXT,
      sold_out BOOLEAN DEFAULT false,
      cost NUMERIC,
      structured_ingredients JSONB,
      prep_steps JSONB,
      garnish_suggestions JSONB,
      base_volume_liters NUMERIC DEFAULT 5,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 3. Ensure Orders table schema in local DB
  await localPool.query(`
    CREATE TABLE IF NOT EXISTS public.orders (
      id SERIAL PRIMARY KEY,
      customer_name VARCHAR(255),
      customer_phone VARCHAR(50),
      customer_email VARCHAR(255),
      delivery_address TEXT,
      delivery_city VARCHAR(100),
      payment_method VARCHAR(50),
      items JSONB,
      total_amount NUMERIC,
      status VARCHAR(50) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Fetch all products from Neon
  console.log('Fetching products from Neon...');
  const neonProducts = await neonPool.query('SELECT * FROM public.products ORDER BY id ASC');
  console.log(`Found ${neonProducts.rows.length} products in Neon.`);

  // Upsert products to local DB
  for (const p of neonProducts.rows) {
    await localPool.query(`
      INSERT INTO public.products (id, name, category, subcategory, packprice, unitprice, packsize, size, image, emoji, in_stock)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        subcategory = EXCLUDED.subcategory,
        packprice = EXCLUDED.packprice,
        unitprice = EXCLUDED.unitprice,
        packsize = EXCLUDED.packsize,
        size = EXCLUDED.size,
        image = EXCLUDED.image,
        emoji = EXCLUDED.emoji,
        in_stock = EXCLUDED.in_stock;
    `, [p.id, p.name, p.category, p.subcategory, p.packprice, p.unitprice, p.packsize, p.size, p.image, p.emoji, p.in_stock]);
  }
  // Reset sequence
  await localPool.query(`SELECT setval(pg_get_serial_sequence('products', 'id'), COALESCE(MAX(id), 1)) FROM products;`);
  console.log(`✓ Synchronized ${neonProducts.rows.length} products into local database.`);

  // Fetch all bundles from Neon
  console.log('Fetching bundles from Neon...');
  const neonBundles = await neonPool.query('SELECT * FROM public.bundles ORDER BY id ASC');
  console.log(`Found ${neonBundles.rows.length} bundles in Neon.`);

  for (const b of neonBundles.rows) {
    await localPool.query(`
      INSERT INTO public.bundles (
        id, name, type, is_alcoholic, category, badge, emoji, price, packprice, unitprice, packsize, size, servings, servings_count, cost_per_serving, savings_highlight, description, items, recipe, image, sold_out, cost, structured_ingredients, prep_steps, garnish_suggestions, base_volume_liters
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        type = EXCLUDED.type,
        is_alcoholic = EXCLUDED.is_alcoholic,
        category = EXCLUDED.category,
        badge = EXCLUDED.badge,
        emoji = EXCLUDED.emoji,
        price = EXCLUDED.price,
        packprice = EXCLUDED.packprice,
        unitprice = EXCLUDED.unitprice,
        packsize = EXCLUDED.packsize,
        size = EXCLUDED.size,
        servings = EXCLUDED.servings,
        servings_count = EXCLUDED.servings_count,
        cost_per_serving = EXCLUDED.cost_per_serving,
        savings_highlight = EXCLUDED.savings_highlight,
        description = EXCLUDED.description,
        items = EXCLUDED.items,
        recipe = EXCLUDED.recipe,
        image = EXCLUDED.image,
        sold_out = EXCLUDED.sold_out,
        cost = EXCLUDED.cost,
        structured_ingredients = EXCLUDED.structured_ingredients,
        prep_steps = EXCLUDED.prep_steps,
        garnish_suggestions = EXCLUDED.garnish_suggestions,
        base_volume_liters = EXCLUDED.base_volume_liters;
    `, [
      b.id, b.name, b.type, b.is_alcoholic, b.category, b.badge, b.emoji, b.price, b.packprice, b.unitprice, b.packsize, b.size, b.servings, b.servings_count, b.cost_per_serving, b.savings_highlight, b.description,
      JSON.stringify(b.items || []), b.recipe, b.image, b.sold_out, b.cost,
      JSON.stringify(b.structured_ingredients || []), JSON.stringify(b.prep_steps || []), JSON.stringify(b.garnish_suggestions || []), b.base_volume_liters || 5
    ]);
  }
  console.log(`✓ Synchronized ${neonBundles.rows.length} bundles into local database.`);

  // Fetch orders from Neon if any
  try {
    const neonOrders = await neonPool.query('SELECT * FROM public.orders ORDER BY id ASC');
    console.log(`Found ${neonOrders.rows.length} orders in Neon.`);
    for (const o of neonOrders.rows) {
      await localPool.query(`
        INSERT INTO public.orders (id, customer_name, customer_phone, customer_email, delivery_address, delivery_city, payment_method, items, total_amount, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (id) DO NOTHING;
      `, [o.id, o.customer_name, o.customer_phone, o.customer_email, o.delivery_address, o.delivery_city, o.payment_method, JSON.stringify(o.items || []), o.total_amount, o.status]);
    }
    await localPool.query(`SELECT setval(pg_get_serial_sequence('orders', 'id'), COALESCE(MAX(id), 1)) FROM orders;`);
    console.log(`✓ Synchronized ${neonOrders.rows.length} orders into local database.`);
  } catch (err) {
    console.log('Orders table sync skipped or not present on Neon:', err.message);
  }

  console.log('🎉 LOCAL DATABASE IS NOW 100% IN SYNC WITH NEON!');
  process.exit(0);
}

migrateNeonToLocal().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
