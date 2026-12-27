"""Export the Chapter 13 Hyper extract and build the static dashboard dataset."""
import argparse
import csv
import hashlib
import json
import math
import shutil
import tempfile
import unicodedata
import xml.etree.ElementTree as ET
from collections import Counter
from contextlib import ExitStack
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORKBOOK = ROOT / "CH13_Web_Analytics_v2/CH13_Web_Analytics.twb"
COLUMNS = ["City", "Country", "Date", "Landing Page", "Landing Page (group)",
           "Latitude", "Longitude", "Avg. Session Duration", "Pageviews", "Users"]
UNKNOWN = {"", "(not set)", "(not provided)", "(none)"}


def clean_name(value):
    return unicodedata.normalize("NFC", value.strip()) if value is not None else None


def known(value):
    return value is not None and value.casefold() not in UNKNOWN


def valid_point(city, lat, lon):
    return (known(city) and lat is not None and lon is not None
            and -90 <= lat <= 90 and -180 <= lon <= 180 and (lat, lon) != (0, 0))


def profile(rows):
    missing = {k: 0 for k in COLUMNS}
    summary = {}
    for col, name in enumerate(COLUMNS):
        values = [r[col] for r in rows if r[col] is not None]
        missing[name] = len(rows) - len(values)
        if col >= 5 and values:
            summary[name] = [min(values), max(values)]
    dates = [str(r[2])[:10] for r in rows]
    return dict(rows=len(rows), nulls=missing, distinct={k: len({r[i] for r in rows if r[i] is not None})
                for i, k in enumerate(COLUMNS)}, duplicates_extra=len(rows)-len(set(rows)),
                numeric_ranges=summary, date_range=[min(dates), max(dates)],
                pageviews=sum(r[8] or 0 for r in rows), users=sum(r[9] or 0 for r in rows),
                thursday=sum(r[8] or 0 for r,d in zip(rows,dates) if date.fromisoformat(d).weekday()==3))


def dictionary_id(index, value):
    if value not in index:
        index[value] = len(index)
    return index[value]


# Reviewed against the gazetteers. Reuse only the unique coordinate pair actually
# recorded for this exact (city, country) in the extract.
REVIEWED = {
    ("Cayuga", "Canada"): "https://geonames.nrcan.gc.ca/search-place-names/unique?id=FDKBT",
    ("Amsterdam Airport Schiphol", "Netherlands"): "https://www.geonames.org/6296680/",
}


def resolve_locations(rows):
    observed = {key: set() for key in REVIEWED}
    for city, country, _, _, _, lat, lon, *_ in rows:
        if (city, country) in observed and valid_point(city, lat, lon):
            observed[city, country].add((lat, lon))
    resolved, log = [], {}
    for row in rows:
        key = row[:2]
        lat, lon = row[5:7]
        if (lat is None or lon is None) and all(known(v) for v in key):
            points = observed.get(key, set())
            entry = log.setdefault(key, dict(city=key[0], country=key[1], rows=0,
                                             views=0, reference=REVIEWED.get(key)))
            entry["rows"] += 1
            entry["views"] += row[8] or 0
            if len(points) == 1:
                point = next(iter(points))
                if all(v is None or v == p for v, p in zip((lat, lon), point)):
                    row = (*row[:5], *point, *row[7:])
                    entry["coordinates"] = point
        resolved.append(row)
    return resolved, list(log.values())


def build(rows, topics):
    locations, pages, groups, content = {}, {}, {}, {}
    days = {}
    quality = Counter()
    for city, country, day, page, group, lat, lon, duration, views, users in rows:
        slot = days.setdefault(day, {})
        location = dictionary_id(locations, (city, country, lat, lon))
        page_id = dictionary_id(pages, page)
        group_id = dictionary_id(groups, group)
        entry = dictionary_id(content, (page_id, group_id))
        measures = slot.setdefault((location, entry), [0, 0])
        measures[0] += views or 0
        measures[1] += users or 0
        for issue, flag in {
            "unknown_city": not known(city), "unknown_country": not known(country),
            "unknown_page": not known(page), "unknown_topic": not known(group),
            "zero_coordinate_pair": (lat, lon) == (0, 0),
            "invalid_coordinate": any(v is not None and (not math.isfinite(v) or abs(v)>limit)
                                      for v,limit in [(lat,90),(lon,180)]),
            "missing_coordinate": lat is None or lon is None,
            "unmapped": not valid_point(city,lat,lon),
            "negative_metric": any(v is not None and v<0 for v in [duration,views,users]),
            "users_above_pageviews": users is not None and views is not None and users>views,
        }.items():
            if flag:
                quality[issue] += 1
            else:
                quality.setdefault(issue, 0)
        if not valid_point(city,lat,lon):
            quality["unmapped_pageviews"] += views or 0
    packed_days = []
    for day, cells in sorted(days.items()):
        facts = []
        for (location, entry), (views, users) in sorted(cells.items()):
            facts.extend((location, entry, views, users))
        packed_days.append([day, facts])
    return dict(locations=list(locations), pages=list(pages), groups=list(groups),
                content=list(content), topics=topics, days=packed_days), quality


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--from-csv", action="store_true", help="Rebuild only analytics.json from the existing CSV")
    args = parser.parse_args()
    workbook = ET.parse(WORKBOOK)
    source = WORKBOOK.parent / workbook.find(".//extract/connection").get("dbname")
    members = workbook.findall(".//worksheet[@name='Topic Areas']//filter/groupfilter/groupfilter[@function='member']")
    topics = [json.loads(m.get("member")) for m in members]
    if not topics:
        raise ValueError("Missing Topic Areas filter")
    if args.from_csv:
        with (ROOT / "data/web_analytics.csv").open(encoding="utf-8-sig", newline="") as f:
            reader = csv.reader(f)
            if next(reader) != COLUMNS:
                raise ValueError("Unexpected CSV columns")
            rows = [(clean_name(city or None), clean_name(country or None), day, page or None, group or None,
                     float(lat) if lat else None, float(lon) if lon else None, float(duration) if duration else None,
                     int(views) if views else None, int(users) if users else None)
                    for city, country, day, page, group, lat, lon, duration, views, users in reader]
        mapped, _ = resolve_locations(rows)
        payload, _ = build(mapped, topics)
        target = ROOT / "data/analytics.json"
        with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as temp:
            staged = Path(temp.name)
        try:
            staged.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":"), allow_nan=False), encoding="utf-8")
            staged.replace(target)
        finally:
            staged.unlink(missing_ok=True)
        return
    from tableauhyperapi import Connection, HyperProcess, TableName, Telemetry
    with tempfile.TemporaryDirectory() as tmp:
        # Hyper may create sidecar files. Open a private copy of the workbook extract.
        copy = Path(tmp) / source.name
        shutil.copyfile(source, copy)
        with HyperProcess(Telemetry.DO_NOT_SEND_USAGE_DATA_TO_TABLEAU,
                          parameters={"log_config": ""}) as hyper:
            with Connection(hyper.endpoint, copy) as conn:
                table = TableName("Extract", "Extract")
                schema = {c.name.unescaped: str(c.type) for c in conn.catalog.get_table_definition(table).columns}
                if set(COLUMNS) != set(schema):
                    raise ValueError(f"Unexpected schema: {schema}")
                fields = ", ".join(f'"{c}"' for c in COLUMNS)
                raw = [tuple(r) for r in conn.execute_list_query(f"SELECT {fields} FROM {table} ORDER BY {fields}")]
    clean = []
    for city,country,day,page,group,lat,lon,duration,views,users in raw:
        clean.append((clean_name(city),clean_name(country),str(day)[:10],page,group,
                      lat,lon,duration,views,users))
    before, after = profile(raw), profile(clean)
    checks = (after["rows"], after["pageviews"], after["users"], after["thursday"])
    if checks != (71892, 174828, 81938, 31996):
        raise ValueError(f"Unexpected Chapter 13 control totals: {checks}")
    mapped, reviewed = resolve_locations(clean)
    payload, issues = build(mapped, topics)
    mapped_profile = profile(mapped)
    for field in ("rows", "pageviews", "users", "thursday", "date_range"):
        if before[field] != after[field] or after[field] != mapped_profile[field]:
            raise ValueError(f"Changed control total: {field}")
    viewed_pages = {r[3] for r in clean if known(r[3]) and (r[8] or 0) > 0}
    if len(viewed_pages) != 565 or after["date_range"] != ["2015-08-01", "2016-07-15"]:
        raise ValueError("Unexpected landing page count or observation window")
    buckets = {}
    for column in ("City", "Country", "Landing Page"):
        missing = [r for r in clean if not known(r[COLUMNS.index(column)])]
        buckets[column] = dict(rows=len(missing), pageviews=sum(r[8] or 0 for r in missing),
                               users=sum(r[9] or 0 for r in missing))
    audit = dict(source=str(source.relative_to(ROOT)), sha256=hashlib.sha256(source.read_bytes()).hexdigest(),
                 schema=schema, before=before, csv_profile=after, after=mapped_profile,
                 issues=issues, coordinate_review=reviewed, unknown_buckets=buckets,
                 viewed_pages=len(viewed_pages),
                 normalized_names=sum(r[:2] != s[:2] for r,s in zip(raw,clean)),
                 known_pages=sum(known(p) for p in payload["pages"]), observed_days=len(payload["days"]))
    out = ROOT / "data"
    out.mkdir(exist_ok=True)
    with ExitStack() as cleanup:
        staged = {}
        for name in ("web_analytics.csv", "audit.json", "analytics.json"):
            with tempfile.NamedTemporaryFile(dir=out, delete=False) as handle:
                staged[name] = Path(handle.name)
                cleanup.callback(staged[name].unlink, missing_ok=True)
        with staged["web_analytics.csv"].open("w", encoding="utf-8-sig", newline="") as f:
            writer = csv.writer(f)
            writer.writerow(COLUMNS)
            writer.writerows(clean)
        staged["audit.json"].write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding="utf-8")
        staged["analytics.json"].write_text(json.dumps(payload,ensure_ascii=False,separators=(",",":"),
                                                         allow_nan=False),encoding="utf-8")
        for name, path in staged.items():
            path.replace(out / name)
    print(json.dumps(dict(checks=checks, issues=issues, pages=audit["known_pages"]),ensure_ascii=True))


if __name__ == "__main__":
    main()

