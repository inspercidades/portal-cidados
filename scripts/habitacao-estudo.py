# /// script
# requires-python = ">=3.12"
# dependencies = ["pyarrow==26.0.1", "numpy==2.5.5", "pyproj==3.8.0"]
# ///
"""Gera os dados da história de habitação a partir do repositório do estudo.

Lê os resultados do Cities Spatial Model publicados por Vitor T. Carboni
(https://github.com/vitortheodorocarboni/transporte_versus_adensamento) e o
geojson de zonas OD do portal, e escreve três JSONs em
src/app/[lang]/(app)/historias/(stories)/habitacao/data/estudo/:

  zonas.json   um registro por zona OD (343), com os valores que o mapa pinta
  linha6.json  traçado e as 15 estações da Linha 6-Laranja
  resumo.json  números agregados do estudo, usados no texto e nos testes

Uso (na raiz do portal):

  uv run scripts/habitacao-estudo.py --estudo ~/insper-projects/transporte_versus_adensamento

O resultado é determinístico: rodar de novo sobre o mesmo commit do estudo
gera arquivos idênticos.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import subprocess
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

import numpy as np
import pyarrow.parquet as pq
from pyproj import Transformer

PORTAL = Path(__file__).resolve().parent.parent
STORY = PORTAL / "src/app/[lang]/(app)/historias/(stories)/habitacao"
OUT = STORY / "data/estudo"
ZONES_GEOJSON = PORTAL / "public/historias/habitacao/data/zonas_od_sp.geojson"

# Classes das camadas de bem-estar no projeto QGIS versionado pelo autor.
# Ler do projeto torna a classificação auditável e evita transcrever os
# intervalos de legendas que estão embutidas como imagem no PDF.
WELFARE_LAYERS = {
    "transport": "Transporte bem-estar",
    "land_use": "Adensamento bem-estar",
}
# Raio, em torno da Sé, usado nas afirmações sobre o centro.
CENTER_RADIUS_KM = 5
FAR_RADIUS_KM = 10
# Estações do "trecho central" da Linha 6 (São Joaquim a Santa Marina) e do
# "trecho norte" (Freguesia do Ó a Brasilândia), pela ordem do GTFS.
CENTRAL_STOPS = range(1, 11)
FIRST_STOPS = range(1, 5)
# Tolerância da simplificação do traçado, em metros.
PATH_TOLERANCE_M = 8

UTM = Transformer.from_crs(31983, 4326, always_xy=True)
TO_UTM = Transformer.from_crs(4326, 31983, always_xy=True)


# ── leitura ──────────────────────────────────────────────────────────────


def read(path: Path, *, geometry: bool = False) -> dict[str, list]:
    table = pq.read_table(path)
    cols = [c for c in table.column_names if geometry or c != "geometry"]
    return {c: table.column(c).to_pylist() for c in cols}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def welfare_classes(path: Path) -> dict[str, list[float]]:
    with zipfile.ZipFile(path) as archive:
        document = ET.fromstring(archive.read("everything.qgs"))
    result = {}
    for code, name in WELFARE_LAYERS.items():
        layer = next(
            node for node in document.findall(".//maplayer")
            if node.findtext("layername") == name
        )
        renderer = layer.find("renderer-v2")
        if renderer is None or renderer.get("attr") != "welfare":
            raise SystemExit(f"classificação de bem-estar ausente: {name}")
        ranges = renderer.findall("ranges/range")
        breaks = [float(ranges[0].get("lower"))]
        breaks.extend(float(item.get("upper")) for item in ranges)
        if len(ranges) != 5 or not all(a < b for a, b in zip(breaks, breaks[1:])):
            raise SystemExit(f"classes inválidas: {name}")
        result[code] = breaks
    return result


def zone_number(zona: str) -> int:
    return int(zona.removeprefix("od_"))


def ring_centroid(ring: list[tuple[float, float]]) -> tuple[float, float]:
    x = np.array([p[0] for p in ring])
    y = np.array([p[1] for p in ring])
    cross = x[:-1] * y[1:] - x[1:] * y[:-1]
    area = cross.sum() / 2
    return (
        float(((x[:-1] + x[1:]) * cross).sum() / (6 * area)),
        float(((y[:-1] + y[1:]) * cross).sum() / (6 * area)),
    )


def km_between(a: tuple[float, float], b: tuple[float, float]) -> float:
    lat = math.radians((a[1] + b[1]) / 2)
    dx = (a[0] - b[0]) * 111.32 * math.cos(lat)
    dy = (a[1] - b[1]) * 110.574
    return math.hypot(dx, dy)


# ── utilidades numéricas ──────────────────────────────────────────────────


def class_of(value: float, breaks: list[float]) -> int:
    """Índice da classe [breaks[i], breaks[i+1]]. Valores na fronteira sobem."""
    inner = breaks[1:-1]
    return int(np.searchsorted(inner, value, side="right"))


def irr(annual: float, cost: float, years: int) -> float:
    lo, hi = 1e-6, 1.0
    for _ in range(200):
        mid = (lo + hi) / 2
        value = annual * (1 - (1 + mid) ** -years) / mid - cost
        lo, hi = (mid, hi) if value > 0 else (lo, mid)
    return (lo + hi) / 2


def r(value: float, digits: int) -> float:
    return float(round(value, digits))


def simplify(points: np.ndarray, tolerance: float) -> np.ndarray:
    """Douglas-Peucker em coordenadas métricas."""
    if len(points) < 3:
        return points
    start, end = points[0], points[-1]
    seg = end - start
    length = np.hypot(*seg) or 1.0
    rel = points - start
    dist = np.abs(seg[0] * rel[:, 1] - seg[1] * rel[:, 0]) / length
    i = int(dist.argmax())
    if dist[i] <= tolerance:
        return np.array([start, end])
    left = simplify(points[: i + 1], tolerance)
    right = simplify(points[i:], tolerance)
    return np.vstack([left[:-1], right])


def project_on_path(path: np.ndarray, point: np.ndarray) -> tuple[int, float]:
    """Segmento e fração t do ponto do caminho mais próximo de `point`."""
    best = (math.inf, 0, 0.0)
    for i in range(len(path) - 1):
        a, b = path[i], path[i + 1]
        ab = b - a
        t = float(np.clip(np.dot(point - a, ab) / (np.dot(ab, ab) or 1), 0, 1))
        d = float(np.hypot(*(a + ab * t - point)))
        if d < best[0]:
            best = (d, i, t)
    return best[1], best[2]


# ── construção ───────────────────────────────────────────────────────────


def build(study: Path) -> None:
    data = study / "data"
    sources: dict[str, Path] = {
        "od_complete": data / "processed/final_dataset/od_complete.parquet",
        "transport_variation": data / "results/transport_scenario/transport_variation.parquet",
        "land_use_variation": data / "results/land_use_scenario/land_use_variation.parquet",
        "scenario_comparison": data / "results/policy_comparison/scenario_comparison.parquet",
        "scenario_comparison_summary": data / "results/policy_comparison/scenario_comparison_summary.parquet",
        "compensating_variation": data / "results/policy_comparison/compensating_variation.parquet",
        "benefit_cost_ratio": data / "results/policy_comparison/benefit_cost_ratio.parquet",
        "welfare_decomposition_aggregate": data / "results/policy_comparison/welfare_decomposition_aggregate.parquet",
        "affected_zones": data / "processed/interventions/land_use_intervention/affected_zones.parquet",
        "counterfactual_density": data / "processed/interventions/land_use_intervention/counterfactual_density.parquet",
        "sinapi": data / "processed/interventions/land_use_intervention/sinapi_sp_2025_m2_cost.parquet",
        "line6_stations": data / "processed/interventions/transport_intervention/line_6/line6_stations.parquet",
        "line6_line": data / "processed/interventions/transport_intervention/line_6/line6_line.parquet",
        "qgis": study / "qgis/projects/everything.qgz",
    }
    for name, path in sources.items():
        if not path.exists():
            raise SystemExit(f"arquivo do estudo ausente: {name} ({path})")

    classes = welfare_classes(sources["qgis"])

    commit = subprocess.run(
        ["git", "-C", str(study), "rev-parse", "HEAD"],
        capture_output=True,
        text=True,
        check=False,
    ).stdout.strip()
    meta = {
        "estudo": "https://github.com/vitortheodorocarboni/transporte_versus_adensamento",
        "commit": commit or None,
        "gerador": "scripts/habitacao-estudo.py",
        "geometriaPortal": {
            "caminho": str(ZONES_GEOJSON.relative_to(PORTAL)),
            "sha256": sha256(ZONES_GEOJSON),
        },
        "arquivos": {
            name: {
                "caminho": str(path.relative_to(study)),
                "sha256": sha256(path),
            }
            for name, path in sources.items()
        },
    }

    # Geometrias do portal: só nome e centroide; a geometria fica no geojson.
    portal = json.loads(ZONES_GEOJSON.read_text())
    names: dict[int, str] = {}
    centroids: dict[int, tuple[float, float]] = {}
    for feature in portal["features"]:
        geom = feature["geometry"]
        ring = geom["coordinates"][0] if geom["type"] == "Polygon" else geom["coordinates"][0][0]
        zid = int(feature["properties"]["id"])
        names[zid] = feature["properties"]["nome"]
        centroids[zid] = ring_centroid(ring)

    od = read(sources["od_complete"], geometry=True)
    ids = [zone_number(z) for z in od["zona"]]
    if sorted(ids) != sorted(names):
        raise SystemExit("as zonas do estudo e do geojson do portal não coincidem")

    # Confere que o id é a mesma zona nos dois lados: centroides a menos de 50 m.
    worst = 0.0
    for zid, polygons in zip(ids, od["geometry"]):
        ring = [(p["x"], p["y"]) for p in polygons[0][0]]
        cx, cy = ring_centroid(ring)
        lng, lat = UTM.transform(cx, cy)
        worst = max(worst, km_between((lng, lat), centroids[zid]) * 1000)
    if worst > 50:
        raise SystemExit(f"geometrias divergem entre estudo e portal ({worst:.0f} m)")
    meta["centroide_max_diferenca_m"] = r(worst, 1)

    base = {
        zone_number(z): {
            "residents": od["residents"][i],
            "workplaces": od["workplaces"][i],
            "land_area_ha": od["land_area_ha"][i],
            "price": od["price"][i],
            "sample": bool(od["sample"][i]),
        }
        for i, z in enumerate(od["zona"])
    }
    sample_ids = sorted(z for z, row in base.items() if row["sample"])

    def by_zone(path: Path, *cols: str) -> dict[int, dict]:
        rows = read(path)
        return {
            zone_number(z): {c: rows[c][i] for c in cols}
            for i, z in enumerate(rows["zona"])
        }

    var_cols = ("welfare", "residents", "workplaces", "floorspace_price", "wage")
    transport = by_zone(sources["transport_variation"], *var_cols)
    land_use = by_zone(sources["land_use_variation"], *var_cols)
    comparison = by_zone(sources["scenario_comparison"], "advantage")
    densified = {zone_number(z) for z in read(sources["affected_zones"])["zona"]}
    density = read(sources["counterfactual_density"])
    rates = [
        c / b
        for c, b, a in zip(
            density["counterfactual_density"],
            density["baseline_density"],
            density["affected"],
        )
        if a
    ]
    for table in (transport, land_use, comparison):
        if sorted(table) != sample_ids:
            raise SystemExit("resultados do modelo fora das 325 zonas da amostra")

    # Densidades e decis (sobre a amostra de 325 zonas, como no estudo).
    mora = {z: base[z]["residents"] / base[z]["land_area_ha"] for z in sample_ids}
    trab = {z: base[z]["workplaces"] / base[z]["land_area_ha"] for z in sample_ids}
    mora_breaks = np.quantile(list(mora.values()), np.linspace(0, 1, 11), method="linear").tolist()
    trab_breaks = np.quantile(list(trab.values()), np.linspace(0, 1, 11), method="linear").tolist()

    advantage_code = {"transport": "transporte", "land_use": "adensamento", "tie": "empate"}
    zones = []
    for zid in sorted(names):
        row = {"id": zid, "nome": names[zid], "amostra": base[zid]["sample"]}
        if base[zid]["sample"]:
            t, a = transport[zid]["welfare"], land_use[zid]["welfare"]
            row.update(
                {
                    "moradoresHa": r(mora[zid], 2),
                    "empregosHa": r(trab[zid], 2),
                    "decilMoradia": class_of(mora[zid], mora_breaks),
                    "decilEmprego": class_of(trab[zid], trab_breaks),
                    "bemEstarTransporte": r(t, 4),
                    "classeTransporte": class_of(t, classes["transport"]),
                    "bemEstarAdensamento": r(a, 4),
                    "classeAdensamento": class_of(a, classes["land_use"]),
                    "adensada": zid in densified,
                    "vantagem": advantage_code[comparison[zid]["advantage"]],
                }
            )
        zones.append(row)

    # ── Linha 6 ──────────────────────────────────────────────────────────
    stations_raw = read(sources["line6_stations"])
    order = np.argsort(stations_raw["stop_id"])
    stations = []
    for i in order:
        name = stations_raw["stop_name"][i]
        name = "-".join(part[:1].upper() + part[1:] for part in name.split("-"))
        lng, lat = stations_raw["stop_lon"][i], stations_raw["stop_lat"][i]
        stations.append({"nome": name, "lng": r(lng, 6), "lat": r(lat, 6)})

    line = pq.read_table(sources["line6_line"]).column("geometry")[0].as_py()
    lnglat = np.array([(p["x"], p["y"]) for p in line])
    xy = np.column_stack(TO_UTM.transform(lnglat[:, 0], lnglat[:, 1]))
    first = np.array(TO_UTM.transform(stations[0]["lng"], stations[0]["lat"]))
    last = np.array(TO_UTM.transform(stations[-1]["lng"], stations[-1]["lat"]))
    if np.hypot(*(xy[0] - first)) > np.hypot(*(xy[-1] - first)):
        xy = xy[::-1]  # São Joaquim → Brasilândia, a ordem das estações
    full_km = float(np.hypot(*np.diff(xy, axis=0).T).sum() / 1000)
    # Usa só o trecho entre as projeções das duas estações terminais.
    # Não atribuímos um uso operacional aos trechos restantes da geometria.
    i0, t0 = project_on_path(xy, first)
    i1, t1 = project_on_path(xy, last)
    head = xy[i0] + (xy[i0 + 1] - xy[i0]) * t0
    tail = xy[i1] + (xy[i1 + 1] - xy[i1]) * t1
    clipped = np.vstack([head, xy[i0 + 1 : i1 + 1], tail])
    path_km = float(np.hypot(*np.diff(clipped, axis=0).T).sum() / 1000)
    simple = simplify(clipped, PATH_TOLERANCE_M)
    path_lng, path_lat = UTM.transform(simple[:, 0], simple[:, 1])
    linha6 = {
        "meta": {k: meta[k] for k in ("estudo", "commit", "gerador")},
        "comprimentoTracadoKm": r(full_km, 2),
        "comprimentoEntreTerminaisKm": r(path_km, 2),
        "estacoes": stations,
        "tracado": [[r(x, 6), r(y, 6)] for x, y in zip(path_lng, path_lat)],
    }

    # Zona OD que contém cada estação (para os números do texto).
    def contains(ring: list, point: tuple[float, float]) -> bool:
        inside = False
        for k in range(len(ring)):
            x1, y1 = ring[k - 1]
            x2, y2 = ring[k]
            if (y1 > point[1]) != (y2 > point[1]) and point[0] < (x2 - x1) * (
                point[1] - y1
            ) / (y2 - y1) + x1:
                inside = not inside
        return inside

    def zone_of(point: tuple[float, float]) -> int:
        for feature in portal["features"]:
            geom = feature["geometry"]
            polys = [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]
            if any(contains(poly[0], point) for poly in polys):
                return int(feature["properties"]["id"])
        raise SystemExit(f"estação fora das zonas OD: {point}")

    station_zone = [zone_of((s["lng"], s["lat"])) for s in stations]
    for s, zid in zip(stations, station_zone):
        s["zona"] = zid

    # ── Resumo ───────────────────────────────────────────────────────────
    def stats(values: list[float]) -> dict:
        arr = np.array(values)
        return {
            "media": r(arr.mean(), 4),
            "mediana": r(float(np.median(arr)), 4),
            "desvioPadrao": r(arr.std(ddof=1), 4),
            "minimo": r(arr.min(), 4),
            "maximo": r(arr.max(), 4),
            "zonasComGanho": int((arr > 0).sum()),
        }

    cv = read(sources["compensating_variation"])
    cv_by = {s: i for i, s in enumerate(cv["scenario"])}
    bcr = read(sources["benefit_cost_ratio"])
    summary_rows = read(sources["scenario_comparison_summary"])
    decomposition = read(sources["welfare_decomposition_aggregate"])
    m2_cost = read(sources["sinapi"])["m2_cost"][0]
    budget = 10.3e9

    def scenario(code: str, table: dict) -> dict:
        i = cv_by[code]
        annual = cv["annual_cv_total"][i]
        return {
            "bemEstarAgregado": r(cv["relative_welfare_change"][i] * 100, 4),
            "ganhoZonal": stats([table[z]["welfare"] for z in sample_ids]),
            "variacaoCompensatoriaAnualPorTrabalhador": r(cv["annual_cv_per_worker"][i], 2),
            "variacaoCompensatoriaAnualTotal": r(annual, 0),
            "beneficioCusto": [
                {
                    "horizonteAnos": int(h),
                    "taxaDesconto": r(d, 2),
                    "razao": r(v, 4),
                }
                for s, h, d, v in zip(
                    bcr["scenario"], bcr["horizon"], bcr["discount_rate"], bcr["benefit_cost_ratio"]
                )
                if s == code
            ],
            # A TIR não está no repositório: é a taxa que zera o valor presente
            # de um fluxo anual constante contra o custo (Tabela 4 do artigo).
            "tir": {str(h): r(irr(annual, budget, h) * 100, 2) for h in (20, 30, 50)},
            "canais": {
                channel: r(value, 4)
                for channel, value in zip(decomposition["channel"], decomposition[code])
            },
        }

    sel = lambda ids_, key, table: [table[z][key] for z in ids_]  # noqa: E731
    dist_se = {z: km_between(centroids[z], centroids[1]) for z in sample_ids}
    total_res = sum(base[z]["residents"] for z in sample_ids)
    total_jobs = sum(base[z]["workplaces"] for z in sample_ids)
    total_land = sum(base[z]["land_area_ha"] for z in sample_ids)
    near = [z for z in sample_ids if dist_se[z] <= CENTER_RADIUS_KM]
    far = [z for z in sample_ids if dist_se[z] > FAR_RADIUS_KM]
    top_jobs = [z for z in sample_ids if class_of(trab[z], trab_breaks) == 9]
    top_homes = [z for z in sample_ids if class_of(mora[z], mora_breaks) == 9]
    prices = [base[z]["price"] for z in sample_ids]

    central = sorted({station_zone[i - 1] for i in CENTRAL_STOPS})
    first_zones = sorted({station_zone[i - 1] for i in FIRST_STOPS})
    affected = sorted(densified)

    summary = {
        "meta": meta,
        "zonas": {
            "geometria": len(names),
            "amostra": len(sample_ids),
            "foraDaAmostra": sorted(set(names) - set(sample_ids)),
        },
        "legendas": {
            "moradoresHa": [r(b, 4) for b in mora_breaks],
            "empregosHa": [r(b, 4) for b in trab_breaks],
            "bemEstarTransporte": [r(b, 6) for b in classes["transport"]],
            "bemEstarAdensamento": [r(b, 6) for b in classes["land_use"]],
        },
        "cidade": {
            "raioCentroKm": CENTER_RADIUS_KM,
            "raioLongeKm": FAR_RADIUS_KM,
            "centroEmpregosPct": r(sum(base[z]["workplaces"] for z in near) / total_jobs * 100, 2),
            "centroMoradoresPct": r(sum(base[z]["residents"] for z in near) / total_res * 100, 2),
            "longeMoradoresPct": r(sum(base[z]["residents"] for z in far) / total_res * 100, 2),
            "decilTopoEmpregos": {
                "zonas": len(top_jobs),
                "empregosPct": r(sum(base[z]["workplaces"] for z in top_jobs) / total_jobs * 100, 2),
                "terrenoPct": r(sum(base[z]["land_area_ha"] for z in top_jobs) / total_land * 100, 2),
                "distanciaMaxSeKm": r(max(dist_se[z] for z in top_jobs), 2),
            },
            "decilTopoMoradia": {
                "zonas": len(top_homes),
                "distanciaMediaSeKm": r(float(np.mean([dist_se[z] for z in top_homes])), 2),
            },
            "precoM2Mediana": r(float(np.median(prices)), 0),
            "precoM2MedianaCentro": r(float(np.median([base[z]["price"] for z in near])), 0),
        },
        "transporte": {
            **scenario("transport", transport),
            "estacoes": len(stations),
            "zonasMoradores35": [
                {"id": z, "nome": names[z], "moradores": r(transport[z]["residents"], 2)}
                for z in sample_ids
                if transport[z]["residents"] > 35
            ],
            "trechoCentral": [
                {
                    "id": z,
                    "nome": names[z],
                    "empregos": r(transport[z]["workplaces"], 2),
                    "precoM2": r(transport[z]["floorspace_price"], 2),
                    "moradores": r(transport[z]["residents"], 2),
                }
                for z in central
            ],
            "primeirasEstacoesMoradores": r(
                float(np.mean(sel(first_zones, "residents", transport))), 2
            ),
        },
        "adensamento": {
            **scenario("land_use", land_use),
            "zonasAdensadas": [{"id": z, "nome": names[z]} for z in affected],
            "taxaAdensamento": r(float(np.mean(rates)) - 1, 4),
            "custoM2Sinapi": r(m2_cost, 2),
            "areaAdicionalM2": r(budget / m2_cost, 0),
            "zonasAdensadasMedia": {
                key: r(float(np.mean(sel(affected, src, land_use))), 2)
                for key, src in (
                    ("moradores", "residents"),
                    ("empregos", "workplaces"),
                    ("precoM2", "floorspace_price"),
                    ("salario", "wage"),
                    ("bemEstar", "welfare"),
                )
            },
            "precoM2MediaCidade": r(float(np.mean(sel(sample_ids, "floorspace_price", land_use))), 2),
            "zonasPrecoCai": int(sum(1 for z in sample_ids if land_use[z]["floorspace_price"] < 0)),
            "bemEstarDemaisZonasMax": r(
                max(land_use[z]["welfare"] for z in sample_ids if z not in densified), 4
            ),
        },
        "comparacao": {
            advantage_code[a]: int(n)
            for a, n in zip(summary_rows["advantage"], summary_rows["zones"])
        },
        "orcamento": budget,
    }

    OUT.mkdir(parents=True, exist_ok=True)
    outputs = {
        "zonas.json": {
            "meta": {k: meta[k] for k in ("estudo", "commit", "gerador")},
            "zonas": zones,
        },
        "linha6.json": linha6,
        "resumo.json": summary,
    }
    for name, value in outputs.items():
        (OUT / name).write_text(json.dumps(value, ensure_ascii=False, allow_nan=False, indent=2) + "\n")
    # Mesma formatação do resto do repositório, para o `npm run lint` passar.
    subprocess.run(
        ["npx", "--no-install", "biome", "format", "--write", *(str(OUT / n) for n in outputs)],
        cwd=PORTAL,
        check=True,
        capture_output=True,
    )
    print(f"ok: {len(zones)} zonas, {len(stations)} estações, traçado {path_km:.2f} km ({len(simple)} pontos)")
    print(f"commit do estudo: {commit}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--estudo",
        type=Path,
        default=Path.home() / "insper-projects/transporte_versus_adensamento",
        help="raiz do repositório transporte_versus_adensamento",
    )
    build(parser.parse_args().estudo.expanduser())
