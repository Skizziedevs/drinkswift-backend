/**
 * Syncs & calibrates all 9 flagship cocktail packs in public.bundles:
 * - Removes the 6 deprecated legacy duplicate bundles (with wrong bottles/overlaps)
 * - Uses REAL live depot prices from public.products to calculate cost & healthy ~20% margin
 * - Aligns items, recipe, prep_steps, garnish_suggestions, and structured_ingredients 100%
 * - Guarantees color & flavor accuracy against every dispenser image
 * - Sets Electric Blue Lagoon -> /bundles/blue_lagoon.jpg & Virgin Chapman -> /bundles/virgin_chapman.jpg
 * - Removes alcohol (Alomo Bitters) from Classic Virgin Chapman (100% Zero Alcohol)
 */
const db = require("../db");

const LEGACY_IDS_TO_REMOVE = [
  "bundle-hard-chapman",
  "bundle-baileys-dessert",
  "bundle-vodka-energy-punch",
  "bundle-tropical-rum-sunset",
  "bundle-tequila-sunrise",
  "bundle-whiskey-sour",
];

// Price helper: rounds target selling price up to nearest ₦500 with healthy margin
function priceForMargin(cost, marginDecimal = 0.20) {
  return Math.ceil(cost / (1 - marginDecimal) / 500) * 500;
}

const COCKTAIL_SPECS = [
  {
    id: "bundle-pink-berry-chapman",
    name: "The Pink Berry Chapman",
    isAlcoholic: true,
    badge: "Best Seller • Ruby Berry Citrus",
    emoji: "🍓",
    servingsCount: 25,
    servings: "20–25 Party Cups (5 Litres)",
    baseVolumeLiters: 5,
    loungeCupPrice: 3500,
    description:
      "Vibrant ruby-pink sparkling berry twist on Nigeria's classic party Chapman. Fruity, fizzy, and balanced with crisp citrus.",
    items: [
      "1x Bottle Gordon’s London Pink Berry Gin (75cl)",
      "1x Bottle Action Bitters (75cl)",
      "1x Bottle Bardinet Grenadine Cocktail Syrup (1L)",
      "6x Bottle Fanta Orange (50cl PET)",
      "6x Bottle Sprite (50cl PET)",
      "1x Step-by-Step Mixing Guide",
    ],
    // Exact 5L liquid: 750ml gin + 120ml bitters + 250ml grenadine + 1000ml Fanta + 2000ml Sprite = 4.12L + ice (~5L served!)
    // Using 2 Fanta + 4 Sprite preserves the vivid ruby-pink color instead of shifting orange.
    structuredIngredients: [
      { productId: 54, name: "Gordon’s London Pink Berry Gin", role: "spirit", baseMl: 750, unitMl: 750, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 15, name: "Action Bitters", role: "bitters", baseMl: 120, unitMl: 750, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 26, name: "Bardinet Grenadine Cocktail Syrup", role: "syrup", baseMl: 250, unitMl: 1000, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 45, name: "Fanta Orange (50cl PET)", role: "mixer", baseMl: 1000, unitMl: 500, qty: 6, unitType: "unit", sellType: "unit" },
      { productId: 44, name: "Sprite (50cl PET)", role: "mixer", baseMl: 2000, unitMl: 500, qty: 6, unitType: "unit", sellType: "unit" },
    ],
    recipe:
      "1. Fill a 5L dispenser half-way with clear ice blocks.\n2. Pour 1 full bottle (750ml) of Gordon's Pink Berry Gin, 120ml of Action Bitters, and 250ml of Bardinet Grenadine Syrup.\n3. Gently pour in 2 bottles (1,000ml) of chilled Fanta Orange and 4 bottles (2,000ml) of chilled Sprite to keep the color ruby-pink and preserve fizz.\n4. Stir lightly for 10 seconds and top with cucumber ribbons, orange slices, lemon wheels, and berries.\n*Keep the remaining 4 Fanta, 2 Sprite, Grenadine & Action Bitters chilled for party refills!*",
    prepSteps: [
      "Fill a 5L dispenser half-way with clear ice blocks.",
      "Pour 750ml Gordon's Pink Berry Gin, 120ml Action Bitters, and 250ml Grenadine Syrup.",
      "Add 2 bottles Fanta Orange (1L) and 4 bottles Sprite (2L) gently to preserve fizz & ruby-pink color.",
      "Stir lightly and garnish with cucumber ribbons, orange slices, lemon wheels, and fresh berries.",
    ],
    garnishSuggestions: ["Cucumber ribbons", "Orange slices", "Lemon wheels", "Red berries"],
    margin: 0.20,
  },
  {
    id: "bundle-blue-lagoon",
    name: "Electric Blue Lagoon Punch",
    isAlcoholic: true,
    badge: "Party Crowd Magnet • Neon Blue",
    emoji: "🧊",
    servingsCount: 25,
    servings: "20–25 Party Cups (5 Litres)",
    baseVolumeLiters: 5,
    loungeCupPrice: 4000,
    image: "/bundles/blue_lagoon.jpg",
    description:
      "Glowing electric turquoise-blue citrus cooler with smooth triple-distilled vodka, Blue Curacao orange peel, and crisp lemon-lime fizz.",
    items: [
      "2x Bottle Smirnoff No. 21 Vodka (75cl)",
      "1x Bottle Blue Curacao Cocktail Syrup (1L)",
      "1x Carton Sprite (12 x 50cl PET)",
      "1x Step-by-Step Mixing Guide",
    ],
    // Pure clear vodka + clear Sprite + Blue Curacao = vivid electric blue!
    // 1125ml vodka + 350ml Blue Curacao + 3000ml Sprite = 4.48L + ice (~5L served!)
    structuredIngredients: [
      { productId: 49, name: "Smirnoff No. 21 Vodka", role: "spirit", baseMl: 1125, unitMl: 750, qty: 2, unitType: "unit", sellType: "unit" },
      { productId: 37, name: "Blue Curacao", role: "syrup", baseMl: 350, unitMl: 1000, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 44, name: "Sprite", role: "mixer", baseMl: 3000, unitMl: 500, qty: 1, unitType: "pack", sellType: "carton", unitsPerCarton: 12 },
    ],
    recipe:
      "1. Fill a 5L glass dispenser half-way with clear ice blocks.\n2. Pour 1.5 bottles (1,125ml) of Smirnoff No. 21 Vodka and 350ml of Blue Curacao Syrup.\n3. Gently pour in 6 bottles (3,000ml) of chilled Sprite so the drink stays electric turquoise-blue and fizzy.\n4. Stir lightly and float bright yellow lemon wheels and fresh mint sprigs on top.\n*Do not add dark juices or colas—clear Sprite keeps the neon blue glow crisp! Keep leftover vodka, Blue Curacao & 6 Sprite chilled for refills.*",
    prepSteps: [
      "Fill a 5L dispenser half-way with clear ice blocks.",
      "Pour 1.5 bottles (1,125ml) Smirnoff No. 21 Vodka and 350ml Blue Curacao Syrup.",
      "Top gently with 6 bottles (3L) chilled Sprite to keep the electric blue glow & fizz.",
      "Garnish with bright yellow lemon wheels and fresh mint sprigs.",
    ],
    garnishSuggestions: ["Yellow lemon wheels", "Fresh mint sprigs"],
    margin: 0.20,
  },
  {
    id: "bundle-sunset-cosmo",
    name: "Sunset Cosmopolitan Punch",
    isAlcoholic: true,
    badge: "Ladies' Favorite • Sunset Citrus",
    emoji: "🍊",
    servingsCount: 25,
    servings: "20–25 Party Cups (5 Litres)",
    baseVolumeLiters: 5,
    loungeCupPrice: 4000,
    description:
      "Rich sunset-orange and crimson citrus punch blending blood-orange gin, smooth vodka, tart cranberry juice, and crisp Sprite fizz.",
    items: [
      "1x Bottle Gordon’s London Sunset Orange Gin (75cl)",
      "1x Bottle Smirnoff No. 21 Vodka (75cl)",
      "2x Bottle STUTE Cranberry Juice (1.5L)",
      "1x Carton Sprite (12 x 50cl PET)",
      "1x Step-by-Step Mixing Guide",
    ],
    // 750ml gin + 750ml vodka + 1500ml cranberry + 1500ml Sprite = 4.5L + ice (~5L served!)
    structuredIngredients: [
      { productId: 55, name: "Gordon’s London Sunset Orange Gin", role: "spirit", baseMl: 750, unitMl: 750, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 49, name: "Smirnoff No. 21 Vodka", role: "spirit", baseMl: 750, unitMl: 750, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 46, name: "STUTE Cranberry Juice", role: "juice", baseMl: 1500, unitMl: 1500, qty: 2, unitType: "unit", sellType: "unit" },
      { productId: 44, name: "Sprite", role: "mixer", baseMl: 1500, unitMl: 500, qty: 1, unitType: "pack", sellType: "carton", unitsPerCarton: 12 },
    ],
    recipe:
      "1. Fill a 5L dispenser half-way with clear ice blocks and press orange & lime slices against the glass.\n2. Pour 1 bottle (750ml) of Gordon's Sunset Orange Gin and 1 bottle (750ml) of Smirnoff Vodka.\n3. Pour 1 bottle (1,500ml) of chilled STUTE Cranberry Juice slowly over the ice for a deep crimson-orange sunset glow.\n4. Top gently with 3 bottles (1,500ml) of chilled Sprite and stir once lightly.\n*Keep the 2nd Cranberry bottle and remaining 9 Sprite chilled for easy refills!*",
    prepSteps: [
      "Fill a 5L dispenser with ice and line the inside with orange & lime wheels.",
      "Pour 750ml Gordon's Sunset Orange Gin and 750ml Smirnoff Vodka.",
      "Add 1.5L chilled STUTE Cranberry Juice for the sunset crimson-orange base.",
      "Top with 3 bottles (1.5L) chilled Sprite and stir once gently.",
    ],
    garnishSuggestions: ["Blood orange wheels", "Lime wheels"],
    margin: 0.20,
  },
  {
    id: "bundle-sex-on-the-beach",
    name: "Island Sex on the Beach",
    isAlcoholic: true,
    badge: "Tropical Sunrise • Party Hit",
    emoji: "🍍",
    servingsCount: 25,
    servings: "20–25 Party Cups (5 Litres)",
    baseVolumeLiters: 5,
    loungeCupPrice: 4000,
    description:
      "Layered tropical sunrise punch transitioning from deep ruby cranberry at the base to bright golden pulpy orange on top.",
    items: [
      "2x Bottle Smirnoff No. 21 Vodka (75cl)",
      "1x Pack of 6 5alive Pulpy Orange (78cl)",
      "1x Bottle STUTE Cranberry Juice (1.5L)",
      "1x Bottle Bardinet Grenadine Cocktail Syrup (1L)",
      "1x Step-by-Step Mixing Guide",
    ],
    // 1125ml vodka + 2340ml pulpy orange (3 packs) + 1000ml cranberry + 200ml grenadine = 4.67L + ice (~5L!)
    structuredIngredients: [
      { productId: 49, name: "Smirnoff No. 21 Vodka", role: "spirit", baseMl: 1125, unitMl: 750, qty: 2, unitType: "unit", sellType: "unit" },
      { productId: 39, name: "5alive pulpy orange", role: "juice", baseMl: 2340, unitMl: 780, qty: 1, unitType: "pack", sellType: "carton", unitsPerCarton: 6 },
      { productId: 46, name: "STUTE Cranberry Juice", role: "juice", baseMl: 1000, unitMl: 1500, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 26, name: "Bardinet Grenadine Cocktail Syrup", role: "syrup", baseMl: 200, unitMl: 1000, qty: 1, unitType: "unit", sellType: "unit" },
    ],
    recipe:
      "1. Pack a 5L glass dispenser with ice blocks, orange slices, and fresh pineapple wedges.\n2. Pour 1.5 bottles (1,125ml) of Smirnoff Vodka and 3 packs (2,340ml) of chilled 5alive Pulpy Orange Juice.\n3. Pour 1,000ml of STUTE Cranberry Juice slowly near the side so it forms a bright reddish-orange band.\n4. Slowly drizzle 200ml of Bardinet Grenadine down the inner glass wall—it sinks to create the deep red-to-mango sunrise layer!\n5. Do not over-stir. Keep leftover vodka, 3 orange packs, cranberry & grenadine chilled for refills.",
    prepSteps: [
      "Pack a 5L dispenser with ice, pineapple wedges, and orange slices.",
      "Pour 1.5 bottles (1,125ml) Smirnoff Vodka and 3 packs (2.34L) 5alive Pulpy Orange.",
      "Slowly add 1L STUTE Cranberry Juice down the side.",
      "Drizzle 200ml Grenadine along the inner glass for the red-to-gold sunrise layer.",
    ],
    garnishSuggestions: ["Pineapple wedges", "Orange slices"],
    margin: 0.20,
  },
  {
    id: "bundle-sangria-fiesta",
    name: "Sangria Fiesta Bowl",
    isAlcoholic: true,
    badge: "Sweet Wine Punch • Fruity",
    emoji: "🍷",
    servingsCount: 25,
    servings: "20–25 Party Cups (5 Litres)",
    baseVolumeLiters: 5,
    loungeCupPrice: 4500,
    description:
      "Deep burgundy sweet red wine sangria loaded with berry blast juice, grenadine, light Sprite sparkle, and chopped fresh fruit.",
    items: [
      "2x Bottle Carlo Rossi Sweet Red (75cl)",
      "1x Pack of 6 5alive Berry Blast (85cl)",
      "1x Carton Sprite (12 x 50cl PET)",
      "1x Bottle Bardinet Grenadine Cocktail Syrup (1L)",
      "1x Step-by-Step Mixing Guide",
    ],
    // 1500ml wine + 1700ml Berry Blast (2 packs) + 150ml grenadine + 1500ml Sprite (3 btls) = 4.85L
    structuredIngredients: [
      { productId: 78, name: "Carlo Rossi Sweet Red", role: "wine", baseMl: 1500, unitMl: 750, qty: 2, unitType: "unit", sellType: "unit" },
      { productId: 77, name: "5alive Berry Blast", role: "juice", baseMl: 1700, unitMl: 850, qty: 1, unitType: "pack", sellType: "carton", unitsPerCarton: 6 },
      { productId: 44, name: "Sprite", role: "mixer", baseMl: 1500, unitMl: 500, qty: 1, unitType: "pack", sellType: "carton", unitsPerCarton: 12 },
      { productId: 26, name: "Bardinet Grenadine Cocktail Syrup", role: "syrup", baseMl: 150, unitMl: 1000, qty: 1, unitType: "unit", sellType: "unit" },
    ],
    recipe:
      "1. Add diced red apples, fresh orange slices, and pineapple chunks into a 5L dispenser over ice.\n2. Pour 2 full bottles (1,500ml) of Carlo Rossi Sweet Red Wine over the fruit.\n3. Add 2 packs (1,700ml) of chilled 5alive Berry Blast and 150ml of Bardinet Grenadine Syrup.\n4. Chill for 5–10 minutes so fruit infuses, then gently top with 3 bottles (1,500ml) of Sprite right before serving.\n*Keep remaining 4 Berry Blast packs, 9 Sprite & Grenadine chilled for easy refills!*",
    prepSteps: [
      "Add diced red apples, orange slices, and pineapple chunks into a 5L dispenser with ice.",
      "Pour 2 bottles (1.5L) Carlo Rossi Sweet Red Wine over the fruits.",
      "Add 2 packs (1.7L) 5alive Berry Blast and 150ml Grenadine Syrup.",
      "Top with 3 bottles (1.5L) chilled Sprite right before serving.",
    ],
    garnishSuggestions: ["Diced red apples", "Orange slices", "Pineapple chunks"],
    margin: 0.18,
  },
  {
    id: "bundle-velvet-mudslide",
    name: "Velvet Mocha Mudslide Bar",
    isAlcoholic: true,
    badge: "Creamy Dessert • VIP Rich",
    emoji: "🍫",
    servingsCount: 25,
    servings: "20–25 Party Cups (5 Litres)",
    baseVolumeLiters: 5,
    loungeCupPrice: 4500,
    description:
      "Decadent iced mocha-chocolate cocktail blending Baileys Irish Cream, chocolate vodka, coffee cream, and chilled plain sweetened cream yoghurt.",
    items: [
      "1x Bottle Baileys Irish Cream (75cl)",
      "1x Bottle Big Ben Chocolate Vodka (75cl)",
      "1x Bottle Ivory Cream Coffee cream (75cl)",
      "2x Pack Hollandia Yoghurt (1L Plain Sweetened)",
      "1x Step-by-Step Mixing Guide",
    ],
    // 750ml + 750ml + 750ml + 2000ml = 4.25L + ice (~5L served!)
    structuredIngredients: [
      { productId: 19, name: "Baileys Irish Cream", role: "cream", baseMl: 750, unitMl: 750, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 35, name: "Big Ben Chocolate Vodka", role: "spirit", baseMl: 750, unitMl: 750, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 22, name: "Ivory Cream Coffee cream", role: "cream", baseMl: 750, unitMl: 750, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 32, name: "Hollandia Yoghurt", role: "dairy", baseMl: 2000, unitMl: 1000, qty: 2, unitType: "unit", sellType: "unit" },
    ],
    recipe:
      "1. Optional for that luxury swirl look: drizzle chocolate syrup along the inside walls of your clear 5L dispenser and chill for 10 mins.\n2. In a large jug, whisk 1 bottle (750ml) Baileys Irish Cream, 1 bottle (750ml) Big Ben Chocolate Vodka, and 1 bottle (750ml) Ivory Coffee Cream.\n3. Slowly blend in 2 Litres of well-chilled Plain Sweetened Hollandia Yoghurt (or Evaporated Milk/Cream — avoid sour/citrus flavors so it stays silky smooth!).\n4. Pour over clear ice blocks in the dispenser and serve immediately.",
    prepSteps: [
      "Drizzle chocolate syrup inside the walls of a chilled 5L dispenser.",
      "Whisk Baileys (750ml), Big Ben Chocolate Vodka (750ml), and Ivory Coffee Cream (750ml).",
      "Slowly stir in 2L chilled Plain Sweetened Hollandia Yoghurt (no citrus!).",
      "Pour gently over clear ice and serve chilled.",
    ],
    garnishSuggestions: ["Chocolate syrup drizzle", "Light cocoa dusting"],
    margin: 0.19,
  },
  {
    id: "bundle-rum-malt-cooler",
    name: "Spiced Rum & Dark Malt Cooler",
    isAlcoholic: true,
    badge: "Bold & Smooth • Budget Star",
    emoji: "🌴",
    servingsCount: 25,
    servings: "20–25 Party Cups (5 Litres)",
    baseVolumeLiters: 5,
    loungeCupPrice: 3500,
    description:
      "Rich mahogany-amber spiced rum cooler blending dark rum, coffee rum, herbal bitters, and cold Malta Guinness finished with fresh lime.",
    items: [
      "1x Bottle Bull Rhum (75cl)",
      "1x Bottle Captain jack (75cl)",
      "1x Bottle Action Bitters (75cl)",
      "10x Can Malta Guinness (33cl Can)",
      "1x Step-by-Step Mixing Guide",
    ],
    // 750ml + 750ml + 100ml + 3300ml (10 cans) = 4.90L exact amber-mahogany 5L batch!
    structuredIngredients: [
      { productId: 30, name: "Bull Rhum", role: "spirit", baseMl: 750, unitMl: 750, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 29, name: "Captain jack", role: "spirit", baseMl: 750, unitMl: 750, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 15, name: "Action Bitters", role: "bitters", baseMl: 100, unitMl: 750, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 62, name: "Malta Guinness", role: "mixer", baseMl: 3300, unitMl: 330, qty: 10, unitType: "unit", sellType: "unit" },
    ],
    recipe:
      "1. Fill a 5L dispenser half-way with clear ice blocks.\n2. Pour 1 bottle (750ml) of Bull Dark Rhum, 1 bottle (750ml) of Captain Jack Coffee Rum, and 100ml of Action Bitters.\n3. Gently pour in 10 chilled cans (3,300ml) of Malta Guinness for that deep amber-mahogany color and smooth malty body.\n4. Stir lightly and top with fresh green lime wedges to cut the sweetness.\n*Keep the remaining Action Bitters chilled separately for guests who want an extra herbal kick!*",
    prepSteps: [
      "Fill a 5L dispenser half-way with clear ice blocks.",
      "Pour 750ml Bull Rhum, 750ml Captain Jack, and 100ml Action Bitters.",
      "Gently top with 10 chilled cans (3.3L) of Malta Guinness.",
      "Stir gently and garnish with fresh lime wedges.",
    ],
    garnishSuggestions: ["Fresh green lime wedges"],
    margin: 0.24,
  },
  {
    id: "bundle-whiskey-smash",
    name: "Herbal Ginger & Whiskey Smash",
    isAlcoholic: true,
    badge: "Smooth Irish • Lounge Classic",
    emoji: "🥃",
    servingsCount: 25,
    servings: "20–25 Party Cups (5 Litres)",
    baseVolumeLiters: 5,
    loungeCupPrice: 4500,
    description:
      "Golden-amber Irish whiskey punch with smooth herbal bitters, crisp lemon-lime fizz, fresh ginger slices, and bright lime wheels.",
    items: [
      "1x Bottle Jameson Irish Whiskey (75cl)",
      "1x Bottle Action Bitters (75cl)",
      "8x Bottle Sprite (50cl PET)",
      "1x Step-by-Step Mixing Guide",
    ],
    // 750ml Jameson + 120ml Action Bitters (smooth, not medicinal!) + 4000ml Sprite (8 btls) = 4.87L golden-amber 5L batch!
    structuredIngredients: [
      { productId: 40, name: "Jameson Irish Whiskey", role: "spirit", baseMl: 750, unitMl: 750, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 15, name: "Action Bitters", role: "bitters", baseMl: 120, unitMl: 750, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 44, name: "Sprite", role: "mixer", baseMl: 4000, unitMl: 500, qty: 8, unitType: "unit", sellType: "unit" },
    ],
    recipe:
      "1. Press thin slices of fresh ginger root and green lime wheels inside a 5L dispenser over clear ice.\n2. Pour 1 full bottle (750ml) of Jameson Irish Whiskey and 120ml of Action Bitters (adds warm amber color without overpowering the smooth whiskey).\n3. Gently pour in 8 chilled bottles (4,000ml) of Sprite to preserve crisp fizz.\n4. Stir gently and let sit 5 minutes over ice so the fresh ginger aroma infuses before pouring.\n*Add extra ginger slices for a spicier kick!*",
    prepSteps: [
      "Add fresh sliced ginger root and lime wheels into a 5L dispenser over clear ice.",
      "Pour 750ml Jameson Irish Whiskey and 120ml Action Bitters for warm golden-amber balance.",
      "Top gently with 8 chilled bottles (4L) of Sprite.",
      "Let infuse for 5 minutes over ice before serving.",
    ],
    garnishSuggestions: ["Thin sliced fresh ginger", "Green lime wheels"],
    margin: 0.19,
  },
  {
    id: "bundle-virgin-chapman",
    name: "Classic Virgin Chapman Party Pack",
    isAlcoholic: false,
    badge: "100% Zero Alcohol • Family Friendly",
    emoji: "🧃",
    servingsCount: 25,
    servings: "20–25 Party Cups (5 Litres)",
    baseVolumeLiters: 5,
    loungeCupPrice: 2500,
    image: "/bundles/virgin_chapman.jpg",
    description:
      "Authentic deep ruby-red Nigerian Chapman with zero alcohol—perfect for family events, birthdays, church programs, and non-drinkers.",
    items: [
      "6x Bottle Fanta Orange (50cl PET)",
      "6x Bottle Sprite (50cl PET)",
      "1x Bottle Bardinet Grenadine Cocktail Syrup (1L)",
      "1x Bottle Ribena (1L)",
      "1x Step-by-Step Mixing Guide",
    ],
    // 100% ZERO ALCOHOL (NO Alomo Bitters!): 2000ml Fanta (4) + 2000ml Sprite (4) + 400ml Ribena + 300ml Grenadine = 4.70L + ice (~5L!)
    structuredIngredients: [
      { productId: 45, name: "Fanta Orange", role: "mixer", baseMl: 2000, unitMl: 500, qty: 6, unitType: "unit", sellType: "unit" },
      { productId: 44, name: "Sprite", role: "mixer", baseMl: 2000, unitMl: 500, qty: 6, unitType: "unit", sellType: "unit" },
      { productId: 26, name: "Bardinet Grenadine Cocktail Syrup", role: "syrup", baseMl: 300, unitMl: 1000, qty: 1, unitType: "unit", sellType: "unit" },
      { productId: 75, name: "Ribena", role: "syrup", baseMl: 400, unitMl: 1000, qty: 1, unitType: "unit", sellType: "unit" },
    ],
    recipe:
      "1. Fill a 5L glass dispenser half-way with clear ice blocks, cucumber ribbons, orange slices, and lemon wheels.\n2. Pour 300ml of Bardinet Grenadine Syrup and 400ml of Ribena Blackcurrant into the base (creates the rich ruby-red color with 0% alcohol!).\n3. Gently pour in 4 bottles (2,000ml) of chilled Fanta Orange and 4 bottles (2,000ml) of chilled Sprite to keep the fizz lively.\n4. Stir lightly once and serve over ice garnished with cucumber curl, orange slice, and cherry.\n*100% Non-Alcoholic! Keep remaining 2 Fanta, 2 Sprite, Ribena & Grenadine chilled for easy refills.*",
    prepSteps: [
      "Fill a 5L dispenser with ice, cucumber ribbons, orange slices, and lemon wheels.",
      "Pour 300ml Grenadine Syrup and 400ml Ribena for rich ruby-red color (0% alcohol).",
      "Add 4 bottles Fanta Orange (2L) and 4 bottles Sprite (2L) gently to preserve fizz.",
      "Stir once lightly and garnish with cucumber, orange slice, and cherry.",
    ],
    garnishSuggestions: ["Cucumber ribbons", "Orange slices", "Lemon wheels", "Cherries"],
    margin: 0.20,
  },
];

async function run() {
  try {
    // Ensure columns exist
    await db.query("ALTER TABLE public.bundles ADD COLUMN IF NOT EXISTS cost NUMERIC DEFAULT 0;");
    await db.query("ALTER TABLE public.bundles ADD COLUMN IF NOT EXISTS structured_ingredients JSONB DEFAULT '[]'::jsonb;");
    await db.query("ALTER TABLE public.bundles ADD COLUMN IF NOT EXISTS prep_steps JSONB DEFAULT '[]'::jsonb;");
    await db.query("ALTER TABLE public.bundles ADD COLUMN IF NOT EXISTS garnish_suggestions JSONB DEFAULT '[]'::jsonb;");
    await db.query("ALTER TABLE public.bundles ADD COLUMN IF NOT EXISTS base_volume_liters NUMERIC DEFAULT 5;");

    // Delete the 6 deprecated legacy duplicate bundles
    const delRes = await db.query(
      "DELETE FROM public.bundles WHERE id = ANY($1::text[]) RETURNING id",
      [LEGACY_IDS_TO_REMOVE]
    );
    console.log(`Removed ${delRes.rowCount} legacy duplicate cocktails:`, delRes.rows.map((r) => r.id));

    // Fetch live product prices map from public.products
    const prodRes = await db.query("SELECT id, name, unitprice, packprice, packsize FROM public.products");
    const prodMap = new Map(prodRes.rows.map((p) => [Number(p.id), p]));

    const report = [];

    for (const spec of COCKTAIL_SPECS) {
      let totalCost = 0;
      const enrichedStructured = spec.structuredIngredients.map((ing) => {
        const prod = prodMap.get(Number(ing.productId));
        if (!prod) {
          throw new Error(`Product ID ${ing.productId} (${ing.name}) not found in public.products!`);
        }
        const unitCost =
          ing.unitType === "pack"
            ? Number(prod.packprice || Number(prod.unitprice) * (Number(prod.packsize) || 1))
            : Number(prod.unitprice);
        const qty = Number(ing.qty) || 1;
        totalCost += unitCost * qty;
        return {
          ...ing,
          name: prod.name,
          unitPrice: Number(prod.unitprice),
          packPrice: Number(prod.packprice || 0),
          itemCost: unitCost * qty,
        };
      });

      const sellingPrice = priceForMargin(totalCost, spec.margin);
      const profit = sellingPrice - totalCost;
      const marginPct = ((profit / sellingPrice) * 100).toFixed(1) + "%";
      const costPerCup = Math.round(sellingPrice / spec.servingsCount);
      const savePerCupPct = Math.round(((spec.loungeCupPrice - costPerCup) / spec.loungeCupPrice) * 100);
      const costPerServingStr = `₦${costPerCup.toLocaleString()}/cup`;
      const savingsHighlight = `Lounges charge ₦${spec.loungeCupPrice.toLocaleString()}/cup • Save ${savePerCupPct}%!`;

      // Update row (only overwrite image if explicitly specified for blue_lagoon / virgin_chapman)
      if (spec.image) {
        await db.query(
          `UPDATE public.bundles SET
            name = $1,
            is_alcoholic = $2,
            badge = $3,
            emoji = $4,
            price = $5,
            packprice = $5,
            unitprice = $5,
            cost = $6,
            servings = $7,
            servings_count = $8,
            cost_per_serving = $9,
            savings_highlight = $10,
            description = $11,
            items = $12::jsonb,
            recipe = $13,
            structured_ingredients = $14::jsonb,
            prep_steps = $15::jsonb,
            garnish_suggestions = $16::jsonb,
            base_volume_liters = $17,
            image = $18
          WHERE id = $19`,
          [
            spec.name,
            spec.isAlcoholic,
            spec.badge,
            spec.emoji,
            sellingPrice,
            totalCost,
            spec.servings,
            spec.servingsCount,
            costPerServingStr,
            savingsHighlight,
            spec.description,
            JSON.stringify(spec.items),
            spec.recipe,
            JSON.stringify(enrichedStructured),
            JSON.stringify(spec.prepSteps),
            JSON.stringify(spec.garnishSuggestions),
            spec.baseVolumeLiters,
            spec.image,
            spec.id,
          ]
        );
      } else {
        await db.query(
          `UPDATE public.bundles SET
            name = $1,
            is_alcoholic = $2,
            badge = $3,
            emoji = $4,
            price = $5,
            packprice = $5,
            unitprice = $5,
            cost = $6,
            servings = $7,
            servings_count = $8,
            cost_per_serving = $9,
            savings_highlight = $10,
            description = $11,
            items = $12::jsonb,
            recipe = $13,
            structured_ingredients = $14::jsonb,
            prep_steps = $15::jsonb,
            garnish_suggestions = $16::jsonb,
            base_volume_liters = $17
          WHERE id = $18`,
          [
            spec.name,
            spec.isAlcoholic,
            spec.badge,
            spec.emoji,
            sellingPrice,
            totalCost,
            spec.servings,
            spec.servingsCount,
            costPerServingStr,
            savingsHighlight,
            spec.description,
            JSON.stringify(spec.items),
            spec.recipe,
            JSON.stringify(enrichedStructured),
            JSON.stringify(spec.prepSteps),
            JSON.stringify(spec.garnishSuggestions),
            spec.baseVolumeLiters,
            spec.id,
          ]
        );
      }

      const totalMixMl = enrichedStructured.reduce((acc, i) => acc + (Number(i.baseMl) || 0), 0);
      report.push({
        Cocktail: spec.name,
        MixLiters: (totalMixMl / 1000).toFixed(2) + "L",
        DepotCost: `₦${totalCost.toLocaleString()}`,
        SellingPrice: `₦${sellingPrice.toLocaleString()}`,
        Profit: `₦${profit.toLocaleString()}`,
        Margin: marginPct,
        PerCup: costPerServingStr,
      });
    }

    console.log("\n✅ Synced all 9 flagship cocktails with real live DB costs:");
    console.table(report);
  } catch (err) {
    console.error("Sync failed:", err);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

run();
