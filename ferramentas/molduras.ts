/**
 * Prepara as molduras que vêm com o módulo, a partir das imagens de molduras-originais (fora do git), pelos mesmos passos da tela de preparo. O que cada uma precisou de acerto está em molduras.json.
 * Uso: node ferramentas/molduras.ts [nome,nome] [--so-ver] [--so-miniaturas] — grava em molduras/, e as amostras em dist-teste/molduras (revisao-*: de rosa, o que saiu).
 */
import { chromium, type Page } from '@playwright/test';
import { build } from 'esbuild';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Receita } from './molduras-pagina.ts';

const raiz = join(import.meta.dirname, '..'), ORIGINAIS = join(raiz, 'molduras-originais'), SAIDA = join(raiz, 'molduras'), AMOSTRAS = join(raiz, 'dist-teste/molduras'), quais = process.argv[2]?.startsWith('--') ? undefined : process.argv[2]?.split(','), soVer = process.argv.includes('--so-ver'), ARTE = process.env.ARTE ?? '';
for (const p of [SAIDA, AMOSTRAS]) mkdirSync(p, { recursive: true });
const receitas = JSON.parse(readFileSync(join(import.meta.dirname, 'molduras.json'), 'utf8')) as Record<string, Receita>, r = await build({ entryPoints: { pagina: join(import.meta.dirname, 'molduras-pagina.ts'), trabalhador: join(raiz, 'src/visual/trabalhador.ts') }, outdir: '/', write: false, bundle: true, format: 'esm', target: 'es2024', charset: 'utf8', logLevel: 'warning' });
const CASA = join(homedir(), '.cache/ms-playwright'), nav = existsSync(chromium.executablePath()) || !existsSync(CASA) ? undefined : readdirSync(CASA).filter((x) => /^chromium-\d/.test(x)).map((x) => join(CASA, x, 'chrome-linux64/chrome')).find(existsSync), b = await chromium.launch({ ...(nav && { executablePath: nav }), args: ['--disable-gpu'] });
try {
  const abre = async (): Promise<Page> => {
    const pg = await b.newPage(); pg.on('pageerror', (e) => console.error(e.message));
    await pg.route('**/*', (o) => { const u = new URL(o.request().url()).pathname, js = r.outputFiles.find((f) => f.path === u); if (js) return o.fulfill({ contentType: 'text/javascript', body: js.text }); if (u.startsWith('/originais/')) return o.fulfill({ contentType: 'image/png', body: readFileSync(join(ORIGINAIS, u.slice(11) + '.png')) }); if (u.startsWith('/prontas/')) return o.fulfill({ contentType: 'image/webp', body: readFileSync(join(SAIDA, u.slice(9) + '.webp')) }); if (u === '/arte') return o.fulfill({ body: readFileSync(ARTE) }); return o.fulfill({ contentType: 'text/html', body: '<script type="module" src="/pagina.js"></script>' }); });
    await pg.goto('http://localhost/'); await pg.waitForFunction(() => 'preparar' in window); return pg;
  };
  const fila = Object.keys(receitas).filter((n) => !process.argv.includes('--so-miniaturas') && (!quais || quais.some((q) => n.startsWith(q)))), um = async (): Promise<void> => {
    const pg = await abre();
    for (let n = fila.shift(); n; n = fila.shift()) { const x = await pg.evaluate(([n, r, a]) => (window as any).preparar(n, r, a), [n, receitas[n]!, ARTE ? '/arte' : null] as const); if (x.erro) { console.log(n, x.erro); process.exitCode = 1; continue; } if (!soVer) writeFileSync(join(SAIDA, n + '.webp'), Buffer.from(x.arquivo, 'base64')); writeFileSync(join(AMOSTRAS, n + '.png'), Buffer.from(x.amostra, 'base64')); writeFileSync(join(AMOSTRAS, 'revisao-' + n + '.png'), Buffer.from(x.revisao, 'base64')); console.log(n.padEnd(24), `${x.ms} ms ${x.kb} KB brilho ${x.temBrilho} passa ${x.passa} (${x.alcance.toFixed(2)}) borda ${x.borda.toFixed(3)} meio ${x.meio.toFixed(3)} falhas ${JSON.stringify(x.aro?.falhas)}${process.env.MEDIDAS ? ` ${[x.aro.x, x.aro.y, x.aro.r, x.aro.fora].map((v: number) => v.toFixed(3))}` : ""}`); } return pg.close();
  }; await Promise.all([um(), um(), um(), um()]);
  if (!soVer) { const pg = await abre(); writeFileSync(join(SAIDA, 'miniaturas.webp'), Buffer.from(await pg.evaluate(() => (window as any).miniaturas()), 'base64')); }
} finally { await b.close(); }
