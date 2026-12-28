import type { Idioma } from '../idiomas/idioma.ts';
/** As molduras que vêm com o módulo, em molduras/: o arquivo e o nome em português e em inglês. Origem em ORIGENS.md; o preparo de cada uma, em ferramentas/molduras.json. A ordem é a da imagem das miniaturas: moldura nova entra no fim, e a ferramenta refaz a imagem. */
const LISTA: readonly [string, string, string][] = [
  ['ankh-celeste', 'Ankh celeste', 'Celestial ankh'], ['fogo-fatuo', 'Fogo-fátuo', 'Will-o’-wisp'], ['lanterna-e-ossos', 'Lanterna e ossos', 'Lantern and bones'], ['mascarada', 'Mascarada', 'Masquerade'],
  ['meandro-dourado', 'Meandro dourado', 'Golden meander'], ['mil-olhos', 'Mil olhos', 'Thousand eyes'], ['olho-carmesim', 'Olho carmesim', 'Crimson eye'], ['pergaminho-e-reliquias', 'Pergaminho e relíquias', 'Scroll and relics'],
  ['presas-do-deserto', 'Presas do deserto', 'Desert fangs'], ['rosa-rubra', 'Rosa rubra', 'Red rose'], ['runas-de-bronze', 'Runas de bronze', 'Bronze runes'], ['sol-em-brasa', 'Sol em brasa', 'Ember sun'],
  ['tempestade-rubra', 'Tempestade rubra', 'Crimson storm'], ['veu-da-coruja', 'Véu da coruja', 'Owl’s veil'], ['penas-e-garras', 'Penas e garras', 'Feathers and claws'], ['ossos-e-cogumelos', 'Ossos e cogumelos', 'Bones and mushrooms'],
  ['estrelas-partidas', 'Estrelas partidas', 'Shattered stars'], ['olhos-de-rubi', 'Olhos de rubi', 'Ruby eyes'], ['laminas-gemeas', 'Lâminas gêmeas', 'Twin blades'], ['teias-e-rubis', 'Teias e rubis', 'Webs and rubies'],
  ['ouro-lascado', 'Ouro lascado', 'Chipped gold'], ['corrente-de-espinhos', 'Corrente de espinhos', 'Spiked chain'], ['cetro-da-lua', 'Cetro da lua', 'Moon sceptre'], ['runas-em-chamas', 'Runas em chamas', 'Burning runes'],
  ['orbe-celeste', 'Orbe celeste', 'Celestial orb'], ['galhada-e-musgo', 'Galhada e musgo', 'Antlers and moss'], ['cipos-dourados', 'Cipós dourados', 'Golden vines'], ['ramo-dourado', 'Ramo dourado', 'Golden bough'],
  ['coroa-do-cervo', 'Coroa do cervo', 'Stag’s crown'], ['espinhos-em-brasa', 'Espinhos em brasa', 'Ember thorns'], ['estrela-de-rubi', 'Estrela de rubi', 'Ruby star'], ['cajado-de-ambar', 'Cajado de âmbar', 'Amber staff'],
  ['ferro-antigo', 'Ferro antigo', 'Old iron'], ['losangos-de-luz', 'Losangos de luz', 'Diamonds of light'], ['cranios-e-fumaca', 'Crânios e fumaça', 'Skulls and smoke'], ['fases-da-lua', 'Fases da lua', 'Moon phases'],
  ['aro-de-espigoes', 'Aro de espigões', 'Spiked ring'], ['sois-e-luas', 'Sóis e luas', 'Suns and moons'], ['asas-de-sangue', 'Asas de sangue', 'Blood wings'], ['garras-de-lava', 'Garras de lava', 'Lava claws'],
  ['chifres-acorrentados', 'Chifres acorrentados', 'Chained horns'], ['gelo-e-fogo', 'Gelo e fogo', 'Ice and fire'], ['quatro-elementos', 'Quatro elementos', 'Four elements'], ['nevoa-astral', 'Névoa astral', 'Astral mist'],
  ['via-lactea', 'Via Láctea', 'Milky Way'], ['nebulosa-de-bronze', 'Nebulosa de bronze', 'Bronze nebula'], ['rio-celeste', 'Rio celeste', 'River of stars'], ['cristal-da-noite', 'Cristal da noite', 'Night crystal'],
  ['salpicos-cosmicos', 'Salpicos cósmicos', 'Cosmic splatter'],
];
export const PRONTAS: readonly { id: string; nome: Record<Idioma, string> }[] = LISTA.map(([id, pt, en]) => ({ id, nome: { pt, en } }));
/** As miniaturas: quantas por linha, e o lado de cada uma. */
export const MINIATURA = { porLinha: 10, lado: 112, linhas: Math.ceil(LISTA.length / 10) };
