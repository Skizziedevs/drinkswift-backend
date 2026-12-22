/**
 * Pulls all real uploaded product images from the Hosted Neon PostgreSQL DB
 * into the local PostgreSQL database (`drinkswift_db`), preserving our cleaned
 * 10-aisle categories, subcategories, tags, and any locally uploaded images (e.g. Agor Red Wine).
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
    connectionTimeoutMillis: 20000,
  });

  try {
    console.log("📡 Fetching products & uploaded images from Hosted Neon DB...");
    const neonRes = await neonPool.query(
      "SELECT id, name, image, unitprice, packprice, size, packsize FROM public.products ORDER BY id"
    );
    console.log(`Fetched ${neonRes.rows.length} products from Neon.`);

    const localRes = await localDb.query(
      "SELECT id, name, image FROM public.products ORDER BY id"
    );

    const neonById = new Map(neonRes.rows.map((p) => [Number(p.id), p]));
    const neonByName = new Map(
      neonRes.rows.map((p) => [(p.name || "").trim().toLowerCase(), p])
    );

    let updatedCount = 0;
    let keptLocalRealCount = 0;
    let unmatched = [];

    for (const loc of localRes.rows) {
      const currentImg = String(loc.image || "");
      const isPlaceholder =
        !currentImg ||
        currentImg.includes("unsplash.com") ||
        currentImg.includes("example.com");

      // Match by exact normalized name first, else by Neon ID
      const locClean = (loc.name || "").trim().toLowerCase();
      let neonMatch = neonByName.get(locClean) || neonById.get(Number(loc.id));

      if (neonMatch && neonMatch.image && !String(neonMatch.image).includes("unsplash.com")) {
        // Update local row with real Neon image (unless local already has a newer custom data:image upload not on Neon)
        if (!isPlaceholder && currentImg.startsWith("data:image/") && !neonById.has(Number(loc.id))) {
          keptLocalRealCount++;
          continue;
        }
        await localDb.query(
          "UPDATE public.products SET image = $1 WHERE id = $2",
          [neonMatch.image, loc.id]
        );
        updatedCount++;
      } else if (!isPlaceholder) {
        keptLocalRealCount++;
      } else {
        unmatched.push({ id: loc.id, name: loc.name });
      }
    }

    console.log(`\n✅ Image Sync Complete!`);
    console.log(`   • Updated from Hosted Neon DB: ${updatedCount} products`);
    console.log(`   • Kept local custom uploaded images: ${keptLocalRealCount} products`);
    if (unmatched.length > 0) {
      console.log(`   • Still without custom image (${unmatched.length}):`, unmatched);
    } else {
      console.log(`   • 0 placeholder images remaining! Every single product now has its real image.`);
    }
  } catch (err) {
    console.error("❌ Neon image sync failed:", err);
    process.exit(1);
  } finally {
    await neonPool.end().catch(() => {});
    process.exit(0);
  }
}

run();
