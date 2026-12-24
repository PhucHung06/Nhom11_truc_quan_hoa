"""Match reviewed publisher metadata to distinct landing pages; --fetch checks more articles."""
import argparse
import csv
import json
import re
import time
from collections import Counter
from datetime import date, datetime
from html.parser import HTMLParser
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.error import HTTPError, URLError
from urllib.parse import quote, unquote, urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.robotparser import RobotFileParser

DATA = Path(__file__).resolve().parents[1] / "data"
SITE = "https://www.dataplusscience.com/"
AGENT = "Chapter13Research/1.0"
DATE = r"\d{1,2}/\d{1,2}/\d{4}"
FUNCTIONAL = {"/", "/index.html", "/about.html", "/insights.html", "/services.html",
              "/search", "/translate_url", "/translate_c", "/TableauReferenceGuide/",
              "/TableauReferenceGuide/index.html", "/blank.html"}


def path_key(url):
    parts = urlsplit(url)
    if parts.scheme and parts.scheme not in {"https", "http"}:
        return None
    if parts.netloc and parts.hostname not in {"dataplusscience.com", "www.dataplusscience.com"}:
        return None
    return unquote(parts.path or "/")


class ArticleText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.hidden = False

    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style"}:
            self.hidden = True
        if tag in {"br", "p", "h1", "h2", "h3", "div", "li"}:
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag in {"script", "style"}:
            self.hidden = False
        if tag in {"a", "p", "div", "h1", "h2", "h3"}:
            self.parts.append("\n")

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)


def parse_article(url, html):
    parser = ArticleText()
    parser.feed(html)
    lines = [" ".join(s.split()) for s in "".join(parser.parts).splitlines() if s.strip()]
    for i, label in enumerate(lines[:-2]):
        if label.lower() != "blog" or not re.fullmatch(DATE, lines[i+1]):
            continue
        def iso(s):
            return datetime.strptime(s, "%m/%d/%Y").date().isoformat()
        heading = iso(lines[i+1])
        posted = set(re.findall(r"\bposted\s+(?:on\s+)?("+DATE+r")\b", "\n".join(lines[-18:]), re.I))
        if len(posted) > 1:
            return None
        return dict(url=url, title=lines[i+2], heading_date=heading,
                    posted_date=iso(posted.pop()) if posted else "")
    return None


class NoRedirect(HTTPRedirectHandler):
    # A redirect may target a different site's access rules.
    def redirect_request(self, *args):
        return None


def fetch_articles(paths, reviews, limit):
    opener = build_opener(NoRedirect())
    def read(url):
        with opener.open(Request(url, headers={"User-Agent": AGENT}), timeout=15) as r:
            return r.read(2_000_000).decode(r.headers.get_content_charset() or "utf-8", "replace")
    rules = RobotFileParser()
    try:
        rules.parse(read(urljoin(SITE, "robots.txt")).splitlines())
    except HTTPError as exc:
        if exc.code not in (404, 410):
            return f"robots.txt HTTP {exc.code}; collection stopped"
        rules.parse([])
    except (URLError, OSError) as exc:
        return f"robots.txt unavailable: {exc}"
    delay = max(3, rules.crawl_delay(AGENT) or 0)
    rate = rules.request_rate(AGENT)
    if rate:
        delay = max(delay, rate.seconds/rate.requests)
    requests = 0
    for path in paths:
        if path in FUNCTIONAL or path in reviews or not re.fullmatch(r"/[\w ()%-]+\.html", path):
            continue
        url = urljoin(SITE, quote(path))
        if not rules.can_fetch(AGENT, url):
            continue
        if requests >= limit:
            break
        requests += 1
        time.sleep(delay)
        try:
            article = parse_article(url, read(url))
        except HTTPError as exc:
            if exc.code in {401, 403, 429} or exc.code >= 500:
                return f"article HTTP {exc.code}; collection stopped"
            continue
        except (URLError, OSError) as exc:
            return f"article unavailable: {exc}"
        if article:
            reviews[path] = article
    return f"completed {requests} article requests"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", action="store_true")
    parser.add_argument("--limit", type=int, default=30)
    args = parser.parse_args()
    with (DATA / "blog_review.csv").open(encoding="utf-8", newline="") as f:
        reviews = {path_key(r["url"]): r for r in csv.DictReader(f)}
    target = DATA / "blog_matches.json"
    if target.exists():
        for r in json.loads(target.read_text(encoding="utf-8"))["articles"]:
            reviews.setdefault(path_key(r["url"]), {k:r[k] for k in ("url","title","heading_date","posted_date")})
    landing, traffic, earliest = Counter(), Counter(), {}
    with (DATA / "web_analytics.csv").open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            url, views = r["Landing Page"], int(r["Pageviews"])
            if url and views > 0:
                path = path_key(url)
                landing[url] += views
                if path:
                    traffic[path] += views
                    earliest[path] = min(earliest.get(path, r["Date"]), r["Date"])
    result = fetch_articles([p for p,_ in traffic.most_common()], reviews, args.limit) if args.fetch else "offline"
    for path, r in reviews.items():
        dates = {date.fromisoformat(s) for s in (r["heading_date"], r["posted_date"]) if s}
        # An earlier visit can flag a conflict, never supply a publication date.
        consistent = len(dates) == 1 and (path not in earliest or min(dates).isoformat() <= earliest[path])
        r["publication_date"] = min(dates).isoformat() if consistent else None
        r["evidence"] = ("conflict" if not consistent else "heading_and_posted" if r["posted_date"] else "article_heading")
    matches = []
    for url, views in sorted(landing.items()):
        key = path_key(url)
        article = reviews.get(key)
        kind = "blog" if article else "functional" if key in FUNCTIONAL else "unclassified"
        matches.append(dict(landing_page=url, pageviews=views, kind=kind, article_url=article["url"] if article else None))
    linked = {path_key(m["article_url"]) for m in matches if m["kind"] == "blog"}
    dated = sum(bool(reviews[p]["publication_date"]) for p in linked)
    summary = dict(distinct_landing_pages=len(landing), canonical_paths=len(traffic),
                   article_urls_reviewed=len(reviews), articles_linked=len(linked), articles_linked_with_date=dated,
                   matched_article_percent=round(100*len(linked)/len(reviews),2) if reviews else None,
                   dated_percent_of_linked=round(100*dated/len(linked),2) if linked else None,
                   landing_page_classes=dict(Counter(m["kind"] for m in matches)))
    payload = dict(summary=summary, articles=list(reviews.values()), matches=matches)
    with NamedTemporaryFile(mode="w", dir=DATA, encoding="utf-8", delete=False) as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    Path(f.name).replace(target)
    print(result)
    print(json.dumps(summary))


if __name__ == "__main__":
    main()
