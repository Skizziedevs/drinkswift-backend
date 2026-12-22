/**
 * Normalizes all products in public.products into the 10 clean Shopper Aisles,
 * assigns clean card-badge subcategories, sets secondary multi-category tags
 * (e.g. STUTE Cranberry Juice in both "Juices & Yoghurt" and "Mixers & Syrups"),
 * and removes the duplicate Veleta Red Grape Wine (id: 68).
 */
const db = require("../db");

function classifyProduct(p) {
  const name = (p.name || "").trim();
  const n = name.toLowerCase();
  const c = (p.category || "").toLowerCase();
  const s = (p.subcategory || "").toLowerCase();

  // 1. Mixers & Syrups (dedicated cocktail syrups)
  if (c === "syrup" || s === "syrup" || /grenadine|blue curacao/.test(n)) {
    return {
      category: "Mixers & Syrups",
      subcategory: "Cocktail Syrup",
      emoji: "🍹",
      tags: [],
    };
  }

  // 2. Juices & Yoghurt
  if (
    /yoghurt|yogurt|viju|hollandia|dudu/.test(`${n} ${c} ${s}`)
  ) {
    return {
      category: "Juices & Yoghurt",
      subcategory: "Yoghurt",
      emoji: "🥛",
      tags: [],
    };
  }

  if (c === "juice" || s === "juice" || /cranberry|5alive|chivita|ribena/.test(n)) {
    const isCocktailMixerJuice = /stute|cranberry|ribena|5alive|chivita/.test(n);
    return {
      category: "Juices & Yoghurt",
      subcategory: "Juice",
      emoji: "🧃",
      tags: isCocktailMixerJuice ? ["Mixers & Syrups"] : [],
    };
  }

  // 3. Soft Drinks & Malt
  if (s === "malt" || /maltina|malta/.test(n)) {
    return {
      category: "Soft Drinks & Malt",
      subcategory: "Malt",
      emoji: "🥤",
      tags: [],
    };
  }

  if (c.includes("soft") || s === "soda" || /coca-cola|fanta|sprite|pepsi|schweppes/.test(n)) {
    const isPopularMixerSoda = /sprite|fanta|coca-cola|schweppes/.test(n);
    return {
      category: "Soft Drinks & Malt",
      subcategory: "Soft Drink",
      emoji: "🥤",
      tags: isPopularMixerSoda ? ["Mixers & Syrups"] : [],
    };
  }

  // 4. Energy & Water
  if (c.includes("water") || s.includes("water")) {
    return {
      category: "Energy & Water",
      subcategory: "Water",
      emoji: "💧",
      tags: [],
    };
  }

  if (c.includes("energy") || s.includes("energy") || /fearless|predator|lucozade/.test(n)) {
    return {
      category: "Energy & Water",
      subcategory: "Energy Drink",
      emoji: "⚡",
      tags: [],
    };
  }

  // 5. Beer, Stout & RTD
  if (s === "stout" || /guinness stout/.test(n)) {
    return {
      category: "Beer, Stout & RTD",
      subcategory: "Stout",
      emoji: "🍺",
      tags: [],
    };
  }

  if (c.includes("spirit-mixed") || s.includes("spirit-mixed") || /smirnoff ice|bullet|sweet herb mixed/.test(n)) {
    return {
      category: "Beer, Stout & RTD",
      subcategory: "RTD Mix",
      emoji: "🍸",
      tags: [],
    };
  }

  if (c === "beer" || s === "beer" || /budweiser|desperado|heineken|trophy/.test(n)) {
    return {
      category: "Beer, Stout & RTD",
      subcategory: "Beer",
      emoji: "🍺",
      tags: [],
    };
  }

  // 6. Wines (Alcoholic & Non-Alcoholic)
  if (c === "wine" || s === "wine" || /wine|chamdor|veleta|saint laurent|four cousins|carlo rossi|baron romero|4th street|sangaria|joven capel|cape more|toma/.test(n)) {
    const isNonAlcWine = /chamdor|veleta|eva red grape|saint laurent|toma/.test(n);
    return {
      category: "Wines",
      subcategory: isNonAlcWine ? "Non-Alcoholic Wine" : "Wine",
      emoji: isNonAlcWine ? "🥂" : "🍷",
      tags: isNonAlcWine ? ["Soft Drinks & Malt"] : [],
    };
  }

  // 7. Bitters & Schnapps
  if (s.includes("schnapps") || /schnapps/.test(n)) {
    return {
      category: "Bitters & Schnapps",
      subcategory: "Schnapps",
      emoji: "🌿",
      tags: [],
    };
  }

  if (s.includes("bitters") || /bitters|alomo/.test(n)) {
    const isCocktailBitters = /angostura|apperito|action/.test(n);
    return {
      category: "Bitters & Schnapps",
      subcategory: s === "cocktail bitters" ? "Cocktail Bitters" : "Bitters",
      emoji: "🌿",
      tags: isCocktailBitters ? ["Mixers & Syrups"] : [],
    };
  }

  // 8. Cream & Liqueurs
  if (s.includes("cream") || /baileys|ivory cream/.test(n)) {
    return {
      category: "Cream & Liqueurs",
      subcategory: "Cream Liqueur",
      emoji: "🥛",
      tags: [],
    };
  }

  if (s === "liqueur" || /triple sec|calypso/.test(n)) {
    const isMixerLiqueur = /triple sec|curacao/.test(n);
    return {
      category: "Cream & Liqueurs",
      subcategory: "Liqueur",
      emoji: "🍸",
      tags: isMixerLiqueur ? ["Mixers & Syrups"] : [],
    };
  }

  // 9. Vodka, Gin & Tequila
  if (s === "tequila" || /tequila|818 reposado/.test(n)) {
    return {
      category: "Vodka, Gin & Tequila",
      subcategory: "Tequila",
      emoji: "🌵",
      tags: [],
    };
  }

  if (s === "gin" || /\bgin\b/.test(n)) {
    return {
      category: "Vodka, Gin & Tequila",
      subcategory: "Gin",
      emoji: "🍸",
      tags: [],
    };
  }

  if (s === "vodka" || /vodka/.test(n)) {
    return {
      category: "Vodka, Gin & Tequila",
      subcategory: "Vodka",
      emoji: "🍸",
      tags: [],
    };
  }

  // 10. Whiskey & Rum (and Cognac/Brandy fallback)
  if (s.includes("rhum") || s.includes("rum") || /\brhum\b|\brum\b|captain jack/.test(n)) {
    return {
      category: "Whiskey & Rum",
      subcategory: "Rum",
      emoji: "🥃",
      tags: [],
    };
  }

  return {
    category: "Whiskey & Rum",
    subcategory: "Whiskey",
    emoji: "🥃",
    tags: [],
  };
}

async function run() {
  try {
    await db.query("ALTER TABLE public.products ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]'::jsonb;");

    // Remove duplicate Veleta Red Grape Wine (id: 68) only if id: 33 also exists
    const veletaCheck = await db.query(
      "SELECT id FROM public.products WHERE id IN (33, 68) AND LOWER(name) LIKE '%veleta%' ORDER BY id"
    );
    if (veletaCheck.rows.length === 2) {
      await db.query("DELETE FROM public.products WHERE id = 68");
      console.log("Removed duplicate Veleta Red Grape Wine (id: 68), kept id: 33.");
    }

    const { rows } = await db.query("SELECT * FROM public.products ORDER BY id");
    const aisleSummary = {};

    for (const p of rows) {
      const mapped = classifyProduct(p);
      await db.query(
        `UPDATE public.products
         SET category = $1,
             subcategory = $2,
             emoji = COALESCE(NULLIF(emoji, ''), $3),
             tags = $4::jsonb
         WHERE id = $5`,
        [mapped.category, mapped.subcategory, mapped.emoji, JSON.stringify(mapped.tags), p.id]
      );

      aisleSummary[mapped.category] = (aisleSummary[mapped.category] || 0) + 1;
    }

    console.log(`Normalized ${rows.length} products across ${Object.keys(aisleSummary).length} aisles:`);
    console.table(aisleSummary);
  } catch (err) {
    console.error("Normalization failed:", err);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

run();
