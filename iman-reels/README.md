# ريلز صيدلية الإيمان

## صناعة ريل جديد
1. اكتب الفكرة لـ Claude، فيكتب سكربتاً في `scripts/<اسم>.json` (انظر `scripts/hours.json` كمثال).
2. شغّل:
   ```bash
   npm run reel -- scripts/<اسم>.json
   ```
3. الناتج في `output/`: الفيديو، وصورة الغلاف، ونص السكربت.

## حقول المشهد
- `layout`: ‏`hook` (افتتاحية) أو `statement` (عبارة) أو `hours` (ساعة الدوام) أو `cta` (دعوة وعنوان) أو `media` (لقطة).
- `bg`: ‏`burgundy` أو `cream` أو `gray`.
- `say`: ما يُنطق. يمكن كتابته بإملاء صوتي عراقي.
- `caption`: ما يظهر في الترجمة. اختياري، ويجب أن يكون **بنفس عدد كلمات** `say`.
- `title` و `highlight` و `subtitle`: نصوص الشاشة. سطر جديد في العنوان بـ `\n`.
- `media`: صورة أو فيديو داخل `assets/`، مثل `clips/x.mp4`. تُلوَّن تلقائياً بالعنابي/الكريمي.

## الإعدادات العامة
الصوت والعنوان والرقم والدوام ومدة الخاتمة في `brand.json`. الألوان في `src/theme.ts` (ثلاثة فقط).

## ريل الطفل يركض بالصيدلية
- صور الطفل في `assets/kid/` و `public/kid/`.
- فيديو الصيدلية الأصلي **غير محفوظ في المستودع**. ضعه في `public/kid/pharmacy.mp4`، ثم شغّل:
  ```bash
  python3 tools/tts.py scripts/kid-run.json public/build/kid-run
  node tools/make-kid.mjs
  ```

## التثبيت أول مرة
```bash
npm install
pip install edge-tts
```
