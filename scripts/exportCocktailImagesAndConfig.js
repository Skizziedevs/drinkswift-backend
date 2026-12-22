const fs = require("fs");
const path = require("path");
const db = require("../db");

const IMAGE_FILE_MAP = {
  "bundle-pink-berry-chapman": "pink_berry_chapman.webp",
  "bundle-sunset-cosmo": "sunset_cosmo.webp",
  "bundle-sex-on-the-beach": "sex_on_the_beach.webp",
  "bundle-sangria-fiesta": "sangria_fiesta.webp",
  "bundle-velvet-mudslide": "velvet_mudslide.webp",
  "bundle-rum-malt-cooler": "rum_malt_cooler.webp",
  "bundle-whiskey-smash": "whiskey_smash.webp",
};

const FRONTEND_ROOT = "C:\\Users\\hp-pc\\Desktop\\drinkswift";
const PUBLIC_BUNDLES_DIR = path.join(FRONTEND_ROOT, "public", "bundles");
const BUNDLE_CONFIG_PATH = path.join(FRONTEND_ROOT, "src", "config", "bundleConfig.js");

const mapRow = (row) => ({
  id: row.id,
  name: row.name,
  type: row.type || "cocktail",
  isAlcoholic: Boolean(row.is_alcoholic),
  category: row.category || "Cocktail Packs",
  badge: row.badge,
  emoji: row.emoji || "🍹",
  price: Number(row.price),
  cost: Number(row.cost || 0),
  packprice: Number(row.packprice || row.price),
  unitprice: Number(row.unitprice || row.price),
  packsize: Number(row.packsize || 1),
  size: row.size,
  servings: row.servings,
  servingsCount: Number(row.servings_count || 25),
  costPerServing: row.cost_per_serving,
  savingsHighlight: row.savings_highlight,
  description: row.description,
  items: Array.isArray(row.items) ? row.items : JSON.parse(row.items || "[]"),
  recipe: row.recipe,
  image: row.image,
  soldOut: Boolean(row.sold_out),
  structuredIngredients: Array.isArray(row.structured_ingredients)
    ? row.structured_ingredients
    : JSON.parse(row.structured_ingredients || "[]"),
  prepSteps: Array.isArray(row.prep_steps)
    ? row.prep_steps
    : JSON.parse(row.prep_steps || "[]"),
  garnishSuggestions: Array.isArray(row.garnish_suggestions)
    ? row.garnish_suggestions
    : JSON.parse(row.garnish_suggestions || "[]"),
  baseVolumeLiters: Number(row.base_volume_liters) || 5,
});

async function run() {
  fs.mkdirSync(PUBLIC_BUNDLES_DIR, { recursive: true });

  const res = await db.query("SELECT * FROM public.bundles ORDER BY created_at ASC");

  for (const row of res.rows) {
    const filename = IMAGE_FILE_MAP[row.id];
    if (filename && row.image && row.image.startsWith("data:image/")) {
      const base64Data = row.image.split(",")[1];
      const destPath = path.join(PUBLIC_BUNDLES_DIR, filename);
      fs.writeFileSync(destPath, Buffer.from(base64Data, "base64"));
      const publicUrl = `/bundles/${filename}`;
      await db.query("UPDATE public.bundles SET image = $1 WHERE id = $2", [publicUrl, row.id]);
      console.log(`✅ Exported ${row.id} -> ${publicUrl} (${fs.statSync(destPath).size} bytes)`);
    } else if (filename && fs.existsSync(path.join(PUBLIC_BUNDLES_DIR, filename))) {
      const publicUrl = `/bundles/${filename}`;
      if (row.image !== publicUrl) {
        await db.query("UPDATE public.bundles SET image = $1 WHERE id = $2", [publicUrl, row.id]);
      }
      console.log(`ℹ️ Verified ${row.id} -> ${publicUrl}`);
    }
  }

  // Re-fetch updated bundles and write exact synced bundleConfig.js
  const updated = await db.query("SELECT * FROM public.bundles ORDER BY created_at ASC");
  const mappedBundles = updated.rows.map(mapRow);

  const fileContent = `// src/config/bundleConfig.js
// Auto-synced with live calibrated Ojuwoye Depot PostgreSQL bundles & static /bundles/ images

export const INITIAL_BUNDLES = ${JSON.stringify(mappedBundles, null, 2)};

export const getAllBundles = () => {
  return INITIAL_BUNDLES;
};

export const getBundleById = (id) => {
  return INITIAL_BUNDLES.find((b) => b.id === id);
};
`;

  fs.writeFileSync(BUNDLE_CONFIG_PATH, fileContent, "utf8");
  console.log(`✅ Synced ${mappedBundles.length} bundles into ${BUNDLE_CONFIG_PATH}`);
  process.exit(0);
}

run().catch((err) => {
  console.error("Export failed:", err);
  process.exit(1);
});
