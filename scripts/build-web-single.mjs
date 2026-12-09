// Gera um único index.html autocontido (JS, fonte de ícones e imagens embutidos)
// a partir de `npx expo export --platform web`. Útil para hospedar o app como uma
// página só, sem servidor nem caminhos absolutos.
//
// Uso: npx expo export --platform web && node scripts/build-web-single.mjs
// Saída: dist-single/index.html

import fs from 'node:fs';
import path from 'node:path';

const DIST = 'dist';
const OUT_DIR = 'dist-single';
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2' };

let html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

// 1. Junta os scripts do bundle.
const srcs = [...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)].map((m) => m[1]);
if (srcs.length === 0) throw new Error('Nenhum <script src> encontrado em dist/index.html');
let js = srcs.map((s) => fs.readFileSync(path.join(DIST, s), 'utf8')).join('\n');
if (/import\(|loadBundleAsync/.test(js) && js.includes('/_expo/static/js/web/')) {
  console.warn('Aviso: o bundle parece carregar partes sob demanda. Use asyncRoutes: false no plugin expo-router.');
}

// 2. Troca "/assets/..." por data: URIs.
let inlined = 0;
js = js.replace(/"\/assets\/([^"]+)"/g, (whole, rel) => {
  const file = path.join(DIST, 'assets', rel);
  const mime = MIME[path.extname(rel).toLowerCase()];
  if (!mime || !fs.existsSync(file)) return whole;
  inlined++;
  return JSON.stringify(`data:${mime};base64,${fs.readFileSync(file).toString('base64')}`);
});

// 3. Monta o HTML.
js = js.replace(/<\/script/gi, '<\\/script');
html = html
  .replace(/<script src="[^"]+" defer><\/script>/g, '')
  .replace(/<link rel="icon"[^>]*>/, '')
  .replace('<html lang="en">', '<html lang="pt-BR">')
  .replace(
    '</title>',
    `</title>
    <meta name="claude:search" content="FitQuest é um app de treino gamificado, estilo RPG, para montar a semana de treinos de musculação, calistenia, corrida, ciclismo e natação. Você ganha XP, sobe de nível, mantém uma sequência semanal e acompanha o progresso. Tema escuro com cores vibrantes, pensado para celular.">
    <style>body{background:#05070D}#root{max-width:480px;margin:0 auto;background:#0B0F1A;box-shadow:0 0 60px #000}</style>
    <script>
      // O roteador usa o caminho da URL: começa sempre pela tela inicial.
      try { if (location.pathname !== '/') history.replaceState(null, '', '/' + location.hash); } catch (e) {}
    </script>`,
  )
  .replace('</body>', () => `<script>\n${js}\n</script>\n</body>`);

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'index.html'), html);
console.log(`OK: ${OUT_DIR}/index.html (${(html.length / 1024 / 1024).toFixed(2)} MB, ${inlined} arquivos embutidos)`);
