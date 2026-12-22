/**
 * Syncs local PostgreSQL (`drinkswift_db`) products and bundles up to Hosted Neon PostgreSQL
 * so the live Netlify + Render site serves the exact same 10-aisle catalog, real images,
 * multi-category tags, and 9 calibrated cocktail packs.
 */
const { Pool } = require("pg");
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const localDb = require("../db");

async function run() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing in .env");
  }

  const neonPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 25000,
  });

  const client = await neonPool.connect();
  try {
    console.log("📡 Connected to Hosted Neon DB. Preparing schema...");

    await client.query("BEGIN");

    // 1. Ensure products columns & auto-increment sequence exist on Neon
    await client.query("ALTER TABLE public.products ALTER COLUMN image TYPE TEXT;").catch(() => {});
    await client.query("ALTER TABLE public.products ADD COLUMN IF NOT EXISTS subcategory VARCHAR(100);");
    await client.query("ALTER TABLE public.products ADD COLUMN IF NOT EXISTS allow_single BOOLEAN DEFAULT true;");
    await client.query("ALTER TABLE public.products ADD COLUMN IF NOT EXISTS emoji VARCHAR(50);");
    await client.query("ALTER TABLE public.products ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]'::jsonb;");

    // Remove duplicate Veleta (id 68) on Neon if id 33 exists
    await client.query("DELETE FROM public.products WHERE id = 68 AND EXISTS (SELECT 1 FROM public.products WHERE id = 33);");

    // Upsert all local products to Neon
    const localProducts = await localDb.query("SELECT * FROM public.products ORDER BY id");
    for (const p of localProducts.rows) {
      const soldOutVal = Boolean(p.soldout ?? p.soldOut ?? false);
      const allowSingleVal = p.allow_single !== undefined && p.allow_single !== null ? Boolean(p.allow_single) : true;
      const tagsJson = JSON.stringify(Array.isArray(p.tags) ? p.tags : []);

      await client.query(
        `INSERT INTO public.products
         (id, name, category, subcategory, size, packsize, unitprice, packprice, soldout, image, allow_single, emoji, tags)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           category = EXCLUDED.category,
           subcategory = EXCLUDED.subcategory,
           size = EXCLUDED.size,
           packsize = EXCLUDED.packsize,
           unitprice = EXCLUDED.unitprice,
           packprice = EXCLUDED.packprice,
           soldout = EXCLUDED.soldout,
           image = EXCLUDED.image,
           allow_single = EXCLUDED.allow_single,
           emoji = EXCLUDED.emoji,
           tags = EXCLUDED.tags`,
        [
          p.id,
          p.name,
          p.category,
          p.subcategory || null,
          p.size || null,
          p.packsize || 1,
          p.unitprice,
          p.packprice || null,
          soldOutVal,
          p.image || null,
          allowSingleVal,
          p.emoji || null,
          tagsJson,
        ]
      );
    }

    // Sync Neon products_id_seq past MAX(id)
    await client.query("CREATE SEQUENCE IF NOT EXISTS public.products_id_seq;");
    await client.query("ALTER TABLE public.products ALTER COLUMN id SET DEFAULT nextval('public.products_id_seq');");
    await client.query("SELECT setval('public.products_id_seq', COALESCE((SELECT MAX(id) FROM public.products), 0) + 1, false);");

    // 1b. Ensure orders table has customer Phone + PIN lookup columns on Neon
    await client.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS phone_normalized VARCHAR(25);").catch(() => {});
    await client.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_pin_hash VARCHAR(255);").catch(() => {});
    await client.query("CREATE INDEX IF NOT EXISTS idx_orders_phone_normalized ON public.orders (phone_normalized);").catch(() => {});

    // 2. Ensure bundles table & columns exist on Neon
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.bundles (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(50) DEFAULT 'cocktail',
        is_alcoholic BOOLEAN DEFAULT false,
        category VARCHAR(100) DEFAULT 'Cocktail Packs',
        badge VARCHAR(100),
        emoji VARCHAR(20) DEFAULT '🍹',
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
        cost NUMERIC DEFAULT 0,
        structured_ingredients JSONB DEFAULT '[]'::jsonb,
        prep_steps JSONB DEFAULT '[]'::jsonb,
        garnish_suggestions JSONB DEFAULT '[]'::jsonb,
        base_volume_liters NUMERIC DEFAULT 5,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await client.query("ALTER TABLE public.bundles ADD COLUMN IF NOT EXISTS cost NUMERIC DEFAULT 0;");
    await client.query("ALTER TABLE public.bundles ADD COLUMN IF NOT EXISTS structured_ingredients JSONB DEFAULT '[]'::jsonb;");
    await client.query("ALTER TABLE public.bundles ADD COLUMN IF NOT EXISTS prep_steps JSONB DEFAULT '[]'::jsonb;");
    await client.query("ALTER TABLE public.bundles ADD COLUMN IF NOT EXISTS garnish_suggestions JSONB DEFAULT '[]'::jsonb;");
    await client.query("ALTER TABLE public.bundles ADD COLUMN IF NOT EXISTS base_volume_liters NUMERIC DEFAULT 5;");

    // Replace bundles on Neon cleanly with our exact 12 local bundles (9 calibrated cocktails + 3 office packs)
    const localBundles = await localDb.query("SELECT * FROM public.bundles ORDER BY created_at ASC");
    const validIds = localBundles.rows.map((b) => b.id);
    if (validIds.length > 0) {
      await client.query("DELETE FROM public.bundles WHERE NOT (id = ANY($1::text[]))", [validIds]);
    }

    for (const b of localBundles.rows) {
      await client.query(
        `INSERT INTO public.bundles
         (id, name, type, is_alcoholic, category, badge, emoji, price, packprice, unitprice, packsize, size, servings, servings_count, cost_per_serving, savings_highlight, description, items, recipe, image, sold_out, cost, structured_ingredients, prep_steps, garnish_suggestions, base_volume_liters)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18::jsonb,$19,$20,$21,$22,$23::jsonb,$24::jsonb,$25::jsonb,$26)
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
           base_volume_liters = EXCLUDED.base_volume_liters`,
        [
          b.id,
          b.name,
          b.type || "cocktail",
          Boolean(b.is_alcoholic),
          b.category || "Cocktail Packs",
          b.badge || null,
          b.emoji || "🍹",
          b.price,
          b.packprice || b.price,
          b.unitprice || b.price,
          b.packsize || 1,
          b.size || null,
          b.servings || null,
          b.servings_count || 25,
          b.cost_per_serving || null,
          b.savings_highlight || null,
          b.description || null,
          JSON.stringify(b.items || []),
          b.recipe || null,
          b.image || null,
          Boolean(b.sold_out),
          b.cost || 0,
          JSON.stringify(b.structured_ingredients || []),
          JSON.stringify(b.prep_steps || []),
          JSON.stringify(b.garnish_suggestions || []),
          b.base_volume_liters || 5,
        ]
      );
    }

    await client.query("COMMIT");
    console.log(`✅ Successfully synced ${localProducts.rows.length} products and ${localBundles.rows.length} bundles to Hosted Neon DB!`);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("❌ Failed syncing to Neon:", err);
    process.exit(1);
  } finally {
    client.release();
    await neonPool.end().catch(() => {});
    process.exit(0);
  }
}

run();
