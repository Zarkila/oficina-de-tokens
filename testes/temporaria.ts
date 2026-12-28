/**
 * Pastas temporárias dos testes, das provas e das ferramentas. No computador do dono, /tmp fica na memória RAM: nada pode sobrar lá.
 * Cada programa que importa este arquivo ganha UMA pasta em /tmp, e tudo o que ele e os seus filhos (Electron, KWin) largarem cai dentro dela.
 * Importe antes de tudo: o Playwright escolhe a pasta dele assim que é carregado.
 * Ela some quando o programa acaba: por bem, por erro ou interrompido (Ctrl+C).
 */
import type { ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const casa = mkdtempSync(join(tmpdir(), 'oficina-')), filhos: ChildProcess[] = [], espera = (ms: number): void => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
process.env.TMPDIR = casa;
export const pastaTemporaria = (): string => mkdtempSync(join(casa, 'p-'));
export function apagarPasta(p: string): void { rmSync(p, { recursive: true, force: true, maxRetries: 20, retryDelay: 50 }); }
/** Programa que tem de parar antes de a pasta ser apagada: aberto, escreveria nela de novo. */
export function aoSairFechar(p: ChildProcess): void { filhos.push(p); }

/** Um filho já morto fica como "zumbi" (Z) até o Node perceber, e aqui o Node está parado, saindo. */
const vivo = (p: ChildProcess): boolean => { if (!p.pid || p.exitCode !== null || p.signalCode !== null) return false; try { return !/\) [ZX] /.test(readFileSync(`/proc/${p.pid}/stat`, 'utf8')); } catch { return false; } };
const avisar = (l: ChildProcess[], s: NodeJS.Signals): void => { for (const p of l) try { process.kill(-p.pid!, s); } catch { try { process.kill(p.pid!, s); } catch { /* já saiu */ } } };
process.on('exit', () => {
  // primeiro pede, para cada um arrumar o que é seu (o dbus tem um arquivo fora daqui, os testes têm os filhos deles); depois obriga
  const abertos = filhos.filter(vivo); avisar(abertos, 'SIGTERM'); for (let k = 0; k < 100 && abertos.some(vivo); k++) espera(50); avisar(abertos, 'SIGKILL');
  sumirComACasa(abertos.length ? 3 : 1);
});
/** Um pedaço que ainda está fechando pode recriar a pasta: só acaba quando ela fica apagada. Quem abre programas por outro caminho (a cópia do Iluminura) chama de novo, depois que eles param. */
export function sumirComACasa(vezes = 3): void { for (let k = 0, some = 0; k < 40 && some < vezes; k++) { try { apagarPasta(casa); } catch { /* tenta de novo */ } espera(50); some = existsSync(casa) ? 0 : some + 1; } if (existsSync(casa)) console.error('Sobrou uma pasta temporária: ' + casa); }
for (const [s, n] of [['SIGINT', 2], ['SIGTERM', 15], ['SIGHUP', 1]] as const) process.on(s, () => process.exit(128 + n));
