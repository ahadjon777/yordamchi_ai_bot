# Yordamchi AI bot

Telegram bot: xabarlarni Gemini API ga yuboradi va javobni qaytaradi. Cloudflare Workers da ishlaydi.

## Talablar

- Node.js 18 yoki yangiroq
- Cloudflare hisobi
- Telegram bot tokeni (@BotFather orqali)
- Gemini API kaliti (Google AI Studio orqali)

## 1. Loyihani yuklab olish

```bash
git clone https://github.com/ahadjon777/yordamchi_ai_bot.git
cd yordamchi_ai_bot
npm install -g wrangler
npx wrangler login
```

`wrangler login` brauzer orqali Cloudflare hisobingizga kirishni so'raydi.

## 2. Maxfiy kalitlarni sozlash

Kalitlarni kodga yozmang. Ularni Cloudflare secret sifatida saqlang:

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN   # @BotFather bergan token
npx wrangler secret put GEMINI_API_KEY       # Google AI Studio kaliti
npx wrangler secret put WEBHOOK_SECRET       # ixtiyoriy: istalgan tasodifiy satr
```

Ixtiyoriy o'zgaruvchi: `GEMINI_MODEL` (standart: `gemini-3.5-flash-lite`). Uni `wrangler.toml` ichida `[vars]` bo'limida yoki `wrangler secret put GEMINI_MODEL` orqali berish mumkin.

## 3. Deploy qilish

```bash
npx wrangler deploy
```

Muvaffaqiyatli deploy'dan keyin konsolda `https://yordamchi-ai-bot.<subdomain>.workers.dev` ko'rinishidagi manzil chiqadi. Brauzerda shu manzilni ochsangiz "Bot ishlayapti" yozuvi chiqishi kerak.

## 4. Telegram webhook'ni ulash

Deploy manzilini `<WORKER_URL>` o'rniga qo'yib, quyidagi so'rovni yuboring:

```bash
curl "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook?url=<WORKER_URL>&secret_token=<WEBHOOK_SECRET>"
```

`secret_token` ni faqat `WEBHOOK_SECRET` berilgan bo'lsa qo'shing. Javob `{"ok":true,...}` bo'lishi kerak.

## 5. Tekshirish

1. Telegramda botingizga `/start` yuboring. Salomlashish javobi kelishi kerak.
2. Istalgan savol yuboring. Gemini javobi kelishi kerak.
3. Javob kelmasa, loglarni kuzating:

```bash
npx wrangler tail
```

## Mahalliy ishga tushirish (ixtiyoriy)

Kodni Cloudflare'ga yubormasdan sinash uchun:

1. Loyiha papkasida `.dev.vars` faylini yarating:
   ```
   TELEGRAM_BOT_TOKEN=...
   GEMINI_API_KEY=...
   ```
2. Ishga tushiring: `npx wrangler dev`
3. Telegram webhook mahalliy serverga ishlamaydi, shuning uchun bu usul faqat kodni tekshirish uchun qulay. To'liq sinov uchun deploy qiling.

`.dev.vars` fayli `.gitignore` ga kiritilgan, u repoga tushmaydi.

## Muammolar

| Belgi | Sabab va yechim |
|---|---|
| Bot javob bermaydi | Webhook ulanmagan. 4-qadamni qayta bajaring va `getWebhookInfo` bilan tekshiring. |
| "Xatolik yuz berdi" xabari | `npx wrangler tail` loglarini ko'ring. Ko'pincha `GEMINI_API_KEY` noto'g'ri yoki model nomi eskirgan. |
| `Gemini 404` | `GEMINI_MODEL` nomi noto'g'ri. Joriy model nomlarini Google AI Studio dan tekshiring. |
| `Forbidden` (403) | `WEBHOOK_SECRET` va `secret_token` bir xil emas. Webhook'ni shu secret bilan qayta o'rnating. |

## Tuzilishi

```
src/index.js      bot kodi (Telegram → Gemini → Telegram)
wrangler.toml     Cloudflare Worker sozlamalari
.gitignore        maxfiy va vaqtinchalik fayllar
```
