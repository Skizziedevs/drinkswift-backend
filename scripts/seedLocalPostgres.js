const { Pool } = require('pg');

const localPool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'drinkswift_db',
  password: 'king1111',
  port: 5432
});

const ALL_PRODUCTS = [
  { id: 1, name: "Coca-Cola", category: "Soft Drinks", subcategory: "Soda", unitprice: 500, packprice: 5800, packsize: 12, size: "50cl PET", image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=600&auto=format&fit=crop", emoji: "🥤" },
  { id: 2, name: "Pepsi", category: "Soft Drinks", subcategory: "Soft Drink", unitprice: 500, packprice: 5800, packsize: 12, size: "50cl PET", image: "https://images.unsplash.com/photo-1546171753-97d7676e4602?q=80&w=600&auto=format&fit=crop", emoji: "🥤" },
  { id: 3, name: "Maltina", category: "Soft Drinks", subcategory: "Malt", unitprice: 300, packprice: 12000, packsize: 24, size: "33cl Can", image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=600&auto=format&fit=crop", emoji: "🥤" },
  { id: 4, name: "Fearless Energy", category: "Energy", subcategory: "Energy Drink", unitprice: 550, packprice: 4500, packsize: 12, size: "50cl PET", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "⚡" },
  { id: 5, name: "Seamans schnapps", category: "Alcoholic Drink", subcategory: "Schnapps", unitprice: 3200, packprice: 37900, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🥃" },
  { id: 6, name: "Lords Dry Gin", category: "Alcoholic Drink", subcategory: "Gin", unitprice: 3200, packprice: 37800, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🍸" },
  { id: 7, name: "Baron Romero", category: "Alcoholic Drink", subcategory: "Wine", unitprice: 3900, packprice: 22500, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 8, name: "4th Street", category: "Alcoholic Drink", subcategory: "Wine", unitprice: 4000, packprice: 23600, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 9, name: "Imperial Blue", category: "Alcoholic Drink", subcategory: "Whiskey", unitprice: 5000, packprice: 57000, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🥃" },
  { id: 10, name: "Best Whiskey", category: "Alcoholic Drink", subcategory: "Whiskey", unitprice: 3800, packprice: 22300, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🥃" },
  { id: 11, name: "William Lawson's", category: "Alcoholic Drink", subcategory: "Whiskey", unitprice: 5800, packprice: 34200, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🥃" },
  { id: 12, name: "All seasons", category: "Alcoholic Drink", subcategory: "Whiskey", unitprice: 5000, packprice: 59200, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🥃" },
  { id: 13, name: "Alomo Ghana", category: "Alcoholic Drink", subcategory: "Bitters", unitprice: 5000, packprice: 59000, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "🌿" },
  { id: 14, name: "Origin Bitters", category: "Alcoholic Drink", subcategory: "Bitters", unitprice: 3300, packprice: 19600, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "🌿" },
  { id: 15, name: "Action Bitters", category: "Alcoholic Drink", subcategory: "Bitters", unitprice: 3000, packprice: 35500, packsize: 12, size: "75cl Bitters", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "🌿" },
  { id: 16, name: "Coca-Cola (Big)", category: "Soft Drinks", subcategory: "Soda", unitprice: 1000, packprice: 11500, packsize: 12, size: "1L PET", image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=600&auto=format&fit=crop", emoji: "🥤" },
  { id: 17, name: "Maltina (plastic)", category: "Soft Drinks", subcategory: "Malt", unitprice: 500, packprice: 5500, packsize: 12, size: "50cl PET", image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=600&auto=format&fit=crop", emoji: "🥤" },
  { id: 18, name: "818 Reposado", category: "Spirits", subcategory: "Tequila", unitprice: 108000, packprice: 640000, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🌵" },
  { id: 19, name: "Baileys Irish Cream", category: "Alcoholic Drink", subcategory: "Cream Liqueur", unitprice: 21000, packprice: 122000, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?q=80&w=600&auto=format&fit=crop", emoji: "🥛" },
  { id: 20, name: "Eva Red Grape wine", category: "Wine", subcategory: "Wine", unitprice: 5000, packprice: 29400, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 21, name: "Cape More", category: "Wine", subcategory: "Wine", unitprice: 3750, packprice: 22000, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 22, name: "Ivory Cream Coffee cream", category: "Alcoholic Drink", subcategory: "Cream Liqueur", unitprice: 6500, packprice: 38400, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?q=80&w=600&auto=format&fit=crop", emoji: "🥛" },
  { id: 23, name: "Eagle schnapps", category: "Alcoholic Drink", subcategory: "Schnapps", unitprice: 3200, packprice: 37600, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🥃" },
  { id: 24, name: "Saint Laurent Red Grape wine", category: "Wine", subcategory: "Wine", unitprice: 3200, packprice: 18000, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 25, name: "Chivita Exotic", category: "Juice", subcategory: "Juice", unitprice: 1600, packprice: 15600, packsize: 10, size: "1L", image: "https://images.unsplash.com/photo-1546171753-97d7676e4602?q=80&w=600&auto=format&fit=crop", emoji: "🧃" },
  { id: 26, name: "Bardinet Grenadine Cocktail Syrup", category: "Syrup", subcategory: "Mixer", unitprice: 11200, packprice: 64000, packsize: 6, size: "1 Liter", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "🍓" },
  { id: 27, name: "Bardinet Grenadine Cocktail Syrup (MINT)", category: "Syrup", subcategory: "Mixer", unitprice: 11200, packprice: 64000, packsize: 6, size: "1 Liter", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "🌿" },
  { id: 28, name: "Absolut Vodka", category: "Spirits", subcategory: "Vodka", unitprice: 22000, packprice: 125000, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🍸" },
  { id: 29, name: "Captain jack", category: "Spirits", subcategory: "Cafe Rhum", unitprice: 3500, packprice: 20600, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?q=80&w=600&auto=format&fit=crop", emoji: "🥃" },
  { id: 30, name: "Bull Rhum", category: "Spirits", subcategory: "Dark Rhum", unitprice: 4500, packprice: 24000, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?q=80&w=600&auto=format&fit=crop", emoji: "🥃" },
  { id: 31, name: "Calypso", category: "Spirits", subcategory: "Liqueur", unitprice: 4500, packprice: 42000, packsize: 10, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🥥" },
  { id: 32, name: "Hollandia Yoghurt", category: "Yoghurt", subcategory: "Yoghurt", unitprice: 1650, packprice: 16300, packsize: 10, size: "1 Liter", image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?q=80&w=600&auto=format&fit=crop", emoji: "🥛" },
  { id: 33, name: "Veleta Red Grape Wine", category: "Wine", subcategory: "Wine", unitprice: 3200, packprice: 35000, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 34, name: "Apperito Bitters", category: "Alcoholic Drink", subcategory: "Bitters", unitprice: 3600, packprice: 40500, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "🌿" },
  { id: 35, name: "Big Ben Chocolate Vodka", category: "Spirits", subcategory: "Vodka", unitprice: 3500, packprice: 20000, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?q=80&w=600&auto=format&fit=crop", emoji: "🍫" },
  { id: 37, name: "Blue Curacao", category: "Syrup", subcategory: "Syrup", unitprice: 12000, packprice: 65000, packsize: 6, size: "1L", image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?q=80&w=600&auto=format&fit=crop", emoji: "🍸" },
  { id: 38, name: "Dudu Yoghurt (Green)", category: "Yoghurt", subcategory: "Yoghurt", unitprice: 800, packprice: 7500, packsize: 10, size: "50cl", image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?q=80&w=600&auto=format&fit=crop", emoji: "🥛" },
  { id: 39, name: "5alive pulpy orange", category: "Juice", subcategory: "Juice", unitprice: 1200, packprice: 6700, packsize: 6, size: "78cl", image: "https://images.unsplash.com/photo-1546171753-97d7676e4602?q=80&w=600&auto=format&fit=crop", emoji: "🍊" },
  { id: 40, name: "Jameson Irish Whiskey", category: "Alcoholic Drink", subcategory: "Whiskey", unitprice: 24500, packprice: 270000, packsize: 12, size: "75cl Blended Whiskey", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🥃" },
  { id: 41, name: "Schweppes Indian Tonic Water", category: "Soft Drinks", subcategory: "Mixers", unitprice: 600, packprice: 13000, packsize: 24, size: "33cl Can", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "🥤" },
  { id: 42, name: "Schweppes Soda Water", category: "Soft Drinks", subcategory: "Mixers", unitprice: 600, packprice: 13000, packsize: 24, size: "33cl Can", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "🥤" },
  { id: 43, name: "Schweppes Bitter Lemon", category: "Soft Drinks", subcategory: "Mixers", unitprice: 600, packprice: 13000, packsize: 24, size: "33cl Can", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "🍋" },
  { id: 44, name: "Sprite", category: "Soft Drinks", subcategory: "Soda", unitprice: 500, packprice: 5800, packsize: 12, size: "50cl PET", image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=600&auto=format&fit=crop", emoji: "🍋" },
  { id: 45, name: "Fanta Orange", category: "Soft Drinks", subcategory: "Soda", unitprice: 500, packprice: 5800, packsize: 12, size: "50cl PET", image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=600&auto=format&fit=crop", emoji: "🍊" },
  { id: 46, name: "STUTE Cranberry Juice", category: "Juice", subcategory: "Cocktail Mixer", unitprice: 7000, packprice: 69000, packsize: 10, size: "1.5 Liters", image: "https://images.unsplash.com/photo-1536935338788-846bb9981813?q=80&w=600&auto=format&fit=crop", emoji: "🍒" },
  { id: 47, name: "Sierra Tequila Silver (Blanco)", category: "Spirits", subcategory: "Tequila", unitprice: 15000, packprice: 162000, packsize: 12, size: "70cl Tequila", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🌵" },
  { id: 49, name: "Smirnoff No. 21 Vodka", category: "Spirits", subcategory: "Vodka", unitprice: 5800, packprice: 62000, packsize: 12, size: "75cl Vodka", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🍸" },
  { id: 50, name: "Bardinet Triple Sec Curacao", category: "Spirits", subcategory: "Liqueur", unitprice: 9500, packprice: 54000, packsize: 6, size: "70cl Liqueur", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "🍊" },
  { id: 51, name: "Angostura Aromatic Bitters", category: "Alcoholic Drink", subcategory: "Cocktail Bitters", unitprice: 36500, packprice: 410000, packsize: 12, size: "20cl Bitters", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "🌿" },
  { id: 52, name: "Budweiser", category: "Beer", subcategory: "Beer", unitprice: 900, packprice: 19000, packsize: 24, size: "60cl Bottle", image: "https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?q=80&w=600&auto=format&fit=crop", emoji: "🍺" },
  { id: 53, name: "Gordon’s London Dry Gin", category: "Spirit", subcategory: "Gin", unitprice: 3500, packprice: 40000, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🍸" },
  { id: 54, name: "Gordon’s London Pink Berry Gin", category: "Spirit", subcategory: "Gin", unitprice: 3500, packprice: 40000, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1556881286-fc6915169721?q=80&w=600&auto=format&fit=crop", emoji: "🍓" },
  { id: 55, name: "Gordon’s London Sunset Orange Gin", category: "Spirit", subcategory: "Gin", unitprice: 3500, packprice: 40000, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1536935338788-846bb9981813?q=80&w=600&auto=format&fit=crop", emoji: "🍊" },
  { id: 56, name: "Smirnoff Ice", category: "Spirit-mixed", subcategory: "Spirit-mixed drink", unitprice: 1100, packprice: 24000, packsize: 24, size: "33cl Bottle", image: "https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?q=80&w=600&auto=format&fit=crop", emoji: "🍺" },
  { id: 57, name: "Trophy Premium Lager", category: "Beer", subcategory: "Beer", unitprice: 800, packprice: 16000, packsize: 24, size: "60cl Bottle", image: "https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?q=80&w=600&auto=format&fit=crop", emoji: "🍺" },
  { id: 58, name: "Ballantines Fine Scotch Whisky", category: "Spirits", subcategory: "Whiskey", unitprice: 11000, packprice: 120000, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🥃" },
  { id: 59, name: "Joven Capel Rose", category: "Wine", subcategory: "Wine", unitprice: 4000, packprice: 23000, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 60, name: "Chamdor", category: "Wine", subcategory: "Wine", unitprice: 5000, packprice: 29200, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 61, name: "Bullet", category: "Spirit-mixed", subcategory: "Spirit-mixed drink", unitprice: 1200, packprice: 27000, packsize: 24, size: "33cl Can", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "⚡" },
  { id: 62, name: "Malta Guinness", category: "Soft Drink", subcategory: "Malt", unitprice: 600, packprice: 13000, packsize: 24, size: "33cl Can", image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=600&auto=format&fit=crop", emoji: "🥤" },
  { id: 63, name: "Desperado", category: "Beer", subcategory: "Beer", unitprice: 1100, packprice: 24000, packsize: 24, size: "33cl Bottle", image: "https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?q=80&w=600&auto=format&fit=crop", emoji: "🍺" },
  { id: 64, name: "Original Sweet Herb Mixed drink", category: "Spirit-mixed", subcategory: "Spirit-mixed drink", unitprice: 800, packprice: 17000, packsize: 24, size: "33cl Bottle", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "🌿" },
  { id: 65, name: "8pm Whiskey", category: "Spirits", subcategory: "Whiskey", unitprice: 6300, packprice: 73000, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?q=80&w=600&auto=format&fit=crop", emoji: "🥃" },
  { id: 66, name: "Guinness Stout", category: "Alcoholic Drink", subcategory: "Stout", unitprice: 1200, packprice: 27000, packsize: 24, size: "60cl Bottle", image: "https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?q=80&w=600&auto=format&fit=crop", emoji: "🍺" },
  { id: 67, name: "Four Cousins Sweet Red", category: "Wine", subcategory: "Wine", unitprice: 6500, packprice: 38000, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 68, name: "Veleta Red Grape Wine", category: "Wine", subcategory: "Wine", unitprice: 2000, packprice: 23000, packsize: 12, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 69, name: "Predator Energy Drink", category: "Energy", subcategory: "Energy Drink", unitprice: 500, packprice: 5000, packsize: 12, size: "50cl PET", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "⚡" },
  { id: 70, name: "Heineken", category: "Beer", subcategory: "Beer", unitprice: 1000, packprice: 23000, packsize: 24, size: "60cl Bottle", image: "https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?q=80&w=600&auto=format&fit=crop", emoji: "🍺" },
  { id: 71, name: "Toma", category: "Wine", subcategory: "Wine", unitprice: 3500, packprice: 20000, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 72, name: "Viju chocolate", category: "Soft Drink", subcategory: "Yoghurt", unitprice: 600, packprice: 11500, packsize: 20, size: "50cl", image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?q=80&w=600&auto=format&fit=crop", emoji: "🥛" },
  { id: 73, name: "Viju Wheat", category: "Soft Drink", subcategory: "Yoghurt", unitprice: 600, packprice: 12000, packsize: 20, size: "50cl", image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?q=80&w=600&auto=format&fit=crop", emoji: "🥛" },
  { id: 74, name: "Lucozade Energy", category: "Energy Drink", subcategory: "Energy", unitprice: 3000, packprice: 17500, packsize: 6, size: "1L PET", image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=600&auto=format&fit=crop", emoji: "⚡" },
  { id: 75, name: "Ribena", category: "Juice", subcategory: "Juice", unitprice: 6000, packprice: 35400, packsize: 6, size: "1L", image: "https://images.unsplash.com/photo-1546171753-97d7676e4602?q=80&w=600&auto=format&fit=crop", emoji: "🧃" },
  { id: 76, name: "Dudu Mixed Fruit Milk Drink", category: "Yoghurt", subcategory: "Yoghurt", unitprice: 700, packprice: 6500, packsize: 10, size: "50cl", image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?q=80&w=600&auto=format&fit=crop", emoji: "🥛" },
  { id: 77, name: "5alive Berry Blast", category: "Juice", subcategory: "Juice", unitprice: 1300, packprice: 7500, packsize: 6, size: "85cl", image: "https://images.unsplash.com/photo-1546171753-97d7676e4602?q=80&w=600&auto=format&fit=crop", emoji: "🫐" },
  { id: 78, name: "Carlo Rossi Sweet Red", category: "Alcoholic Drink", subcategory: "Wine", unitprice: 8000, packprice: 46800, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 79, name: "Leòn De Sol Sweet Rose Sangaria", category: "Alcoholic Drink", subcategory: "Wine", unitprice: 4500, packprice: 26000, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" },
  { id: 80, name: "Leòn De Sol Sweet White Sangaria", category: "Alcoholic Drink", subcategory: "Wine", unitprice: 4500, packprice: 26000, packsize: 6, size: "75cl", image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=600&auto=format&fit=crop", emoji: "🍷" }
];

const COCKTAILS = require('./sync8Cocktails.js');

async function seedLocal() {
  console.log('Seeding Local PostgreSQL database (drinkswift_db)...');

  // 1. Create products table
  await localPool.query(`
    CREATE TABLE IF NOT EXISTS public.products (
      id INT PRIMARY KEY,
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

  // Upsert all products
  for (const p of ALL_PRODUCTS) {
    await localPool.query(`
      INSERT INTO public.products (id, name, category, subcategory, packprice, unitprice, packsize, size, image, emoji, in_stock)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true)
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
        in_stock = true;
    `, [p.id, p.name, p.category, p.subcategory, p.packprice, p.unitprice, p.packsize, p.size, p.image, p.emoji]);
  }
  console.log(`✓ Inserted ${ALL_PRODUCTS.length} products into local database.`);

  // 2. Create bundles table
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

  // 3. Create orders table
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

  console.log('✓ Tables initialized. Now running sync8Cocktails for local DB...');
}

seedLocal()
  .then(() => {
    console.log('Local PostgreSQL seed complete!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
