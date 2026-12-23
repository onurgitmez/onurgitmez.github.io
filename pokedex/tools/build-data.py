#!/usr/bin/env python3
"""Downloads everything the Pokédex needs from PokeAPI into ../data.

Run again only when new Pokémon come out:  python3 pokedex/tools/build-data.py
"""
import json
import re
import time
import urllib.request
from pathlib import Path

API = "https://graphql.pokeapi.co/v1beta2"
OUT = Path(__file__).resolve().parent.parent / "data"
EN = 9
CHUNK = 100
# Spin-off or remake rule sets whose move lists are not comparable.
SKIP_VERSION_GROUPS = [12, 13, 19, 24, 28, 29, 30, 31, 32]
STATS = ["hp", "attack", "defense", "special-attack", "special-defense", "speed"]
METHODS = {1: "l", 2: "e", 3: "t", 4: "m"}


def query(q):
    body = json.dumps({"query": "query{%s}" % q}).encode()
    for attempt in range(4):
        try:
            req = urllib.request.Request(API, body, {
                "Content-Type": "application/json", "User-Agent": "pokedex-build"})
            with urllib.request.urlopen(req, timeout=240) as res:
                out = json.load(res)
            if "errors" in out:
                raise SystemExit(out["errors"])
            return out["data"]
        except OSError:
            if attempt == 3:
                raise
            time.sleep(5 * (attempt + 1))


def title(slug):
    return " ".join(w.capitalize() for w in slug.split("-"))


def clean(text):
    return re.sub(r"\s+", " ", text.replace("\u00ad\n", "").replace("\f", " ")).strip()


def first(rows, key, default=""):
    return rows[0][key] if rows else default


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def how_evolves(e):
    """One evolution rule as a short English phrase."""
    trigger = e["evolutiontrigger"]["name"]
    parts = []
    if trigger == "level-up":
        parts.append(f"Level {e['min_level']}" if e["min_level"] else "Level up")
    elif trigger == "use-item":
        parts.append(f"Use {title(e['item']['name'])}" if e["item"] else "Use item")
    elif trigger == "trade":
        parts.append("Trade")
    else:
        parts.append(title(trigger))
    if e["ItemByHeldItemId"]:
        parts.append(f"holding {title(e['ItemByHeldItemId']['name'])}")
    if e["min_happiness"]:
        parts.append("with high friendship")
    if e["min_affection"]:
        parts.append("with high affection")
    if e["min_beauty"]:
        parts.append("with high beauty")
    if e["move"]:
        parts.append(f"knowing {title(e['move']['name'])}")
    if e["type"]:
        parts.append(f"knowing a {title(e['type']['name'])} move")
    if e["location"]:
        parts.append(f"at {title(e['location']['name'])}")
    if e["time_of_day"]:
        parts.append(f"({e['time_of_day']})")
    if e["gender_id"]:
        parts.append("(female)" if e["gender_id"] == 1 else "(male)")
    if e["needs_overworld_rain"]:
        parts.append("in rain")
    if e["turn_upside_down"]:
        parts.append("holding console upside down")
    return " ".join(parts)


def main():
    print("types, species, Pokémon…")
    base = query(f"""
      type(where:{{id:{{_lte:18}}}},order_by:{{id:asc}}){{id name}}
      typeefficacy(where:{{damage_type_id:{{_lte:18}},target_type_id:{{_lte:18}}}}){{damage_type_id target_type_id damage_factor}}
    """)
    species = query(f"""
      pokemonspecies(order_by:{{id:asc}}){{
        id name generation_id evolution_chain_id evolves_from_species_id
        capture_rate gender_rate is_legendary is_mythical is_baby
        pokemonspeciesnames(where:{{language_id:{{_eq:{EN}}}}}){{name genus}}
        pokemonspeciesflavortexts(where:{{language_id:{{_eq:{EN}}}}},order_by:{{version_id:desc}},limit:1){{flavor_text}}
        pokemonevolutions{{
          min_level min_happiness min_affection min_beauty time_of_day gender_id
          needs_overworld_rain turn_upside_down
          evolutiontrigger{{name}} item{{name}} ItemByHeldItemId{{name}}
          move{{name}} type{{name}} location{{name}}
        }}
      }}
    """)["pokemonspecies"]
    mons = query(f"""
      pokemon(order_by:{{id:asc}}){{
        id name height weight pokemon_species_id is_default
        pokemontypes(order_by:{{slot:asc}}){{type{{name}}}}
        pokemonstats{{base_stat stat{{name}}}}
        pokemonabilities(order_by:{{slot:asc}}){{ability_id is_hidden}}
        pokemonforms(order_by:{{form_order:asc}},limit:1){{
          pokemonformnames(where:{{language_id:{{_eq:{EN}}}}}){{name pokemon_name}}
        }}
      }}
    """)["pokemon"]

    print("abilities and moves…")
    abilities = query(f"""
      ability{{id name
        abilitynames(where:{{language_id:{{_eq:{EN}}}}}){{name}}
        abilityeffecttexts(where:{{language_id:{{_eq:{EN}}}}}){{short_effect}}
        abilityflavortexts(where:{{language_id:{{_eq:{EN}}}}},order_by:{{version_group_id:desc}},limit:1){{flavor_text}}
      }}
    """)["ability"]
    moves = query(f"""
      move(where:{{type_id:{{_lte:18}}}}){{id name type_id power accuracy pp move_damage_class_id
        movenames(where:{{language_id:{{_eq:{EN}}}}}){{name}}
      }}
    """)["move"]

    type_names = [t["name"] for t in base["type"]]
    type_index = {t["id"]: i for i, t in enumerate(base["type"])}
    # chart[attacker][defender] = damage multiplier
    chart = [[1] * len(type_names) for _ in type_names]
    for row in base["typeefficacy"]:
        chart[type_index[row["damage_type_id"]]][type_index[row["target_type_id"]]] = row["damage_factor"] / 100

    by_species = {}
    for p in mons:
        by_species.setdefault(p["pokemon_species_id"], []).append(p)

    core, details, chains = [], {}, {}
    for s in species:
        sid = s["id"]
        names = s["pokemonspeciesnames"]
        name = first(names, "name", title(s["name"]))
        forms, form_details = [], []
        for p in sorted(by_species.get(sid, []), key=lambda p: (not p["is_default"], p["id"])):
            stats = {x["stat"]["name"]: x["base_stat"] for x in p["pokemonstats"]}
            types = [type_names.index(x["type"]["name"]) for x in p["pokemontypes"]]
            if not stats or not types:
                continue
            fnames = p["pokemonforms"][0]["pokemonformnames"] if p["pokemonforms"] else []
            label = first(fnames, "pokemon_name") or first(fnames, "name")
            if not label:
                label = name if p["is_default"] else title(p["name"])
            elif name.lower() not in label.lower():
                label = f"{name} ({label})"
            forms.append([p["id"], label, types, [stats.get(k, 0) for k in STATS]])
            form_details.append({
                "h": p["height"], "w": p["weight"],
                "a": [[a["ability_id"], int(a["is_hidden"])] for a in p["pokemonabilities"]],
            })
        if not forms:
            continue
        flags = (1 if s["is_legendary"] else 0) | (2 if s["is_mythical"] else 0) | (4 if s["is_baby"] else 0)
        core.append([sid, name, s["generation_id"], flags, forms])
        details[sid] = {
            "genus": first(names, "genus"),
            "text": clean(first(s["pokemonspeciesflavortexts"], "flavor_text")),
            "catch": s["capture_rate"], "female": s["gender_rate"],
            "chain": s["evolution_chain_id"], "forms": form_details,
        }
        evos = s["pokemonevolutions"]
        # Older games tied some evolutions to a place; prefer the portable rule.
        evos = [e for e in evos if not e["location"]] or evos
        # Affection was later replaced by friendship (Sylveon).
        evos = [e for e in evos if not e["min_affection"]] or evos
        rules = list(dict.fromkeys(how_evolves(e) for e in evos))
        chains.setdefault(s["evolution_chain_id"], []).append(
            [sid, s["evolves_from_species_id"], " or ".join(rules[:2]) if s["evolves_from_species_id"] else ""])

    write(OUT / "core.json", {"types": type_names, "chart": chart, "pokemon": core})
    for i in range(0, max(details) // CHUNK + 1):
        chunk = {k: v for k, v in details.items() if (k - 1) // CHUNK == i}
        if chunk:
            for v in chunk.values():
                v["family"] = chains[v["chain"]]
            write(OUT / "species" / f"{i}.json", chunk)

    write(OUT / "abilities.json", {
        a["id"]: [
            first(a["abilitynames"], "name", title(a["name"])),
            clean(first(a["abilityeffecttexts"], "short_effect")
                  or first(a["abilityflavortexts"], "flavor_text")),
        ] for a in abilities})
    write(OUT / "moves.json", {
        m["id"]: [
            first(m["movenames"], "name", title(m["name"])), type_index[m["type_id"]],
            m["move_damage_class_id"], m["power"], m["accuracy"], m["pp"],
        ] for m in moves})

    skip = ",".join(map(str, SKIP_VERSION_GROUPS))
    known_moves = {m["id"] for m in moves}
    species_ids = [row[0] for row in core]
    for i in range(0, max(species_ids) // CHUNK + 1):
        ids = [f[0] for row in core if (row[0] - 1) // CHUNK == i for f in row[4]]
        if not ids:
            continue
        id_list = ",".join(map(str, ids))
        # Newest game each Pokémon has a level-up list for.
        latest = query(f"""
          pokemon(where:{{id:{{_in:[{id_list}]}}}}){{id
            pokemonmoves(where:{{move_learn_method_id:{{_eq:1}},version_group_id:{{_nin:[{skip}]}}}},
                         order_by:{{version_group_id:desc}},limit:1){{version_group_id}}}}
        """)["pokemon"]
        groups = {}
        for p in latest:
            if p["pokemonmoves"]:
                groups.setdefault(p["pokemonmoves"][0]["version_group_id"], []).append(p["id"])
        learn = {}
        for group, members in groups.items():
            rows = query(f"""
              pokemonmove(where:{{pokemon_id:{{_in:[{",".join(map(str, members))}]}},
                version_group_id:{{_eq:{group}}},move_learn_method_id:{{_in:[1,2,3,4]}}}})
              {{pokemon_id move_id level move_learn_method_id}}
            """)["pokemonmove"]
            for r in rows:
                if r["move_id"] not in known_moves:
                    continue
                entry = learn.setdefault(r["pokemon_id"], {})
                value = [r["level"], r["move_id"]] if r["move_learn_method_id"] == 1 else r["move_id"]
                entry.setdefault(METHODS[r["move_learn_method_id"]], []).append(value)
        for entry in learn.values():
            for key, values in entry.items():
                entry[key] = sorted(values) if key == "l" else sorted(set(values))
        write(OUT / "moves" / f"{i}.json", learn)
        print(f"moves chunk {i}: {len(learn)} Pokémon")

    print(f"done: {len(core)} species, {sum(len(r[4]) for r in core)} forms")


if __name__ == "__main__":
    main()
