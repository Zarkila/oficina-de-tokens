/** Confere o módulo montado e os papéis do projeto. Uso: npm run conferir */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { PRONTAS, TEMAS } from '../src/visual/prontas.ts';

const raiz = join(import.meta.dirname, '..'), casa = join(raiz, 'dist/oficina-de-tokens'), ler = (f: string): string => readFileSync(join(raiz, f), 'utf8'), todos = (p: string): string[] => readdirSync(p, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => relative(p, join(e.parentPath, e.name)));
let falhas = 0; const confere = (nome: string, erros: string[]): void => { if (erros.length) falhas++; console.log(`${erros.length ? ' FALHA ' : '  ok   '} ${nome}${erros.length ? ' — ' + erros.slice(0, 8).join('; ') : ''}`); };

const dentro = todos(casa);
confere('só arquivos esperados no módulo', dentro.filter((f) => !/^(module\.json|scripts\/(principal|trabalhador)\.js|styles\/fora\.css|fontes\/[\w-]+\.woff2|molduras\/[\w-]+\.webp|licencas\/[\w-]+\.txt)$/.test(f)));
// w3.org é só o nome do formato SVG: nada é buscado lá
confere('nenhum endereço de internet no código', dentro.filter((f) => /\.(js|css)$/.test(f)).flatMap((f) => [...readFileSync(join(casa, f), 'utf8').matchAll(/(?:https?|wss?):\/\/[\w.-]+/g)].map((m) => `${f}: ${m[0]}`).filter((x) => !x.endsWith('://www.w3.org'))));
confere('nenhum caminho deste computador', dentro.filter((f) => /\.(js|css|json)$/.test(f) && /\/home\/|referencia\//.test(readFileSync(join(casa, f), 'utf8'))));
const m = JSON.parse(readFileSync(join(casa, 'module.json'), 'utf8')) as Record<string, unknown>; confere('ficha do módulo', [...(m.version !== (JSON.parse(ler('package.json')) as { version: string }).version ? ['versão diferente'] : []), ...('license' in m ? ['a licença do módulo ainda não foi escolhida pelo dono'] : [])]);

const pt = JSON.parse(ler('src/idiomas/pt.json')) as Record<string, string>, en = JSON.parse(ler('src/idiomas/en.json')) as Record<string, string>, lacunas = (s: string): string => [...s.matchAll(/\{\w+\}/g)].map((x) => x[0]).sort().join();
confere('os dois idiomas têm os mesmos textos', [...new Set([...Object.keys(pt), ...Object.keys(en)])].filter((k) => !pt[k] || !en[k] || lacunas(pt[k]) !== lacunas(en[k])));
const codigo = todos(join(raiz, 'src')).filter((f) => /\.tsx?$/.test(f)).map((f) => ler('src/' + f)).join('\n'); confere('todo texto pronto é usado', Object.keys(pt).filter((k) => !codigo.includes(`'${k}'`) && !k.startsWith('tema.') && !/^(semfundo\.(tirar|manter|laco)|fora\.(frente|atras|apaga))\.ajuda$/.test(k)));

{ const nomes = (l: 'pt' | 'en'): string[] => PRONTAS.map((p) => p.nome[l]), dois = (l: string[]): string[] => l.filter((n, i) => l.indexOf(n) !== i), temNome = (l: string): string[] => { const x = JSON.parse(ler(`src/idiomas/${l}.json`)) as Record<string, string>; return TEMAS.filter((t) => !x['tema.' + t]).map((t) => `${l}: falta o nome do tema ${t}`); }, receitas = Object.keys(JSON.parse(ler('ferramentas/molduras.json')) as object), pasta = join(raiz, 'molduras-originais');
  confere('toda moldura tem nome, tema e receita', [...dois(PRONTAS.map((p) => p.id)), ...dois(nomes('pt')), ...dois(nomes('en')), ...temNome('pt'), ...temNome('en'), ...PRONTAS.filter((p) => !p.nome.pt || !p.nome.en || !receitas.includes(p.id)).map((p) => p.id), ...receitas.filter((r) => !PRONTAS.some((p) => p.id === r))]);
  if (existsSync(pasta)) { const tem = todos(pasta).sort(), deve = PRONTAS.map((p) => join(p.tema, p.id + '.png')); confere('cada imagem original está na pasta do tema dela', [...tem.filter((f) => !deve.includes(f)), ...deve.filter((f) => !tem.includes(f)).map((f) => 'falta ' + f)]); } }
const nasPastas = todos(join(raiz, 'molduras')).map((f) => f.replace('.webp', '')).sort(), naLista = [...PRONTAS.map((p) => p.id), 'miniaturas'].sort(); confere('a lista de molduras e os arquivos são os mesmos', [...nasPastas.filter((n) => !naLista.includes(n)), ...naLista.filter((n) => !nasPastas.includes(n))]);
const origens = ler('ORIGENS.md'), pacote = JSON.parse(ler('package.json')) as { dependencies?: object; devDependencies: object };
confere('tudo o que veio de fora está em ORIGENS.md', [...Object.keys({ ...pacote.dependencies, ...pacote.devDependencies }), ...todos(join(raiz, 'src/fontes')), ...PRONTAS.map((p) => p.id)].filter((n) => !origens.includes(n)));
if (falhas) { console.log(`${falhas} falha(s)`); process.exitCode = 1; } else console.log('módulo conferido');
