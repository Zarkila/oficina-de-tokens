import type { Idioma } from '../idiomas/idioma.ts';
interface Cor { cor: string; nome: Record<Idioma, string> }
/** Para trás da arte: as cores prontas do Iluminura. */
export const CORES: readonly Cor[] = [
  { cor: '#b5572c', nome: { pt: 'Barro', en: 'Clay' } }, { cor: '#c1922f', nome: { pt: 'Ouro', en: 'Gold' } }, { cor: '#6f8a35', nome: { pt: 'Musgo', en: 'Moss' } }, { cor: '#3f7a3c', nome: { pt: 'Selva', en: 'Jungle' } },
  { cor: '#2f7d5a', nome: { pt: 'Jade', en: 'Jade' } }, { cor: '#2d6b78', nome: { pt: 'Petróleo', en: 'Petrol' } }, { cor: '#3d7f97', nome: { pt: 'Rio', en: 'River' } }, { cor: '#34406b', nome: { pt: 'Noite', en: 'Night' } },
  { cor: '#7a4a9a', nome: { pt: 'Violeta', en: 'Violet' } }, { cor: '#8c2f45', nome: { pt: 'Vinho', en: 'Wine' } }, { cor: '#5f6470', nome: { pt: 'Pedra', en: 'Stone' } },
];
/** Para o aro simples. A primeira é a de quem ainda não escolheu. */
export const METAIS: readonly Cor[] = [
  { cor: '#b8863b', nome: { pt: 'Ouro', en: 'Gold' } }, { cor: '#8f9399', nome: { pt: 'Prata', en: 'Silver' } }, { cor: '#8a5a34', nome: { pt: 'Bronze', en: 'Bronze' } }, { cor: '#4b4a4f', nome: { pt: 'Ferro', en: 'Iron' } },
  { cor: '#a3302b', nome: { pt: 'Vermelho', en: 'Red' } }, { cor: '#3f7a3c', nome: { pt: 'Verde', en: 'Green' } }, { cor: '#3565a8', nome: { pt: 'Azul', en: 'Blue' } }, { cor: '#6b468f', nome: { pt: 'Roxo', en: 'Purple' } },
];
