const db = require('../db');

async function updateDb() {
  try {
    // 1. Electric Blue Lagoon
    const blueRecipe = `1. In your dispenser over plenty of ice, pour 1.5 bottles (approx. 1,000ml) of Smirnoff No. 21 Vodka.
2. Add 400ml of Blue Curacao syrup for that glowing azure electric color.
3. Pour in 5 bottles (2.5L) of chilled Sprite and 3 cans/bottles of Schweppes Bitter Lemon.
4. Stir lightly to create the ocean-blue blend. Drop in fresh yellow lemon wheels and mint sprigs.`;

    const blueItems = [
      "2x Smirnoff No. 21 Triple Distilled Vodka (75cl)",
      "1x Blue Curacao Cocktail Syrup (1L)",
      "1x Pack of 12 Sprite (50cl PET)",
      "1x Step-by-Step Bartender Mixing Card"
    ];

    const bluePrepSteps = [
      "Fill dispenser half-way with crystal ice blocks.",
      "Add Smirnoff Vodka and Blue Curacao syrup.",
      "Top up with chilled Sprite and stir gently."
    ];

    const blueStructured = [
      { productId: 49, name: "Smirnoff No. 21 Vodka", role: "spirit", baseMl: 1000, unitMl: 750, sellType: "unit", unitPrice: 5800 },
      { productId: 37, name: "Blue Curacao Cocktail Syrup", role: "syrup", baseMl: 400, unitMl: 1000, sellType: "unit", unitPrice: 12000 },
      { productId: 44, name: "Sprite (12x50cl)", role: "mixer", baseMl: 2500, unitMl: 500, unitsPerCarton: 12, sellType: "carton", unitPrice: 5800 }
    ];

    await db.query(
      `UPDATE public.bundles SET recipe = $1, items = $2, prep_steps = $3, structured_ingredients = $4 WHERE id = $5`,
      [blueRecipe, JSON.stringify(blueItems), JSON.stringify(bluePrepSteps), JSON.stringify(blueStructured), 'bundle-blue-lagoon']
    );
    console.log('Updated bundle-blue-lagoon successfully.');

    // 2. Sangria Fiesta Bowl
    const sangriaRecipe = `1. In a large punch bowl or dispenser, add chopped red apples, oranges, and lime wheels.
2. Pour 2 full bottles (1,500ml) of Carlo Rossi Sweet Red wine over the fruits.
3. Add 2 cartons (1,500ml) of 5alive Berry Blast Juice and 200ml of Grenadine syrup.
4. Let steep over ice for 5 minutes, then gently top with chilled Sprite.
5. Ladle into cups with ice and fruit chunks.`;

    const sangriaItems = [
      "2x Bottle Carlo Rossi Sweet Red Wine (75cl)",
      "1x Pack of 6 5alive Berry Blast Juice (85cl)",
      "1x Pack of 12 Sprite (50cl PET)",
      "1x Bottle Bardinet Grenadine Cocktail Syrup (1L)",
      "1x Step-by-Step Bartender Mixing Card"
    ];

    await db.query(
      `UPDATE public.bundles SET recipe = $1, items = $2 WHERE id = $3`,
      [sangriaRecipe, JSON.stringify(sangriaItems), 'bundle-sangria-fiesta']
    );
    console.log('Updated bundle-sangria-fiesta successfully.');

    // Let's verify all cocktail bundles in db
    const res = await db.query(`SELECT id, name, items, recipe FROM public.bundles WHERE type = 'cocktail'`);
    console.log('Total cocktail bundles in DB:', res.rows.length);
    res.rows.forEach(r => {
      console.log(`\n=== ${r.name} (${r.id}) ===`);
      console.log('Items:', r.items);
      console.log('Recipe starts with:', (r.recipe || '').slice(0, 80) + '...');
    });

  } catch (err) {
    console.error('Migration error:', err);
  } finally {
    process.exit();
  }
}

updateDb();
