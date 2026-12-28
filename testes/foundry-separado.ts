/**
 * O Foundry de prova, separado do do dono: pasta de dados própria (dist-teste/foundry, fora do git), mundo novo, porta própria. Adaptado do Iluminura.
 * Do dono só se lê: o programa, o sistema dnd5e e a licença, que ele autorizou copiar para este teste. A cópia da licença some quando o teste acaba, também se ele falhar.
 */
import { aoSairFechar } from './temporaria.ts';
import { _electron, chromium, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const APP = process.env.FOUNDRY_APP ?? join(homedir(), 'Downloads/FoundryVTT-Linux-14.371/resources/app'), DELE = process.env.FOUNDRY_DADOS ?? join(homedir(), '.local/share/FoundryVTT');
/** Cada teste tem a sua pasta e a sua porta: dois podem rodar ao mesmo tempo. */
const QUAL = process.env.PROVA ?? 'foundry', AQUI = join(import.meta.dirname, '../dist-teste', QUAL), PORTA = { foundry: 30078, molduras: 30080, jogador: 30081 }[QUAL] ?? 30079; export const DADOS = join(AQUI, 'dados'), SITE = `http://localhost:${PORTA}`, MUNDO = 'prova';
const LICENCA = join(DADOS, 'Config/license.json'), espera = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
let servidor: ChildProcess | null = null;
const semLicenca = (): void => rmSync(LICENCA, { force: true });
process.on('exit', () => { servidor?.kill('SIGKILL'); semLicenca(); });

let falhas = 0; export const quantasFalhas = (): number => falhas;
export const confere = (nome: string, ok: boolean, extra: unknown = ''): void => { if (!ok) falhas++; console.log(`${ok ? '  ok   ' : ' FALHA '} ${String(Math.round(performance.now() / 1000)).padStart(3)}s ${nome}${extra === '' || ok ? '' : ' — ' + JSON.stringify(extra).slice(0, 500)}`); };

export async function preparar(): Promise<void> {
  rmSync(AQUI, { recursive: true, force: true }); for (const p of ['Data/modules', 'Data/systems', 'Data/provas', `Data/worlds/${MUNDO}`, 'Config']) mkdirSync(join(DADOS, p), { recursive: true });
  cpSync(join(DELE, 'Data/systems/dnd5e'), join(DADOS, 'Data/systems/dnd5e'), { recursive: true }); copyFileSync(join(DELE, 'Config/license.json'), LICENCA);
  cpSync(join(import.meta.dirname, '../dist/oficina-de-tokens'), join(DADOS, 'Data/modules/oficina-de-tokens'), { recursive: true });
  writeFileSync(join(DADOS, `Data/worlds/${MUNDO}/world.json`), JSON.stringify({ id: MUNDO, title: 'Mundo de prova', description: '', system: 'dnd5e', coreVersion: '14.371', systemVersion: '6.1.2', compatibility: { minimum: '14', verified: '14' }, joinTheme: 'default' }));
}
export async function ligar(): Promise<void> {
  const fora = openSync(join(AQUI, 'servidor.txt'), 'w'); servidor = spawn('node', ['main.js', `--dataPath=${DADOS}`, `--port=${PORTA}`, '--noupnp', '--noupdate', `--world=${MUNDO}`], { cwd: APP, stdio: ['ignore', fora, fora] });
  for (let i = 0; i < 200; i++) { if (((await fetch(SITE + '/api/status').then((x) => x.json(), () => ({}))) as { active?: boolean }).active) { await espera(800); return; } await espera(200); } throw new Error('o Foundry de teste não respondeu: ' + readFileSync(join(AQUI, 'servidor.txt'), 'utf8').slice(-800));
}
export async function desligar(): Promise<void> { const p = servidor; servidor = null; if (p && p.exitCode === null) { p.kill('SIGINT'); for (let i = 0; i < 80 && p.exitCode === null; i++) await espera(100); if (p.exitCode === null) p.kill('SIGKILL'); } semLicenca(); if (existsSync(LICENCA)) console.error('ATENÇÃO: a cópia da licença não foi apagada: ' + LICENCA); }

export interface Dentro { b: { close(): Promise<void> }; pg: Page; erros: string[] }
const CASA = join(homedir(), '.cache/ms-playwright'), NAVEGADOR = existsSync(chromium.executablePath()) || !existsSync(CASA) ? undefined : readdirSync(CASA).filter((x) => /^chromium-\d/.test(x)).map((x) => join(CASA, x, 'chrome-linux64/chrome')).find(existsSync);
/** O mesmo motor do Iluminura: cada navegador arredonda as cores e as beiradas do seu jeito, e assim a comparação fica exata. */
async function noElectron(): Promise<{ b: Dentro['b']; pg: Page }> {
  const a = await _electron.launch({ executablePath: join(process.env.ILUMINURA ?? '/home/zark/Projetos/Iluminura', 'node_modules/electron/dist/electron'), args: ['--ozone-platform=headless', `--user-data-dir=${join(AQUI, 'electron')}`, join(import.meta.dirname, 'janela-electron.cjs')], timeout: 30000 }), p = a.process(), pg = await a.firstWindow(); aoSairFechar(p); await a.evaluate(({ BrowserWindow }) => { const j = BrowserWindow.getAllWindows()[0]!; j.setContentSize(1500, 950); j.showInactive(); /* a tela é de mentira: nada aparece no monitor */ }); return { b: a, pg };
}
async function noChromium(semMapa: boolean): Promise<{ b: Dentro['b']; pg: Page }> {
  const b = await chromium.launch({ ...(NAVEGADOR && { executablePath: NAVEGADOR }), args: semMapa ? ['--disable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await (await b.newContext({ viewport: { width: 1500, height: 950 } })).newPage(); return { b, pg };
}
export async function entrar(nome: string, local = 'en', semMapa = false, motor: 'chromium' | 'electron' = 'chromium'): Promise<Dentro> {
  const { b, pg } = await (motor === 'electron' ? noElectron() : noChromium(semMapa)), erros: string[] = [];
  pg.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); }); pg.on('pageerror', (e) => erros.push(e.message)); pg.setDefaultTimeout(9000);
  /* não existe tradução oficial do Foundry nesta pasta: o idioma é trocado só para o módulo */ await pg.addInitScript((l) => { (window as any).__idioma = l; }, local); if (semMapa) await pg.addInitScript(() => localStorage.setItem('core.noCanvas', 'true'));
  await pg.goto(SITE + '/join'); await pg.selectOption('select[name=userId]', { label: nome }); await pg.click('button[name=join]'); await pg.waitForFunction(() => (window as any).game?.ready === true, undefined, { timeout: 60000 });
  await pg.evaluate(() => { const w = window as any; if (w.__idioma !== 'en') w.game.i18n.lang = w.__idioma; }); await pg.addStyleTag({ content: '#notifications,#pause{pointer-events:none!important}' }); return { b, pg, erros };
}
