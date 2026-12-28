/** O que o módulo usa do Foundry, conferido no código da versão 14.371. Sem os tipos dele, fica solto. */
/* eslint-disable */
declare const game: any, ui: any, canvas: any, CONFIG: any, CONST: any, foundry: any;
declare const Hooks: { on(nome: string, f: (...a: any[]) => unknown): number; once(nome: string, f: (...a: any[]) => unknown): number; off(nome: string, qual: number): void };
declare module '*.css' { const texto: string; export default texto; }
