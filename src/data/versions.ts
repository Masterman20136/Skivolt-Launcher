import { MinecraftVersion } from '../types/launcher';

export const DEFAULT_LATEST_RELEASE = '1.21.4';

export const DEFAULT_INSTALLED_VERSIONS: string[] = ['1.21.4', '1.20.4'];

export const MINECRAFT_VERSIONS: MinecraftVersion[] = [
  { id: '1.21.4', type: 'release', releaseDate: '2024-12-03', summary: 'The Garden Awakens update', sizeMb: 542 },
  { id: '1.21.3', type: 'release', releaseDate: '2024-10-23', summary: 'Stability hotfix for Bundles of Bravery', sizeMb: 538 },
  { id: '1.21.2', type: 'release', releaseDate: '2024-10-22', summary: 'Bundles of Bravery drop', sizeMb: 536 },
  { id: '1.21.1', type: 'release', releaseDate: '2024-08-08', summary: 'Critical exploit & bug fix release', sizeMb: 529 },
  { id: '1.21', type: 'release', releaseDate: '2024-06-13', summary: 'Tricky Trials update', sizeMb: 527 },
  { id: '1.20.6', type: 'release', releaseDate: '2024-04-29', summary: 'Data component patch release', sizeMb: 511 },
  { id: '1.20.5', type: 'release', releaseDate: '2024-04-23', summary: 'Armored Paws drop', sizeMb: 509 },
  { id: '1.20.4', type: 'release', releaseDate: '2023-12-07', summary: 'Decorated pots & hotfix', sizeMb: 492 },
  { id: '1.20.2', type: 'release', releaseDate: '2023-09-21', summary: 'Villager trade rebalance & fixes', sizeMb: 488 },
  { id: '1.20.1', type: 'release', releaseDate: '2023-06-12', summary: 'Popular modding baseline release', sizeMb: 484 },
  { id: '1.19.4', type: 'release', releaseDate: '2023-03-14', summary: 'Armor trims preview & display entities', sizeMb: 461 },
  { id: '1.19.2', type: 'release', releaseDate: '2022-08-05', summary: 'Wild Update stability baseline', sizeMb: 452 },
  { id: '1.18.2', type: 'release', releaseDate: '2022-02-28', summary: 'Caves & Cliffs Part II baseline', sizeMb: 428 },
  { id: '1.17.1', type: 'release', releaseDate: '2021-07-06', summary: 'Caves & Cliffs Part I', sizeMb: 398 },
  { id: '1.16.5', type: 'release', releaseDate: '2021-01-15', summary: 'Nether Update classic baseline', sizeMb: 376 },
  { id: '1.12.2', type: 'release', releaseDate: '2017-09-18', summary: 'World of Color legacy modding', sizeMb: 289 },
  { id: '1.8.9', type: 'release', releaseDate: '2015-12-09', summary: 'Classic PvP & server compatibility', sizeMb: 214 },
  { id: '25w05a', type: 'snapshot', releaseDate: '2025-01-29', summary: 'Weekly development snapshot', sizeMb: 549 },
  { id: '24w46a', type: 'snapshot', releaseDate: '2024-11-13', summary: 'Pre-release resin & creaking tweaks', sizeMb: 544 },
  { id: '24w33a', type: 'snapshot', releaseDate: '2024-08-15', summary: 'Experimental bundle & minecart changes', sizeMb: 533 },
];

export const HERO_IMAGE_PATH = '/src/assets/images/skivolt_hero_landscape_1798302572076.jpg';
export const EMBLEM_IMAGE_PATH = '/src/assets/images/skivolt_emblem_1798302572415.jpg';
