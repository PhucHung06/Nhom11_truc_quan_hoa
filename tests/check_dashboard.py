"""Compare the running dashboard to independent aggregates from the exported CSV."""
import csv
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


def oracle(rows, start, end, topics):
    selected = [r for r in rows if start <= r["Date"] <= end]
    days, weeks, dow, countries, cities, groups, points = (Counter() for _ in range(7))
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
        if city:
            cities[city, country] += views
        coords = (r["Latitude"], r["Longitude"])
        if not all(coords):
            coords = {("Cayuga","Canada"): (42.950401306,-79.855796814),
                      ("Amsterdam Airport Schiphol","Netherlands"): (52.287498474,4.752999783)}.get((city,country), coords)
        if city and all(coords):
            points[city,country,float(coords[0]),float(coords[1])] += views
        else:
            unmapped += views
        if views and r["Landing Page"]:
            pages.add(r["Landing Page"])
        if r["Landing Page (group)"] in topics:
            groups[r["Landing Page (group)"]] += views
    return dict(kpi=[sum(days.values()),users,len(pages)], daily=[days[k] for k in sorted(days)],
                weeks=[weeks[k] for k in sorted(weeks)], dow=[dow[k] for k in range(7)],
                countries=dict(countries), cities=sorted([*k,v] for k,v in cities.items()),
                points=sorted([*k,v] for k,v in points.items()), groups=dict(groups), unmapped=unmapped)


def run(page, url):
    import xml.etree.ElementTree as ET
    import json
    with (ROOT / "data/web_analytics.csv").open(encoding="utf-8-sig",newline="") as f:
        reader = csv.DictReader(f)
        assert reader.fieldnames == FIELDS
        rows = list(reader)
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

    def compare(start,end):
        expected=oracle(rows,start,end,groups)
        actual=page.evaluate("""() => ({kpi:[period.views,period.users,period.pageCount], daily:period.daily.map(d=>d.val),
          weeks:p3TsPoints.map(d=>d.val), dow:p3DowGeom.bars.map(d=>d.views),
          countries:Object.fromEntries(period.countries.map(d=>[d.name,d.views])),
          cities:period.cities.map(d=>[d.name,d.country,d.views]),
          points:period.points.map(d=>[d.name,d.country,d.lat,d.lon,d.views]),
          groups:Object.fromEntries(period.topics.map(d=>[d.name,d.views])), unmapped:period.unmapped})""")
        for k in ["cities","points"]:
            actual[k].sort()
        for k in expected:
            assert actual[k]==expected[k], (start,end,k)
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
            base = oracle(rows, previous_start.isoformat(), previous_end.isoformat(), groups)["kpi"]
            for i,(cur,prev) in enumerate(zip(expected["kpi"],base)):
                change = 100*(cur-prev)/prev
                pct = f"{abs(change):.1f}".removesuffix(".0").replace(".",",")
                sign = "▲" if change > 0 else "▼" if change < 0 else "="
                assert f"{sign} {pct}%" in page.locator("#kpi-p3 > div").nth(i).inner_text()
        return expected

    full=compare("2015-08-01","2016-07-15")
    assert full["kpi"]==[174828,81938,565] and full["dow"][3]==31996
    assert full["unmapped"] == 5512 and "5.512" in page.inner_text("#map-note-p3")
    assert "2/7" in page.inner_text("#series-notes") and "5/7" in page.inner_text("#series-notes")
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
    page.click("#p3-ts-daily")
    assert page.evaluate("p3TsPoints.map(d=>d.val)")==quarter["daily"]
    peaks = page.evaluate("p3TsPoints.map((p,i)=>p.peak ? i : null).filter(i=>i!==null)")
    series = quarter["daily"]
    q1, _, q3 = statistics.quantiles(series,method="inclusive")
    candidates = [i for i,v in enumerate(series) if v > q3+1.5*(q3-q1)
                  and (i==0 or v>series[i-1]) and (i==len(series)-1 or v>=series[i+1])]
    assert peaks == sorted(sorted(candidates,key=lambda i:-series[i])[:3])
    fit = statistics.linear_regression(range(len(series)),series)
    endpoints = page.evaluate("Analytics.trend(period.daily)")
    assert math.isclose(endpoints[0],fit.intercept) and math.isclose(endpoints[1],fit.intercept+fit.slope*(len(series)-1))
    for i in peaks:
        dt = (date(2016,1,1)+timedelta(days=i)).isoformat()
        contributions = oracle(rows,dt,dt,groups)["groups"]
        top = max(contributions, key=contributions.get)
        assert top in page.inner_text("#series-notes")
    if out:
        page.locator("#view-part3 > div").first.screenshot(path=Path(out)/"p3_doi_chieu_q1.png")
    page.locator("#ts-chart-p3 rect.cursor-crosshair").hover()
    assert "Ngày" in page.locator("#ts-tooltip-p3").inner_text()
    page.click("#p3-ts-weekly")
    for n in [10,11,5]:
        page.click(f"#p3-top-{n}")
        assert page.locator("#topics-chart-p3 [onclick]").count()==min(n,len(quarter["groups"]))
        remainder = sum(sorted(quarter["groups"].values(),reverse=True)[n:])
        if remainder:
            assert f"{remainder:,}".replace(",",".") in page.locator("#topics-chart-p3 > div").last.inner_text()
    page.locator("#topics-chart-p3 [onclick]").first.click()
    assert page.locator("#topic-detail-p3 li").count()>0
    assert "2014-11-19" in page.inner_text("#topic-detail-p3")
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
    assert page.locator("#world-svg-p3 rect[data-point]").count()>0
    assert page.locator("#density-legend").is_visible()
    page.click("#p3-map-bubble")
    bubbles = page.locator("#world-svg-p3 circle").evaluate_all("(els)=>els.map(e=>Number(e.getAttribute('r')))")
    weights = sorted(p[-1] for p in quarter["points"])
    assert len(bubbles)==len(weights)
    assert all(abs((r/bubbles[-1])**2-v/weights[-1])<1e-8 for r,v in zip(bubbles,weights))
    page.click("#btn-mono")
    assert page.locator("html.mono").count()==1
    page.click("#btn-mono")
    page.click("#btn-part2")
    assert page.locator("#treemap-container [data-leaf]").count()>0
    page.locator("#topics-chart-p2 [onclick]").first.click()
    assert page.locator("#topic-detail li").count()>0
    page.click("#btn-part1")
    assert int(page.inner_text("#kpi-views").replace(".",""))==quarter["kpi"][0]
    assert page.locator("#ts-chart rect").count()==len(quarter["daily"])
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
    page.click("#dow-average")
    assert page.evaluate("p3DowGeom.bars.filter(d=>d.value===null).length")==6
    page.click("#dow-total")
    page.click("#p3-rng-all")
    page.locator("#p3-range-end").fill("0")
    compare("2015-08-01","2015-08-01")
    page.click("#p3-rng-all")
    assert not errors, errors
    print("PASS: full period, Q1, 6/3 months, both single-day boundaries, three views and controls.")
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

