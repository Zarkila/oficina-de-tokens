import type { Idioma } from '../idiomas/idioma.ts';
/**
 * As molduras que vêm com o módulo, por tema: o arquivo em molduras/ e o nome em português e em inglês. O nome do tema está em src/idiomas, como `tema.*`; as imagens originais ficam em molduras-originais/, numa pasta por tema.
 * Origem em ORIGENS.md; o preparo de cada uma, em ferramentas/molduras.json. A ordem é também a da imagem das miniaturas: ao mexer aqui, rode a ferramenta de novo. O nome do arquivo não muda mais: é por ele que um token guardado acha a moldura.
 */
const POR_TEMA = {
  'ceu-e-estrelas': [
    ['ankh-celeste', 'Ankh celeste', 'Celestial ankh'], ['cetro-da-lua', 'Cetro da lua', 'Moon sceptre'], ['cristal-da-noite', 'Cristal da noite', 'Night crystal'], ['estrelas-partidas', 'Estrelas partidas', 'Shattered stars'],
    ['fases-da-lua', 'Fases da lua', 'Moon phases'], ['nebulosa-de-bronze', 'Nebulosa de bronze', 'Bronze nebula'], ['nevoa-astral', 'Névoa astral', 'Astral mist'], ['orbe-celeste', 'Orbe celeste', 'Celestial orb'],
    ['rio-celeste', 'Rio celeste', 'River of stars'], ['salpicos-cosmicos', 'Salpicos cósmicos', 'Cosmic splatter'], ['sois-e-luas', 'Sóis e luas', 'Suns and moons'], ['via-lactea', 'Via Láctea', 'Milky Way'],
  ],
  'natureza-e-terra': [
    ['cipos-dourados', 'Cipós dourados', 'Golden vines'], ['cogumelos-rubros', 'Cogumelos rubros', 'Red mushrooms'], ['coracao-e-mirtilos', 'Coração e mirtilos', 'Heart and blueberries'], ['coroa-do-cervo', 'Coroa do cervo', 'Stag’s crown'],
    ['flores-do-bosque', 'Flores do bosque', 'Woodland flowers'], ['galhada-e-musgo', 'Galhada e musgo', 'Antlers and moss'], ['galho-estrelado', 'Galho estrelado', 'Starry branch'], ['jade-entrelacado', 'Jade entrelaçado', 'Woven jade'],
    ['pedra-e-musgo', 'Pedra e musgo', 'Stone and moss'], ['ramo-dourado', 'Ramo dourado', 'Golden bough'], ['rosa-rubra', 'Rosa rubra', 'Red rose'], ['terra-e-raizes', 'Terra e raízes', 'Earth and roots'],
  ],
  'fogo-e-lava': [
    ['aco-em-chamas', 'Aço em chamas', 'Flaming steel'], ['coroa-de-fogo', 'Coroa de fogo', 'Crown of fire'], ['espinhos-em-brasa', 'Espinhos em brasa', 'Ember thorns'], ['fera-de-fogo', 'Fera de fogo', 'Fire beast'],
    ['garras-de-lava', 'Garras de lava', 'Lava claws'], ['gelo-e-fogo', 'Gelo e fogo', 'Ice and fire'], ['quatro-elementos', 'Quatro elementos', 'Four elements'], ['runas-em-chamas', 'Runas em chamas', 'Burning runes'],
    ['sol-em-brasa', 'Sol em brasa', 'Ember sun'], ['tempestade-rubra', 'Tempestade rubra', 'Crimson storm'],
  ],
  'mar-e-abismo': [
    ['abraco-do-abismo', 'Abraço do abismo', 'Embrace of the deep'], ['anel-de-agua', 'Anel de água', 'Ring of water'], ['barbatanas-de-nacar', 'Barbatanas de nácar', 'Nacre fins'], ['kraken-acorrentado', 'Kraken acorrentado', 'Chained kraken'],
    ['mar-bravio', 'Mar bravio', 'Raging sea'], ['mil-olhos', 'Mil olhos', 'Thousand eyes'], ['ondas-e-bronze', 'Ondas e bronze', 'Waves and bronze'], ['tentaculos-e-olhos', 'Tentáculos e olhos', 'Tentacles and eyes'],
  ],
  'vento-e-raios': [
    ['anel-do-relampago', 'Anel do relâmpago', 'Lightning ring'], ['caracois-de-vento', 'Caracóis de vento', 'Wind curls'], ['corrente-eletrica', 'Corrente elétrica', 'Electric chain'], ['foices-do-vento', 'Foices do vento', 'Wind sickles'],
    ['raios-e-espinhos', 'Raios e espinhos', 'Lightning and thorns'], ['redemoinho', 'Redemoinho', 'Whirlwind'], ['sopro-de-gelo', 'Sopro de gelo', 'Icy breath'],
  ],
  'acido-e-veneno': [['acido-corrosivo', 'Ácido corrosivo', 'Corrosive acid'], ['lodo-borbulhante', 'Lodo borbulhante', 'Bubbling slime'], ['vapores-toxicos', 'Vapores tóxicos', 'Toxic fumes']],
  'magia': [
    ['espinhos-arcanos', 'Espinhos arcanos', 'Arcane thorns'], ['estrela-arcana', 'Estrela arcana', 'Arcane star'], ['fogo-fatuo', 'Fogo-fátuo', 'Will-o’-wisp'], ['losangos-de-luz', 'Losangos de luz', 'Diamonds of light'],
    ['ouro-e-violeta', 'Ouro e violeta', 'Gold and violet'], ['pergaminho-e-reliquias', 'Pergaminho e relíquias', 'Scroll and relics'], ['veu-da-coruja', 'Véu da coruja', 'Owl’s veil'],
  ],
  'musica-e-teatro': [
    ['compasso-do-trovao', 'Compasso do trovão', 'Thunder’s measure'], ['espectro-sonoro', 'Espectro sonoro', 'Sound spectrum'], ['mascarada', 'Mascarada', 'Masquerade'], ['notas-de-madreperola', 'Notas de madrepérola', 'Mother-of-pearl notes'], ['onda-sonora', 'Onda sonora', 'Sound wave'],
  ],
  'ossos-e-garras': [
    ['asas-de-sangue', 'Asas de sangue', 'Blood wings'], ['chifres-acorrentados', 'Chifres acorrentados', 'Chained horns'], ['cranios-e-fumaca', 'Crânios e fumaça', 'Skulls and smoke'], ['lanterna-e-ossos', 'Lanterna e ossos', 'Lantern and bones'],
    ['olho-carmesim', 'Olho carmesim', 'Crimson eye'], ['ossos-e-cogumelos', 'Ossos e cogumelos', 'Bones and mushrooms'], ['penas-e-garras', 'Penas e garras', 'Feathers and claws'], ['presas-do-deserto', 'Presas do deserto', 'Desert fangs'],
  ],
  'metal-e-joias': [
    ['aro-de-espigoes', 'Aro de espigões', 'Spiked ring'], ['cajado-de-ambar', 'Cajado de âmbar', 'Amber staff'], ['corrente-de-espinhos', 'Corrente de espinhos', 'Spiked chain'], ['estrela-de-rubi', 'Estrela de rubi', 'Ruby star'],
    ['ferro-antigo', 'Ferro antigo', 'Old iron'], ['laminas-gemeas', 'Lâminas gêmeas', 'Twin blades'], ['meandro-dourado', 'Meandro dourado', 'Golden meander'], ['olhos-de-rubi', 'Olhos de rubi', 'Ruby eyes'],
    ['ouro-lascado', 'Ouro lascado', 'Chipped gold'], ['runas-de-bronze', 'Runas de bronze', 'Bronze runes'], ['teias-e-rubis', 'Teias e rubis', 'Webs and rubies'],
  ],
} as const satisfies Record<string, readonly (readonly [id: string, pt: string, en: string])[]>;
export type Tema = keyof typeof POR_TEMA;
export const TEMAS = Object.keys(POR_TEMA) as Tema[];
export const PRONTAS: readonly { id: string; tema: Tema; nome: Record<Idioma, string> }[] = TEMAS.flatMap((tema) => POR_TEMA[tema].map(([id, pt, en]) => ({ id, tema, nome: { pt, en } })));
/** As miniaturas: quantas por linha, e o lado de cada uma. */
export const MINIATURA = { porLinha: 10, lado: 144, linhas: Math.ceil(PRONTAS.length / 10) };
