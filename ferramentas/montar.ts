/** Monta o módulo em dist/oficina-de-tokens, pronto para copiar para Data/modules, e o zip para instalar. Uso: node ferramentas/montar.ts [--teste] (código legível) */
import { build } from 'esbuild';
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { zipar } from './zip.ts';

const raiz = join(import.meta.dirname, '..'), dist = join(raiz, 'dist'), casa = join(dist, 'oficina-de-tokens'), teste = process.argv.includes('--teste'), { version } = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8')) as { version: string };
rmSync(dist, { recursive: true, force: true }); mkdirSync(join(casa, 'licencas'), { recursive: true });
await build({ entryPoints: { principal: join(raiz, 'src/foundry/principal.ts'), trabalhador: join(raiz, 'src/visual/trabalhador.ts') }, outdir: join(casa, 'scripts'), bundle: true, format: 'esm', target: 'es2024', minify: !teste, charset: 'utf8', jsx: 'automatic', jsxImportSource: 'preact', loader: { '.css': 'text' }, legalComments: 'none', logLevel: 'warning' });
mkdirSync(join(casa, 'styles')); copyFileSync(join(raiz, 'src/foundry/fora.css'), join(casa, 'styles/fora.css'));
cpSync(join(raiz, 'molduras'), join(casa, 'molduras'), { recursive: true });
cpSync(join(raiz, 'src/fontes'), join(casa, 'fontes'), { recursive: true, filter: (f) => !f.endsWith('.txt') });
copyFileSync(join(raiz, 'src/fontes/LICENCA-alegreya-sans.txt'), join(casa, 'licencas/alegreya-sans.txt')); copyFileSync(join(raiz, 'node_modules/preact/LICENSE'), join(casa, 'licencas/preact.txt'));
writeFileSync(join(casa, 'module.json'), JSON.stringify({
  id: 'oficina-de-tokens', title: 'Oficina de Tokens', version, authors: [{ name: 'Zarkila' }],
  description: 'Faz o token de um ator a partir da imagem da ficha ou de outra: encaixe a arte numa das molduras, ou na sua, tire o fundo e deixe uma parte sair do aro. Para o mestre e para os jogadores. / Makes an actor’s token from the sheet’s image or another one: fit the art in one of the frames, or in your own, remove the background and let a part break out of the ring. For GMs and players alike.',
  compatibility: { minimum: '14', verified: '14.371' }, esmodules: ['scripts/principal.js'], styles: ['styles/fora.css'],
}, null, 2) + '\n');
zipar(casa, join(dist, `oficina-de-tokens-${version}.zip`), 'oficina-de-tokens'); console.log('montado:', casa);
