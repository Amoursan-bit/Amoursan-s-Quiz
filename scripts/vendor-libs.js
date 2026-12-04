/* Télécharge les bibliothèques externes dans vendor/ pour les servir depuis ton propre site.
   À lancer une fois, avec Internet : node scripts/vendor-libs.js
   Les fichiers sont ensuite chargés en priorité (voir boot.js et readPdfText), le CDN restant en secours. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');

const SUPABASE = '2.81.1', PDFJS = '4.10.38';
const files = [
  [`https://cdn.jsdelivr.net/npm/@supabase/supabase-js@${SUPABASE}/dist/umd/supabase.js`, 'vendor/supabase.js'],
  [`https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS}/build/pdf.mjs`, 'vendor/pdfjs/pdf.mjs'],
  [`https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS}/build/pdf.worker.min.mjs`, 'vendor/pdfjs/pdf.worker.min.mjs']
];

(async () => {
  for (const [url, rel] of files) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const dest = path.join(root, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, buf);
    const sri = 'sha384-' + crypto.createHash('sha384').update(buf).digest('base64');
    console.log(`${rel}  ${(buf.length / 1024).toFixed(0)} Ko  ${sri}`);
  }
  console.log('\nTerminé. Valide et publie le dossier vendor/ avec le reste du site.');
})().catch(e => { console.error('Échec :', e.message); process.exit(1); });
