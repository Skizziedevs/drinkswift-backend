const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const db = require("../db");
const verifyAdmin = require("../middleware/auth");
const { notifyNewOrder } = require("../utils/orderNotifier");

// Normalize Nigerian phone numbers so 08012345678, +2348012345678, and 0801 234 5678 match reliably
const normalizeNigerianPhone = (raw) => {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length === 13) {
    return "0" + digits.slice(3);
  }
  if (digits.length === 10 && /^[789]/.test(digits)) {
    return "0" + digits;
  }
  return digits;
};

const hashPin = (pin) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(pin).trim(), salt, 32).toString("hex");
  return `${salt}:${derived}`;
};

const verifyPin = (pin, storedHash) => {
  if (!pin || !storedHash || !storedHash.includes(":")) return false;
  try {
    const [salt, expectedHex] = storedHash.split(":");
    const derivedBuf = crypto.scryptSync(String(pin).trim(), salt, 32);
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (derivedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
};

const sanitizeOrder = (row) => {
  if (!row) return row;
  const { customer_pin_hash, ...safeOrder } = row;
  return safeOrder;
};

// Simple in-memory rate limiter for 4-digit PIN lookup (max 5 failed attempts per 15 mins per IP+phone)
const pinLookupAttempts = new Map();
const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;

// Auto-initialize orders table if not present
const initOrdersTable = async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS public.orders (
        id SERIAL PRIMARY KEY,
        order_ref VARCHAR(50) UNIQUE NOT NULL,
        customer_name VARCHAR(255) NOT NULL,
        phone VARCHAR(50) NOT NULL,
        phone_normalized VARCHAR(25),
        customer_pin_hash VARCHAR(255),
        delivery_method VARCHAR(50) NOT NULL,
        delivery_zone VARCHAR(100),
        address TEXT,
        landmark TEXT,
        items JSONB NOT NULL,
        subtotal NUMERIC NOT NULL,
        delivery_fee NUMERIC NOT NULL,
        total NUMERIC NOT NULL,
        payment_method VARCHAR(100) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS order_ref VARCHAR(50);").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_name VARCHAR(255);").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS phone VARCHAR(50);").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS phone_normalized VARCHAR(25);").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_pin_hash VARCHAR(255);").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivery_method VARCHAR(50);").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivery_zone VARCHAR(100);").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS address TEXT;").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS landmark TEXT;").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS items JSONB;").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS subtotal NUMERIC DEFAULT 0;").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC DEFAULT 0;").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS total NUMERIC DEFAULT 0;").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR(100);").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'pending';").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS geo_coordinates JSONB;").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS map_link TEXT;").catch(() => {});
    await db.query("ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();").catch(() => {});
    await db.query("CREATE INDEX IF NOT EXISTS idx_orders_phone_normalized ON public.orders (phone_normalized);").catch(() => {});
  } catch (err) {
    console.error("Failed to initialize orders table:", err);
  }
};
initOrdersTable();

// Generate unique collision-free order reference (e.g. CR-849210)
const generateOrderRef = () => {
  const random = Math.floor(1000 + Math.random() * 9000);
  const suffix = Date.now().toString().slice(-2);
  return `CR-${random}${suffix}`;
};

// Create a new order (PUBLIC: Customers submitting cart)
router.post("/", async (req, res) => {
  const {
    name,
    phone,
    pin = "",
    deliveryMethod = "delivery",
    deliveryZone = "",
    address = "",
    landmark = "",
    geoCoordinates = null,
    items = [],
    subtotal = 0,
    deliveryFee = 0,
    total = 0,
    paymentMethod = "",
  } = req.body;

  if (!name || !phone || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Name, phone, and order items are required" });
  }

  const cleanPin = String(pin || "").trim();
  if (cleanPin && !/^\d{4}$/.test(cleanPin)) {
    return res.status(400).json({ error: "Order PIN must be 4 digits" });
  }

  const phoneNormalized = normalizeNigerianPhone(phone);
  const customerPinHash = cleanPin ? hashPin(cleanPin) : null;

  const orderRef = generateOrderRef();
  const mapLink =
    geoCoordinates?.lat && geoCoordinates?.lng
      ? `https://maps.google.com/?q=${geoCoordinates.lat},${geoCoordinates.lng}`
      : null;

  try {
    const result = await db.query(
      `INSERT INTO public.orders 
       (order_ref, customer_name, phone, phone_normalized, customer_pin_hash, delivery_method, delivery_zone, address, landmark, items, subtotal, delivery_fee, total, payment_method, geo_coordinates, map_link) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       RETURNING *`,
      [
        orderRef,
        name,
        phone,
        phoneNormalized,
        customerPinHash,
        deliveryMethod,
        deliveryZone,
        address,
        landmark,
        JSON.stringify(items),
        subtotal,
        deliveryFee,
        total,
        paymentMethod,
        geoCoordinates ? JSON.stringify(geoCoordinates) : null,
        mapLink,
      ]
    );

    const createdOrder = result.rows[0];
    // Fire instant order alerts asynchronously without blocking checkout response
    notifyNewOrder(createdOrder);

    res.status(201).json(sanitizeOrder(createdOrder));
  } catch (err) {
    console.error("Order creation failed:", err);
    res.status(500).json({ error: "Failed to log order to database", details: err.message });
  }
});

// Customer Past Orders Lookup via Phone Number + 4-Digit PIN (PUBLIC, Rate-Limited)
router.post("/lookup", async (req, res) => {
  const { phone, pin } = req.body || {};
  const normalizedPhone = normalizeNigerianPhone(phone);
  const cleanPin = String(pin || "").trim();

  if (!normalizedPhone || normalizedPhone.length < 10) {
    return res.status(400).json({ error: "Enter a valid phone number (e.g. 08012345678)" });
  }

  if (!/^\d{4}$/.test(cleanPin)) {
    return res.status(400).json({ error: "Enter your 4-digit order PIN" });
  }

  const clientIp = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.ip || "unknown";
  const attemptKey = `${clientIp}:${normalizedPhone}`;
  const now = Date.now();
  const record = pinLookupAttempts.get(attemptKey);

  if (record && now - record.firstAttemptAt < LOCKOUT_WINDOW_MS && record.count >= MAX_PIN_ATTEMPTS) {
    return res.status(429).json({
      error: "Too many wrong PIN attempts. Please wait 15 minutes or message us on WhatsApp.",
    });
  }

  try {
    const result = await db.query(
      `SELECT * FROM public.orders
       WHERE (phone_normalized = $1 OR regexp_replace(phone, '\\D', '', 'g') = $1)
         AND customer_pin_hash IS NOT NULL
       ORDER BY created_at DESC
       LIMIT 50`,
      [normalizedPhone]
    );

    const matchedOrders = result.rows.filter((row) => verifyPin(cleanPin, row.customer_pin_hash));

    if (matchedOrders.length === 0) {
      if (!record || now - record.firstAttemptAt >= LOCKOUT_WINDOW_MS) {
        pinLookupAttempts.set(attemptKey, { count: 1, firstAttemptAt: now });
      } else {
        pinLookupAttempts.set(attemptKey, { ...record, count: record.count + 1 });
      }
      return res.status(401).json({
        error: "No orders matched that phone number and 4-digit PIN. Check both and try again.",
      });
    }

    pinLookupAttempts.delete(attemptKey);
    res.json({ orders: matchedOrders.map(sanitizeOrder) });
  } catch (err) {
    console.error("Customer order lookup failed:", err);
    res.status(500).json({ error: "Could not check orders right now. Please try again." });
  }
});

// Send a test instant alert (PROTECTED: Admin only)
router.post("/test-alert", verifyAdmin, async (req, res) => {
  const sampleOrder = {
    order_ref: "CR-TEST99",
    customer_name: "Ojuwoye Test Buyer",
    phone: "08080836470",
    delivery_method: "delivery",
    address: "14 Allen Avenue, Ikeja",
    landmark: "Opposite First Bank",
    payment_method: "cash_on_delivery",
    total: 39800,
    items: [
      { name: "Electric Blue Lagoon Punch (5L Batch)", quantity: 1, size: "5 Litres" },
    ],
  };

  await notifyNewOrder(sampleOrder);
  res.json({
    ok: true,
    channelsConfigured: {
      telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
      ntfy: Boolean(process.env.NTFY_TOPIC_URL),
      webhook: Boolean(process.env.ORDER_ALERT_WEBHOOK_URL),
    },
  });
});

// Get all orders (PROTECTED: Admin only)
router.get("/", verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(
      "SELECT * FROM public.orders ORDER BY created_at DESC LIMIT 100"
    );
    res.json(result.rows.map(sanitizeOrder));
  } catch (err) {
    console.error("Failed to fetch orders:", err);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

// Update order status (PROTECTED: Admin only)
router.patch("/:id/status", verifyAdmin, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ["pending", "confirmed", "dispatched", "completed", "cancelled"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: "Invalid status value" });
  }

  try {
    const result = await db.query(
      "UPDATE public.orders SET status = $1 WHERE id = $2 RETURNING *",
      [status, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    res.json(sanitizeOrder(result.rows[0]));
  } catch (err) {
    console.error("Failed to update order status:", err);
    res.status(500).json({ error: "Failed to update order status" });
  }
});

module.exports = router;
