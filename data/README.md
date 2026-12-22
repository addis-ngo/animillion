# Question Bank Data Guide

The editable source of truth for Anime Krillion questions and answers lives under `data/`. `bank.json` at the project root is generated from `data/` by `scripts/build-bank.js`—do not edit `bank.json` by hand.

## Structure

- `data/meta.json` — Bank version and rarity basis metadata.
- `data/entities/` — Shared answer catalog, organized with one generic `<anime>_data.json` file per series (such as `bleach_data.json`, `naruto_data.json`, `one_piece_data.json`, `my_hero_academia_data.json`, `demon_slayer_data.json`, `dragon_ball_data.json`, `jojo_data.json`, `hunter_x_hunter_data.json`, `fullmetal_alchemist_data.json`, and `pokemon_data.json`) plus `anime-titles.json`. Pokémon species and human characters live in `pokemon_data.json`; Generation I type answers live in `pokemon_types_data.json`. Each series file can hold any answer type for that anime (characters, abilities, locations, items, theme songs, alternate identities, etc.). Each entity is defined **once** with a unique lowercase-hyphen ID, its canonical `name`, and its default `aliases`.
- `data/questions/` — Questions grouped by category (`casts.json`, `letters.json`, `themes.json`, `specific.json`). Each question references entity IDs grouped by rarity (`common`, `uncommon`, `rare`, `mythic`, `legendary`).

## Add an entity and aliases

Pick the matching file under `data/entities/` and add a unique ID entry:

```json
{
  "ichigo-kurosaki": {
    "name": "Ichigo Kurosaki",
    "aliases": ["Kurosaki Ichigo", "Ichigo"]
  }
}
```

Use lowercase letters, numbers, and hyphens for IDs. If two different entities share the same name (such as a character and an anime title, or characters from different series), give them separate entries with disambiguated IDs (for example `rem-death-note` and `rem-re-zero`, or `water-breathing` and `water-type`).

## Add a question

Add an object to the matching file under `data/questions/` (`casts.json`, `letters.json`, `themes.json`, or `specific.json`):

```json
{
  "id": "p101",
  "category": "specific",
  "prompt": "Name a Shinigami captain.",
  "answers": {
    "common": ["byakuya-kuchiki"],
    "uncommon": ["toshiro-hitsugaya"],
    "rare": ["kenpachi-zaraki"],
    "mythic": ["soi-fon"],
    "legendary": ["genryusai-yamamoto"]
  }
}
```

Every question needs a unique `id`, a non-empty `prompt`, and at least one answer in each of the 5 rarity groups. Keep existing question order intact where possible, because the daily scheduler depends on category array order. If you change the total number of questions, update the count assertion in `test.js`.

## Assign different rarities across questions

Rarity belongs to the **question**, not the entity. List the same entity ID under whichever rarity tier applies in each question:

- In `p001` (`casts.json`), `"byakuya-kuchiki"` is in `"uncommon"` (200 m).
- In `p086` (`specific.json`), `"byakuya-kuchiki"` is in `"common"` (100 m).

If a question needs different accepted aliases than an entity's default list—for example, excluding alternate titles that start with the wrong letter, or excluding ambiguous surnames—add an optional `aliasOverrides` map on that question:

```json
"aliasOverrides": {
  "delicious-in-dungeon": []
}
```

An optional `nameOverrides` map is also supported if a question must preserve a specific display spelling/capitalization.

## Validate and regenerate `bank.json`

- Regenerate `bank.json`: `npm run build-bank`
- Validate data and run game tests: `npm run validate-data`
- Show non-fatal fuzzy proximity notices: `node scripts/build-bank.js --report`
- Both `npm run dev`, `npm test`, and `npm run build` (used by Vercel) automatically validate and regenerate `bank.json`.

## Cast coverage

The series catalogs contain characters documented as appearing in anime releases. Series files include every distinct anime-appearing character found in the two referenced datasets after excluding generic unnamed roles; longer series can exceed 100 entries. Shorter or sparsely documented series can have fewer. Adding an entity to a catalog does not automatically make it an answer to a question: add its ID to the relevant question's rarity group when you want it accepted.

The December 2026 cast expansion cross-checked names against the [anime-characters-79k](https://github.com/Yuyusukii/anime-characters-79k) anime/character listing and the [Anime Character Offline Database](https://github.com/arda-/anime-character-offline-database). Their anime appearance fields were used to avoid importing characters known only from manga or novels. Names and series assignments should still be reviewed when adding or editing questions, especially for franchise spinoffs and alternate romanizations.
