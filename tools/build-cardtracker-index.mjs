// Builds cardtracker-index.json from all_cards.json: a compact list of every
// card that the Card Tracker app downloads to search your cards (about 1.5 MB
// compressed, instead of the 48 MB all_cards.json).
//
// Run from the repository root:  node tools/build-cardtracker-index.mjs
//
// Format:
// {
//   "version": 1,
//   "lastUpdated": "<from all_cards.json>",
//   "games": [{
//     "name": "Pokemon",
//     "sets": [{
//       "name": "Base Set", "id": "base1",
//       "folder": "pokemon/Base Set/images",        // where the pictures are
//       "cards": [["Alakazam", "1", "Common", "001.png"], ...]   // name, number, rarity, picture file
//     }]
//   }]
// }
import { readFileSync, writeFileSync } from 'node:fs';

const SOURCE = 'all_cards.json';
const TARGET = 'cardtracker-index.json';
const RAW = /^https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[^/]+\//i;

const data = JSON.parse(readFileSync(SOURCE, 'utf8').replace(/^﻿/, ''));
const index = { version: 1, lastUpdated: data.lastUpdated ?? '', games: [] };
let count = 0;

for (const [game, sets] of Object.entries(data.games ?? {})) {
  const out = { name: game, sets: [] };
  for (const set of sets ?? []) {
    let folder = '';
    const cards = [];
    for (const card of set.cards ?? []) {
      if (!card.cardName) continue;
      // Picture path inside this repository, e.g. "pokemon/Base Set/images/001.png".
      const path = decodeURIComponent(String(card.imageUrl ?? '').replace(RAW, ''));
      const slash = path.lastIndexOf('/');
      const dir = slash >= 0 ? path.slice(0, slash) : '';
      const file = slash >= 0 ? path.slice(slash + 1) : path;
      folder ||= dir;
      // A card whose picture is in another folder keeps its full path.
      cards.push([card.cardName, String(card.cardNumber ?? ''), card.rarity ?? '', dir === folder ? file : path ? `/${path}` : '']);
    }
    if (cards.length) {
      out.sets.push({ name: set.setName ?? '', id: set.setId ?? '', folder, cards });
      count += cards.length;
    }
  }
  index.games.push(out);
}

writeFileSync(TARGET, JSON.stringify(index) + '\n');
console.log(`Wrote ${TARGET}: ${count} cards in ${index.games.map((g) => `${g.name} (${g.sets.length} sets)`).join(', ')}.`);
