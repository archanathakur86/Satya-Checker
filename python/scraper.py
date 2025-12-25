#!/usr/bin/env python3
import sys
import json
import time
import re
from urllib.parse import quote_plus

try:
    import requests
    from bs4 import BeautifulSoup
    from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS
except Exception as e:
    # If dependencies are missing, return an empty result so the Node side can decide
    print(json.dumps([]))
    sys.exit(0)

SITES = [
    {
        'name': 'BoomLive',
        'base': 'https://www.boomlive.in',
        'search': 'https://www.boomlive.in/search?q={query}'
    },
    {
        'name': 'AltNews',
        'base': 'https://www.altnews.in',
        'search': 'https://www.altnews.in/?s={query}'
    }
]

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0 Safari/537.36'
}

# Keyword string from CLI
if len(sys.argv) < 2:
    print(json.dumps([]))
    sys.exit(0)

try:
    keywords = json.loads(sys.argv[1])
except Exception:
    keywords = []

# Build a query string
query = ' '.join(keywords)
query = ' '.join([w for w in query.split() if w.lower() not in ENGLISH_STOP_WORDS])
query_enc = quote_plus(query)
TOKENS = {w.lower() for w in query.split() if len(w) > 2}

results = []
DEBUNK_TERMS = (
    'fact check', 'fact-check', 'fake', 'false', 'falsely', 'misleading', 'hoax', 'rumour', 'rumor', 'debunk'
)

def is_article_like(site_name: str, href: str, title: str) -> bool:
    href = href or ''
    title = (title or '').lower()
    low = href.lower()
    if not href.startswith('http') and not href.startswith('/'):
        return False
    # Avoid home, search, tag pages
    if any(x in low for x in ['/search', '/tag/', '/topic/', '/category/']):
        return False
    if low.rstrip('/') in (site['base'].rstrip('/') for site in SITES):
        return False
    # Require sluggy tail or date patterns
    tail = low.rstrip('/').split('/')[-1]
    has_slug = '-' in tail and len(tail) >= 8
    has_date = re.search(r'/20\d{2}/\d{2}/', low) is not None
    if site_name == 'BoomLive':
        # Exclude root /fact-check pages
        if low.rstrip('/') in ('https://www.boomlive.in/fact-check', '/fact-check'):
            return False
        if '/fact-check' in low and (has_slug or has_date):
            return True
    if site_name == 'AltNews':
        if ('/fact-check/' in low or 'fact-check' in title) and (has_slug or has_date):
            return True
    return False

for site in SITES:
    try:
        url = site['search'].format(query=query_enc)
        r = requests.get(url, headers=HEADERS, timeout=10)
        if r.status_code != 200:
            continue
        soup = BeautifulSoup(r.text, 'html.parser')

        # Heuristic extraction per site
        links = []
        if site['name'] == 'BoomLive':
            for a in soup.select('a[href]'):
                href = a.get('href') or ''
                text = a.get_text(strip=True)
                low = f"{href} {text}".lower()
                # avoid search/home anchors
                if not text or 'search' in href or href == '/' or href.endswith('#'):
                    continue
                if (('/fact-check' in href) or any(term in low for term in DEBUNK_TERMS)) and is_article_like('BoomLive', href, text):
                    # relevance filter
                    match = sum(1 for t in TOKENS if t in low)
                    if match >= 1:
                        links.append((href, text))
        elif site['name'] == 'AltNews':
            for a in soup.select('a[href]'):
                href = a.get('href') or ''
                text = a.get_text(strip=True)
                low = f"{href} {text}".lower()
                if not text or 'search' in href or href == '/' or href.endswith('#'):
                    continue
                if 'altnews.in' in href and (
                    '/fact-check/' in href or any(term in low for term in DEBUNK_TERMS)
                ) and is_article_like('AltNews', href, text):
                    match = sum(1 for t in TOKENS if t in low)
                    if match >= 1:
                        links.append((href, text))

        # Normalize and collect
        for href, title in links[:5]:  # take first few
            if href.startswith('/'):
                href = site['base'] + href
            if href and href.startswith('http'):
                results.append({
                    'site': site['name'],
                    'url': href,
                    'title': title or ''
                })
        time.sleep(0.5)
    except Exception:
        continue

# Deduplicate by URL
seen = set()
unique = []
for item in results:
    if item['url'] not in seen:
        seen.add(item['url'])
        unique.append(item)

print(json.dumps(unique))
