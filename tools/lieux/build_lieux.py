#!/usr/bin/env python3
"""Fabrique les lieux de capture (noms français) pour ShinyDex, à partir des CSV de PokeAPI.

Usage : python3 build_lieux.py <dossier des CSV PokeAPI> > lieux.json
CSV nécessaires (https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv) :
locations, location_names, location_areas, encounters, version_group_regions, versions.
Sortie : {"n":[noms], "g":{jeu:[lieux de la région]}, "e":{jeu:{n°:[lieux où il apparaît]}}}
(les lieux sont des index dans "n"). Inséré dans docs/index.html (const LIEUX) par inject_lieux.py.
"""
import csv, collections, json, sys, os
D = sys.argv[1]
rd = lambda f: csv.DictReader(open(os.path.join(D, f + '.csv'), encoding='utf-8'))
L = {r['id']: r for r in rd('locations')}
fr, en = {}, {}
for r in rd('location_names'):
    if r['local_language_id'] == '5': fr[r['location_id']] = r['name']
    if r['local_language_id'] == '9': en[r['location_id']] = r['name']
# noms français manquants chez PokeAPI
FIX = {'kanto-pokecenter': 'Centre Pokémon', 'hoenn-pokecenter': 'Centre Pokémon', 'johto-pokemart': 'Boutique Pokémon',
       'sinnoh-pokemart': 'Boutique Pokémon', 'kanto-pokemart': 'Boutique Pokémon', 'hoenn-pokemart': 'Boutique Pokémon',
       'mirage-island': 'Île Mirage', 'kanto-underground-path': 'Souterrain'}
def nom(i):
    return FIX.get(L[i]['identifier']) or fr.get(i) or en.get(i) or L[i]['identifier']
A = {r['id']: r['location_id'] for r in rd('location_areas')}
V = {'Rouge': 1, 'Bleu': 2, 'Jaune': 3, 'Or': 4, 'Argent': 5, 'Cristal': 6, 'Rubis': 7, 'Saphir': 8, 'Émeraude': 9,
     'Rouge Feu': 10, 'Vert Feuille': 11, 'Diamant': 12, 'Perle': 13, 'Platine': 14, 'HeartGold': 15, 'SoulSilver': 16,
     'Noir': 17, 'Blanc': 18, 'Noir 2': 21, 'Blanc 2': 22}
vg = {int(r['id']): r['version_group_id'] for r in rd('versions')}
reg = collections.defaultdict(set)
for r in rd('version_group_regions'): reg[r['version_group_id']].add(r['region_id'])
enc = collections.defaultdict(lambda: collections.defaultdict(set))
for r in rd('encounters'):
    v, p = int(r['version_id']), int(r['pokemon_id'])
    if p <= 649 and v in V.values(): enc[v][p].add(A[r['location_area_id']])
G = {}
for g, v in V.items():
    s = {i for i, r in L.items() if r['region_id'] in reg[vg[v]] and (i in fr or L[i]['identifier'] in FIX)}
    for p in enc[v].values(): s |= p
    G[g] = {i for i in s if nom(i)[:1].isalnum()}  # écarte « ??? »
names = sorted({nom(i) for s in G.values() for i in s}, key=lambda x: x.lower())
ix = {n: k for k, n in enumerate(names)}
out = {'n': names,
       'g': {g: sorted({ix[nom(i)] for i in s}) for g, s in G.items()},
       'e': {g: {str(p): sorted({ix[nom(i)] for i in s if nom(i) in ix}) for p, s in sorted(enc[v].items())} for g, v in V.items()}}
json.dump(out, sys.stdout, ensure_ascii=False, separators=(',', ':'))
