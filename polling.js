// Kompyuterda ishlaydigan versiya (long polling). Cloudflare shart emas.
// Kerak: Node.js 20.6+ va .env faylida TELEGRAM_BOT_TOKEN, GEMINI_API_KEY (ixtiyoriy: GEMINI_MODEL)

const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

if (!TELEGRAM_TOKEN || !GEMINI_API_KEY) {
  console.error("TELEGRAM_BOT_TOKEN va GEMINI_API_KEY .env faylida bo'lishi kerak.");
  process.exit(1);
}

const TG = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`;

async function main() {
  // Eski webhook bo'lsa, polling ishlamaydi, shuning uchun o'chiramiz
  await fetch(`${TG}/deleteWebhook`);
  console.log("Bot ishga tushdi. Xabarlar kutilmoqda...");

  let offset = 0;

  while (true) {
    try {
      const res = await fetch(`${TG}/getUpdates?timeout=30&offset=${offset}`);
      const data = await res.json();

      if (!data.ok) {
        throw new Error(JSON.stringify(data));
      }

      for (const update of data.result) {
        offset = update.update_id + 1;
        await handleUpdate(update);
      }
    } catch (err) {
      console.error("Polling xatosi:", err.message);
      await sleep(3000); // tarmoq uzilsa, qisqa kutib qayta urinamiz
    }
  }
}

async function handleUpdate(update) {
  const message = update.message;
  if (!message || !message.text) return;

  const chatId = message.chat.id;
  const text = message.text.trim();

  try {
    const reply =
      text === "/start"
        ? "Salom! Xabaringizni yuboring, men uni Gemini AI ga yuboraman."
        : await askGemini(text);

    await sendTelegramMessage(chatId, reply);
  } catch (err) {
    console.error("Xatolik:", err.message);
    await sendTelegramMessage(chatId, "Xatolik yuz berdi. Keyinroq qayta urinib ko'ring.");
  }
}

async function askGemini(prompt) {
  const MAX_ATTEMPTS = 4;
  let res;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
        }),
      }
    );

    // 503 (yuqori talab) va 429 (limit) vaqtinchalik: kutib qayta urinamiz
    const retryable = res.status === 503 || res.status === 429;
    if (!retryable || attempt === MAX_ATTEMPTS) break;

    console.warn(`Gemini ${res.status}, ${attempt}-urinish. Qayta urinilmoqda...`);
    await sleep(2000 * attempt);
  }

  if (!res.ok) {
    throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  const answer = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("");

  return answer?.trim() || "Gemini bo'sh javob qaytardi.";
}

async function sendTelegramMessage(chatId, text) {
  const res = await fetch(`${TG}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: text.slice(0, 4096) }),
  });

  if (!res.ok) {
    console.error("Telegram xatosi:", res.status, await res.text());
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

main();
