"""Compare the running dashboard to independent aggregates from the exported CSV."""
import csv
import json
import unicodedata
import functools
import http.server
import os
import math
import statistics
import threading
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FIELDS = ["City", "Country", "Date", "Landing Page", "Landing Page (group)", "Latitude",
          "Longitude", "Avg. Session Duration", "Pageviews", "Users"]


def audit_source(rows):
    audit = json.loads((ROOT / "data/audit.json").read_text(encoding="utf8"))
    data = json.loads((ROOT / "data/analytics.json").read_text(encoding="utf8"))
    profile = audit["csv_profile"]
    assert {k:sum(r[k] == "" for r in rows) for k in FIELDS} == profile["nulls"]
    assert len(rows) - len({tuple(r.values()) for r in rows}) == profile["duplicates_extra"]
    reviewed = {(v["city"],v["country"]):v["coordinates"] for v in audit["coordinate_review"] if "coordinates" in v}
    coords = {}
    facts = Counter()
    for r in rows:
        name, country = r["City"], r["Country"]
        assert all(unicodedata.normalize("NFC", v.strip()) == v for v in (name,country))
        assert all(math.isfinite(float(r[k])) and float(r[k]) >= 0 for k in FIELDS[-3:])
        lat, lon = (float(r[k]) if r[k] else None for k in ("Latitude","Longitude"))
        if lat is None or lon is None:
            lat, lon = reviewed.get((name,country), (lat,lon))
        if lat is not None and lon is not None:
            assert -90 <= lat <= 90 and -180 <= lon <= 180 and (lat,lon) != (0,0)
        coords.setdefault((name,country),set()).add((lat,lon))
        loc = (name or None,country or None,lat,lon)
        key = (r["Date"],loc,r["Landing Page"] or None,r["Landing Page (group)"] or None)
        for metric in ("Pageviews","Users"):
            facts[key,metric] += int(r[metric])
        r["position"] = (lat,lon)
    for day,packed in data["days"]:
        for i in range(0,len(packed),4):
            loc,entry,views,users = packed[i:i+4]
            page,group = data["content"][entry]
            key = (day,tuple(data["locations"][loc]),data["pages"][page],data["groups"][group])
            assert [facts.pop((key,k)) for k in ("Pageviews","Users")] == [views,users]
    assert not facts
    for r in rows:
        city = r["City"]
        if city and len(coords[city,r["Country"]]) > 1:
            lat,lon = r["position"]
            pos = "thiếu tọa độ"
            if lat is not None:
                pos = ", ".join(str(v).removesuffix(".0") for v in (lat,lon))
            city += " ["+pos+"]"
        r["city_label"] = city or "Không xác định"
    return profile


def oracle(rows, start, end, topics, *, country=None, city=None, topic=None, weekday=None):
    selected = []
    days, weeks, dow, countries, cities, groups, points = (Counter() for _ in range(7))
    articles = Counter()
    for r in rows:
        if not start <= r["Date"] <= end:
            continue
        day = date.fromisoformat(r["Date"])
        if weekday is not None and weekday != day.weekday():
            continue
        days.setdefault(r["Date"], 0)
        weeks.setdefault(day - timedelta(days=day.weekday()), 0)
        place = r["Country"] or "Không xác định"
        if country is not None and place != country:
            continue
        if city is not None and (r["city_label"], place) != city:
            continue
        if topic is not None and r["Landing Page (group)"] != topic:
            continue
        selected.append(r)
    pages, users, unmapped = set(), 0, 0
    for r in selected:
        d = date.fromisoformat(r["Date"])
        views = int(r["Pageviews"])
        users += int(r["Users"])
        days[d.isoformat()] += views
        weeks[d - timedelta(days=d.weekday())] += views
        dow[d.weekday()] += views
        country, city = r["Country"] or "Không xác định", r["City"]
        countries[country] += views
        cities[r["city_label"], country] += views
        lat, lon = r["position"]
        if city and lat is not None and lon is not None:
            points[r["city_label"],country,lat,lon] += views
        else:
            unmapped += views
        if views and r["Landing Page"]:
            pages.add(r["Landing Page"])
        if r["Landing Page (group)"] in topics:
            groups[r["Landing Page (group)"]] += views
            articles[r["Landing Page (group)"], r["Landing Page"] or "Không xác định"] += views
    return dict(kpi=[sum(days.values()),users,len(pages)], daily=[days[k] for k in sorted(days)],
                weeks=[weeks[k] for k in sorted(weeks)], dow=[dow[k] for k in range(7)],
                countries=dict(countries), cities=sorted([*k,v] for k,v in cities.items()),
                points=sorted([*k,v] for k,v in points.items()), groups=dict(groups), unmapped=unmapped,
                articles=sorted([*k,v] for k,v in articles.items()), hasMatches=bool(selected))


def run(page, url):
    import xml.etree.ElementTree as ET
    with (ROOT / "data/web_analytics.csv").open(encoding="utf-8-sig",newline="") as f:
        reader = csv.DictReader(f)
        assert reader.fieldnames == FIELDS
        rows = list(reader)
    profile = audit_source(rows)
    assert len(rows) == 71892
    workbook = ET.parse(next(ROOT.rglob("*.twb")))
    groups = {json.loads(n.get("member")) for n in workbook.findall(
        ".//worksheet[@name='Topic Areas']//filter//groupfilter[@function='member']")}
    errors = []
    page.on("pageerror",lambda exc: errors.append(str(exc)))
    page.on("console",lambda msg: errors.append(msg.text) if msg.type=="error" else None)
    page.goto(url)
    page.wait_for_selector("#kpi-views:text('174.828')")
    assert page.locator("#view-part2").is_hidden()
    page.click("#btn-part3")

    def compare(start,end, **filters):
        expected=oracle(rows,start,end,groups, **filters)
        actual=page.evaluate("""() => ({kpi:[period.views,period.users,period.pageCount], daily:period.daily.map(d=>d.val),
          weeks:Analytics.weekly(period.daily).map(d=>d.val), dow:p3DowGeom.bars.map(d=>d.views),
          countries:Object.fromEntries(period.countries.map(d=>[d.name,d.views])),
          cities:period.cities.map(d=>[d.name,d.country,d.views]),
          points:period.points.map(d=>[d.name,d.country,d.lat,d.lon,d.views]),
          groups:Object.fromEntries(period.topics.map(d=>[d.name,d.views])), unmapped:period.unmapped,
          articles:period.topics.flatMap(t=>t.articles.map(a=>[t.name,a.name,a.views])), hasMatches:period.hasMatches})""")
        for k in ["cities","points","articles"]:
            actual[k].sort()
        for k in expected:
            assert actual[k]==expected[k], (start,end,filters,k)
        assert page.evaluate("p3TsPoints.map(p=>p.val)") == expected["weeks"]
        assert page.locator("#p3-empty").is_visible() == (not expected["hasMatches"])
        values=page.locator("#kpi-p3 .tabular-nums").all_text_contents()
        assert [int(v.replace(".","")) for v in values]==expected["kpi"]
        first, last = date.fromisoformat(start), date.fromisoformat(end)
        previous_start = first - (last-first) - timedelta(days=1)
        previous_end = first - timedelta(days=1)
        text = page.locator("#kpi-p3").inner_text()
        for d in (previous_start, previous_end):
            assert f"{d.day}/{d.month}/{d.year}" in text
        if previous_start < date(2015,8,1):
            assert "Chưa đủ dữ liệu" in text and "▲" not in text and "▼" not in text
        else:
            prior = oracle(rows, previous_start.isoformat(), previous_end.isoformat(), groups, **filters)
            base = prior["kpi"]
            assert page.evaluate("[comparison.summary.views, comparison.summary.users, comparison.summary.pageCount]") == base
            for i,(cur,prev) in enumerate(zip(expected["kpi"],base)):
                if not expected["daily"] or not prior["daily"]:
                    assert "%" not in page.locator("#kpi-p3 > div").nth(i).inner_text()
                    continue
                if prev == 0:
                    assert "Kỳ trước bằng 0" in page.locator("#kpi-p3 > div").nth(i).inner_text()
                    continue
                change = 100*(cur-prev)/prev
                pct = f"{abs(change):.1f}".removesuffix(".0").replace(".",",")
                sign = "▲" if change > 0 else "▼" if change < 0 else "="
                assert f"{sign} {pct}%" in page.locator("#kpi-p3 > div").nth(i).inner_text()
        return expected

    full=compare("2015-08-01","2016-07-15")
    assert full["kpi"]==[174828,81938,565] and full["dow"][3]==31996
    assert full["unmapped"] == 5512 and "5.512" in page.inner_text("#map-note-p3")
    assert "2/7" in page.inner_text("#series-notes") and "5/7" in page.inner_text("#series-notes")
    complete_weeks = full["weeks"][1:-1]
    q1, _, q3 = statistics.quantiles(complete_weeks, method="inclusive")
    peaks = [i for i,v in enumerate(full["weeks"]) if 0 < i < len(full["weeks"])-1
             and v > q3+1.5*(q3-q1) and v > full["weeks"][i-1] and v >= full["weeks"][i+1]]
    expected_peaks = sorted(peaks, key=lambda i:-full["weeks"][i])[:3]
    assert page.evaluate("p3TsPoints.map((p,i)=>p.peak ? i : -1).filter(i=>i>=0)") == sorted(expected_peaks)
    if out := os.getenv("DASHBOARD_SCREENSHOTS"):
        page.locator("#dashboard-canvas").screenshot(path=Path(out)/"p3_toan_ky.png")
    page.locator("#dow-chart-p3 rect").nth(3).hover()
    assert "31.996" in page.locator("#dow-tooltip-p3").inner_text()
    page.click("#p3-rng-q1")
    quarter=compare("2016-01-01","2016-03-31")
    page.click("#dow-average")
    counts = Counter(date.fromisoformat(s).weekday() for s in {r["Date"] for r in rows if "2016-01-01" <= r["Date"] <= "2016-03-31"})
    assert page.evaluate("p3DowGeom.bars.map(d=>d.value)")==[v/counts[i] for i,v in enumerate(quarter["dow"])]
    page.locator("#dow-chart-p3 rect").nth(3).hover()
    assert f"{counts[3]} ngày" in page.inner_text("#dow-tooltip-p3")
    page.click("#dow-total")
    series = quarter["weeks"][1:-1]
    fit = statistics.linear_regression(range(len(series)),series)
    rendered = page.evaluate("""() => {
      const pts = p3TsPoints.filter(p=>p.calendarDays===7);
      const line = byId('p3-trend-line');
      const unit = (p3TsGeom.padT+p3TsGeom.plotH-pts[0].y)/pts[0].val;
      return ['y1','y2'].map(k=>(p3TsGeom.padT+p3TsGeom.plotH-Number(line.getAttribute(k)))/unit);
    }""")
    assert math.isclose(rendered[0],fit.intercept,abs_tol=1)
    assert math.isclose(rendered[1],fit.intercept+fit.slope*(len(series)-1),abs_tol=1)
    page.locator("#ts-chart-p3 rect.cursor-crosshair").hover()
    assert "Tuần" in page.inner_text("#ts-tooltip-p3")
    page.click("#quality summary")
    page.wait_for_selector('#quality-body[data-ready="1"]')
    for field,value in profile["nulls"].items():
        assert f"{field} {value:,}".replace(",",".") in page.inner_text("#quality-body")
    assert "169.316" in page.inner_text("#quality-body")
    page.click("#quality summary")
    for n in [10,11,5]:
        page.click(f"#p3-top-{n}")
        assert page.locator("#topics-chart-p3 [data-filter]").count()==min(n,len(quarter["groups"]))
        remainder = sum(sorted(quarter["groups"].values(),reverse=True)[n:])
        if remainder:
            assert f"{remainder:,}".replace(",",".") in page.locator("#topics-chart-p3 > div").last.inner_text()
    page.locator("#topics-chart-p3 [data-filter]").first.click()
    assert page.locator("#topic-detail-p3").is_hidden()
    page.click("#landing-details summary")
    assert page.locator("#topic-detail-p3 li").count()>0
    assert "2014-11-19" in page.inner_text("#topic-detail-p3")
    page.click("#p3-chips [data-clear=topic]")
    assert page.locator("#landing-details").is_hidden()
    page.click("#p3-country-btn")
    assert page.locator("#country-chart-p3 > div").count()==len(quarter["countries"])
    page.click("#p3-city-treemap")
    page.locator("#city-container-p3 [data-leaf] rect").first.hover()
    assert "lượt" in page.locator("#treemap-tooltip-p3").inner_text()
    page.click("#p3-city-bar")
    assert page.locator("#city-container-p3 > div").count()==10
    page.fill("#city-search-p3","London")
    assert page.locator("#world-svg-p3 circle").count()>0
    page.fill("#city-search-p3","zzzz-no-city")
    assert page.locator("#world-svg-p3 circle").count()==0
    page.fill("#city-search-p3","")
    page.click("#p3-zoom-eu")
    box=page.get_attribute("#world-svg-p3","viewBox")
    page.locator("#world-svg-p3").dispatch_event("wheel",{"deltaY":-120,"clientX":200,"clientY":200})
    assert page.get_attribute("#world-svg-p3","viewBox")!=box
    page.click("#p3-map-density")
    def check_hex():
        actual, expected = page.evaluate("""() => {
          const box = p3VB, query = byId('city-search-p3').value.toLowerCase();
          const cells = [...document.querySelectorAll('#world-svg-p3 polygon[data-views]')];
          const total = mapPoints.filter(p => p.name.toLowerCase().includes(query) &&
            p.x >= box.x && p.x <= box.x+box.w && p.y >= box.y && p.y <= box.y+box.h)
            .reduce((sum,p)=>sum+p.views,0);
          return [cells.reduce((sum,c)=>sum+Number(c.dataset.views),0),total];
        }""")
        assert actual == expected
        return actual

    check_hex()
    assert page.locator("#density-legend").is_visible()
    assert page.locator("#density-legend span").count() == 6
    page.click("#p3-zoom-us")
    us_total = check_hex()
    page.locator("#world-svg-p3").dispatch_event("wheel",{"deltaY":-120,"clientX":220,"clientY":220})
    check_hex()
    page.click("#p3-zoom-us")
    assert check_hex() == us_total
    frame = page.locator("#world-svg-p3")
    before_pan = frame.get_attribute("viewBox")
    frame.hover()
    bounds = frame.bounding_box()
    page.mouse.down()
    page.mouse.move(bounds["x"] + bounds["width"] * .65, bounds["y"] + bounds["height"] * .5)
    page.mouse.up()
    assert frame.get_attribute("viewBox") != before_pan
    check_hex()
    page.fill("#city-search-p3","Cayuga")
    cayuga = [p for p in quarter["points"] if p[0] == "Cayuga" and p[1] == "Canada"]
    if cayuga:
        assert check_hex() >= sum(p[-1] for p in cayuga)
    page.fill("#city-search-p3","")
    page.click("#p3-zoom-world")
    page.click('#topics-chart-p3 [data-value="Sankey"]')
    check_hex()
    page.click("#p3-chips [data-clear=topic]")
    page.click("#p3-rng-all")
    page.fill("#city-search-p3","Schiphol")
    value = sum(p[-1] for p in full["points"] if "Schiphol" in p[0])
    assert value > 0 and check_hex() == value
    cell = page.locator("#world-svg-p3 polygon[data-point]").first
    cell.hover()
    message = page.inner_text("#map-tooltip-p3")
    assert f"{value} lượt xem · 2 thành phố" in message
    assert "Amsterdam Airport Schiphol, Netherlands (8 lượt)" in message and "Schiphol-Rijk, Netherlands (8 lượt)" in message
    assert cell.get_attribute("fill") == "#84934d" and page.locator("#density-legend span").nth(1).inner_text() == "5–24"
    page.click("#btn-mono")
    assert cell.get_attribute("fill") == "#808080" and check_hex() == value
    page.click("#btn-mono")
    page.fill("#city-search-p3","")
    page.click("#p3-rng-q1")
    page.click("#p3-map-bubble")
    bubbles = page.locator("#world-svg-p3 circle").evaluate_all("(els)=>els.map(e=>Number(e.getAttribute('r')))")
    weights = sorted(p[-1] for p in quarter["points"])
    assert len(bubbles)==len(weights)
    assert all(abs((r/bubbles[-1])**2-v/weights[-1])<1e-8 for r,v in zip(bubbles,weights))
    def bubble_layout():
        return page.evaluate("""() => {
          const svg = byId('world-svg-p3'), scale = svg.getScreenCTM().a;
          const largest = svg.querySelector('circle:last-of-type');
          const radius = parseFloat(getComputedStyle(largest).r)*scale;
          const marks = [...byId('bubble-legend').querySelectorAll('span')];
          const max = mapPoints[0].views;
          const sizes = marks.map(el => {
            const {r, cy} = el.querySelector('circle');
            return [Number(el.textContent.replaceAll('.','').trim()), r.baseVal.value, cy.baseVal.value];
          });
          const boxes = [...byId('bubble-labels').children].map(el=>el.getBoundingClientRect());
          return {radius, max, sizes, labels:boxes.length, clear:boxes.every((a,i) =>
            boxes.slice(i+1).every(b => b.left >= a.right || b.right <= a.left || b.top >= a.bottom || b.bottom <= a.top))};
        }""")
    def check_bubble_legend():
        layout = bubble_layout()
        assert math.isclose(layout["radius"],14,rel_tol=1e-5)
        assert page.locator("#bubble-legend strong").inner_text() == "Lượt xem trên mỗi vị trí"
        values = [mark[0] for mark in layout["sizes"]]
        assert values == sorted(set(values))
        assert 1 <= len(values) <= 3
        for value,radius,y in layout["sizes"]:
            assert value <= layout["max"] and str(value).rstrip("0") in {"1","2","5"}
            assert math.isclose((radius/14)**2, value/layout["max"], rel_tol=1e-6)
            assert math.isclose(y+radius,29,abs_tol=1e-5)
        return values

    quarter_marks = check_bubble_legend()
    for region in ("world","us","eu","asia"):
        page.click("#p3-zoom-"+region)
        assert check_bubble_legend() == quarter_marks
        layout = bubble_layout()
        assert layout["labels"] and layout["clear"]
    page.locator("#world-svg-p3").dispatch_event("wheel",{"deltaY":-120,"clientX":220,"clientY":220})
    assert check_bubble_legend() == quarter_marks
    page.click("#p3-rng-all")
    assert check_bubble_legend() == [500,2000,10000]
    page.click("#p3-rng-q1")
    page.click("#btn-mono")
    assert page.locator("html.mono").count()==1
    page.click("#btn-mono")
    page.click("#btn-part2")
    assert page.locator("#treemap-container [data-leaf]").count()>0
    page.locator("#topics-chart-p2 [onclick]").first.click()
    assert page.locator("#topic-detail li").count()>0
    page.click("#btn-part1")
    assert int(page.inner_text("#kpi-views").replace(".",""))==full["kpi"][0]
    assert page.locator("#ts-chart rect").count()==len(full["daily"])
    page.fill("#city-search","'s-Hertogenbosch")
    assert page.locator("#world-svg circle").count()>0
    page.locator("#world-svg circle").first.dispatch_event("mousemove",{"clientX":200,"clientY":200})
    assert "'s-Hertogenbosch" in page.inner_text("#map-tooltip")
    page.click("#btn-part3")
    for btn, start in [("6m","2016-01-16"),("3m","2016-04-16")]:
        page.click("#p3-rng-"+btn)
        compare(start,"2016-07-15")
    page.locator("#p3-range-start").fill("349")
    compare("2016-07-15","2016-07-15")
    assert not page.locator("#p3-trend-line").count()
    page.click("#dow-average")
    assert page.evaluate("p3DowGeom.bars.filter(d=>d.value===null).length")==6
    page.click("#dow-total")
    page.click("#p3-rng-all")
    page.locator("#p3-range-end").fill("0")
    compare("2015-08-01","2015-08-01")
    page.click("#p3-rng-all")
    start, end = "2016-01-01", "2016-03-31"
    page.click("#p3-rng-q1")
    us, sankey, thu = {"country": "United States"}, {"topic": "Sankey"}, {"weekday": 3}
    page.click('#country-chart-p3 [data-value="United States"]')
    compare(start, end, **us)
    check_bubble_legend()
    page.click('#topics-chart-p3 [data-value="Sankey"]')
    compare(start, end, **us, **sankey)
    assert check_bubble_legend() != quarter_marks
    page.click("#p3-zoom-us")
    page.uncheck("#p3-trend")
    assert not page.locator("#p3-trend-line").count()
    page.check("#p3-trend")
    capture = page.locator("#ts-chart-p3 .cursor-crosshair")
    report = os.getenv("DASHBOARD_FILTER_SCREENSHOTS")
    if report:
        page.locator("#dashboard-canvas").screenshot(path=Path(report)/"p3_weekly_quality.png")
    page.click('#dow-chart-p3 [data-value="3"] rect')
    example = compare(start, end, **us, **sankey, **thu)
    assert example["kpi"] == [822, 382, 6]
    assert page.locator("#p3-chips button").count() == 4
    assert page.locator("#topic-detail-p3").is_hidden()
    page.click("#landing-details summary")
    assert page.locator("#topic-detail-p3 li").count() == len(example["articles"])
    page.click("#p3-chips [data-clear=dow]")
    details = oracle(rows,start,end,groups, **us, **sankey)["articles"]
    assert page.locator("#landing-details").get_attribute("open") is not None
    for _,url,views in details:
        assert f"{url} · {views:,} lượt".replace(",",".") in page.inner_text("#topic-detail-p3")
    page.click('#dow-chart-p3 [data-value="3"] rect')
    page.click("#btn-part1")
    assert page.inner_text("#kpi-views") == "174.828"
    page.click("#btn-part2")
    assert page.locator("#country-chart > div").count() > 1
    page.click("#btn-part3")
    compare(start, end, **us, **sankey, **thu)
    page.click("#p3-chips [data-clear=country]")
    compare(start, end, **sankey, **thu)
    page.click("#p3-chips [data-clear=topic]")
    compare(start, end, **thu)
    page.click("#p3-chips [data-clear=dow]")
    page.click('#topics-chart-p3 [data-value="Sankey"]')
    compare(start, end, **sankey)
    capture.click(position={"x": 1, "y": 5})
    compare(start, "2016-01-03", **sankey)
    page.click("#p3-chips [data-clear=range]")
    compare("2015-08-01", "2016-07-15", **sankey)
    page.click("#p3-reset")
    page.click("#p3-city-bar")
    first_city = page.locator("#city-container-p3 [data-filter=city]").first
    place = tuple(json.loads(first_city.get_attribute("data-value")))
    first_city.click()
    compare("2015-08-01", "2016-07-15", city=place)
    page.click("#p3-chips [data-clear=city]")
    page.click("#p3-city-treemap")
    leaf = page.locator("#city-container-p3 [data-leaf][data-filter=city]").first
    place = tuple(json.loads(leaf.get_attribute("data-value")))
    leaf.click()
    compare("2015-08-01", "2016-07-15", city=place)
    page.click("#p3-reset")
    page.fill("#city-search-p3", "London")
    bubble = page.locator('#world-svg-p3 circle[aria-label="London, Canada"]').first
    bubble.press("Enter")
    compare("2015-08-01", "2016-07-15", city=("London","Canada"))
    check_bubble_legend()
    bubble.dispatch_event("mousemove", {"clientX":200,"clientY":200})
    london_views = sum(p[-1] for p in full["points"] if p[:2] == ["London","Canada"])
    assert f"London, Canada · {london_views} lượt" in page.inner_text("#map-tooltip-p3")
    page.locator("#p3-range-end").fill("0")
    none = compare("2015-08-01", "2015-08-01", city=("London","Canada"))
    assert not none["hasMatches"]
    page.locator('#dow-chart-p3 [data-value="3"]').press("Enter")
    compare("2015-08-01", "2015-08-01", city=("London","Canada"), **thu)
    assert page.inner_text("#ts-chart-p3").startswith("Khoảng đã chọn")
    page.click("#p3-reset")
    page.fill("#city-search-p3", "")
    compare("2015-08-01", "2016-07-15")
    page.click('#country-chart-p3 [data-value="Không xác định"]')
    unknown = compare("2015-08-01", "2016-07-15", country="Không xác định")
    assert unknown["kpi"][0] == 747
    page.click("#p3-reset")
    assert page.locator("#p3-reset").is_disabled()
    page.set_viewport_size({"width":390, "height":844})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.click("#p3-rng-q1")
    page.locator('#topics-chart-p3 [data-value="Sankey"]').press("Enter")
    assert page.locator("#p3-chips [data-clear=topic]").is_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    print("PASS: legacy views, CSV cross-filters, landing pages, comparisons, weekly regression, quality and landing details, empty states, mobile layout.")
    print("Q1 US + Sankey + Thursday KPI:", example["kpi"])
    print("Q1 KPI:",quarter["kpi"])


def main():
    handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT)
    with http.server.ThreadingHTTPServer(("127.0.0.1",0),handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(channel=os.environ.get("BROWSER_CHANNEL","chrome"))
        page=browser.new_page(viewport={"width":1440,"height":1000})
        run(page, f"http://127.0.0.1:{server.server_port}/dashboard_phan_tich_web.html")
        browser.close()
        server.shutdown()


if __name__ == "__main__":
    main()

