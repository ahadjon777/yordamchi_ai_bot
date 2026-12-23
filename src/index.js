// Telegram bot (Cloudflare Worker) -> Gemini API
// Secrets: TELEGRAM_BOT_TOKEN, GEMINI_API_KEY, (ixtiyoriy) WEBHOOK_SECRET, GEMINI_MODEL

export default {
  async fetch(request, env) {
    // Brauzerdan ochilganda holat sahifasi
    if (request.method !== "POST") {
      return new Response("Bot ishlayapti", { status: 200 });
    }

    // Telegram webhook secret tekshiruvi (ixtiyoriy, lekin tavsiya etiladi)
    if (
      env.WEBHOOK_SECRET &&
      request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.WEBHOOK_SECRET
    ) {
      return new Response("Forbidden", { status: 403 });
    }

    let update;
    try {
      update = await request.json();
    } catch {
      return new Response("Bad Request", { status: 400 });
    }

    const message = update.message;
    if (!message || !message.text) {
      return new Response("OK"); // matnsiz xabarlarni e'tiborsiz qoldiramiz
    }

    const chatId = message.chat.id;
    const text = message.text.trim();

    try {
      const reply =
        text === "/start"
          ? "Salom! Xabaringizni yuboring, men uni Gemini AI ga yuboraman."
          : await askGemini(env, text);

      await sendTelegramMessage(env, chatId, reply);
    } catch (err) {
      console.error("Xatolik:", err);
      await sendTelegramMessage(env, chatId, "Xatolik yuz berdi. Keyinroq qayta urinib ko'ring.");
    }

    // Telegram faqat 200 javobini kutadi, aks holda xabarni qayta yuboradi
    return new Response("OK");
  },
};

async function askGemini(env, prompt) {
  const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  const answer = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("");

  return answer?.trim() || "Gemini bo'sh javob qaytardi.";
}

async function sendTelegramMessage(env, chatId, text) {
  const res = await fetch(
    `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: text.slice(0, 4096), // Telegram xabar limiti
      }),
    }
  );

  if (!res.ok) {
    console.error("Telegram xatosi:", res.status, await res.text());
  }
}
