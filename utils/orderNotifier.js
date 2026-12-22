/**
 * Instant Order Alert Dispatcher
 * Fires non-blocking notifications to configured channels (Telegram, ntfy.sh, Webhook)
 * whenever a new customer order is saved to PostgreSQL.
 */

const formatNaira = (amount) => `₦${Number(amount || 0).toLocaleString()}`;

const formatOrderAlertText = (order) => {
  const items = Array.isArray(order.items)
    ? order.items
    : typeof order.items === "string"
    ? JSON.parse(order.items)
    : [];

  const itemsList = items
    .map((item) => `• ${item.quantity}x ${item.name}${item.size ? ` (${item.size})` : ""}`)
    .join("\n");

  const deliveryLine =
    order.delivery_method === "pickup"
      ? "🏬 Self-Pickup at Shop 42, Ojuwoye Market"
      : `🚚 Delivery: ${order.address || "No address"}${
          order.landmark ? ` (Landmark: ${order.landmark})` : ""
        }`;

  const mapLine = order.map_link ? `\n📍 Map Pin: ${order.map_link}` : "";

  const cleanPhone = String(order.phone || "").replace(/\D/g, "");
  const waPhone = cleanPhone.startsWith("0") ? `234${cleanPhone.slice(1)}` : cleanPhone;

  return [
    `🚨 NEW CRATES.NG ORDER: ${order.order_ref}`,
    `💰 Total: ${formatNaira(order.total)}`,
    `💳 Payment: ${order.payment_method || "N/A"}`,
    ``,
    `👤 Customer: ${order.customer_name}`,
    `📞 Phone: ${order.phone}${waPhone ? ` (https://wa.me/${waPhone})` : ""}`,
    deliveryLine + mapLine,
    ``,
    `📦 Items:`,
    itemsList,
  ].join("\n");
};

const sendTelegramAlert = async (message) => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return { channel: "telegram", skipped: true };

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: message,
      disable_web_page_preview: true,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Telegram API ${res.status}: ${errText}`);
  }
  return { channel: "telegram", ok: true };
};

const sendNtfyAlert = async (order, message) => {
  const ntfyUrl = process.env.NTFY_TOPIC_URL;
  if (!ntfyUrl) return { channel: "ntfy", skipped: true };

  const res = await fetch(ntfyUrl, {
    method: "POST",
    headers: {
      Title: `New Order ${order.order_ref} - ${formatNaira(order.total)}`,
      Priority: "high",
      Tags: "moneybag,cocktail",
    },
    body: message,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ntfy ${res.status}: ${errText}`);
  }
  return { channel: "ntfy", ok: true };
};

const sendWebhookAlert = async (order, message) => {
  const webhookUrl = process.env.ORDER_ALERT_WEBHOOK_URL;
  if (!webhookUrl) return { channel: "webhook", skipped: true };

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: message,
      text: message,
      order,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Webhook ${res.status}: ${errText}`);
  }
  return { channel: "webhook", ok: true };
};

const notifyNewOrder = async (order) => {
  try {
    const message = formatOrderAlertText(order);
    console.log(`\n🔔 [ORDER ALERT] ${order.order_ref} | ${order.customer_name} | ${formatNaira(order.total)}`);

    const results = await Promise.allSettled([
      sendTelegramAlert(message),
      sendNtfyAlert(order, message),
      sendWebhookAlert(order, message),
    ]);

    results.forEach((result) => {
      if (result.status === "rejected") {
        console.error("⚠️ Order alert channel failed:", result.reason?.message || result.reason);
      } else if (result.value && !result.value.skipped) {
        console.log(`✅ Order alert sent via ${result.value.channel}`);
      }
    });
  } catch (err) {
    console.error("⚠️ Unexpected order notifier error:", err);
  }
};

module.exports = { notifyNewOrder, formatOrderAlertText };
