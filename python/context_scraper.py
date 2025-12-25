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
except Exception:
    print(json.dumps([]))
    sys.exit(0)

SITES = [
    {
        'name': 'TheHindu',
        'base': 'https://www.thehindu.com',
        'search': 'https://www.thehindu.com/search/?q={query}'
    },
    {
        'name': 'TimesOfIndia',
        'base': 'https://timesofindia.indiatimes.com',
        'search': 'https://timesofindia.indiatimes.com/topic/{query}'
    },
    {
        'name': 'IndianExpress',
        'base': 'https://indianexpress.com',
        'search': 'https://indianexpress.com/?s={query}'
    },
    {
        'name': 'HindustanTimes',
        'base': 'https://www.hindustantimes.com',
        'search': 'https://www.hindustantimes.com/search?q={query}'
    },
    {
        'name': 'EconomicTimes',
        'base': 'https://economictimes.indiatimes.com',
        'search': 'https://economictimes.indiatimes.com/search.cms?query={query}'
    },
    {
        'name': 'Moneycontrol',
        'base': 'https://www.moneycontrol.com',
        'search': 'https://www.moneycontrol.com/srch/?query={query}'
    },
    {
        'name': 'BusinessStandard',
        'base': 'https://www.business-standard.com',
        'search': 'https://www.business-standard.com/search?q={query}'
    },
    {
        'name': 'LiveMint',
        'base': 'https://www.livemint.com',
        'search': 'https://www.livemint.com/search?query={query}'
    },
]

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0 Safari/537.36'
}

if len(sys.argv) < 2:
    print(json.dumps([]))
    sys.exit(0)

try:
    keywords = json.loads(sys.argv[1])
except Exception:
    keywords = []

query = ' '.join([w for w in keywords if w.lower() not in ENGLISH_STOP_WORDS])
query_enc = quote_plus(query)
TOKENS = {w.lower() for w in query.split() if len(w) > 2}

results = []

def is_article_like(base: str, href: str) -> bool:
    href = href or ''
    low = href.lower()
    if not href.startswith('http') and not href.startswith('/'):
        return False
    if any(x in low for x in ['/search', '/topic/', '/tag/', '/category/']):
        return False
    if low.rstrip('/') == base.rstrip('/'):
        return False
    # require either date/ID or a long slug tail
    tail = low.rstrip('/').split('/')[-1]
    has_slug = '-' in tail and len(tail) >= 12
    has_date = re.search(r'/20\d{2}/\d{2}/', low) is not None
    has_id = any(x in low for x in ['articleshow', '.cms', '.ece'])
    return has_slug or has_date or has_id

for site in SITES:
    try:
        url = site['search'].format(query=query_enc)
        r = requests.get(url, headers=HEADERS, timeout=10)
        if r.status_code != 200:
            continue
        soup = BeautifulSoup(r.text, 'html.parser')

        links = []
        if site['name'] == 'TheHindu':
            # Prefer search result containers if present
            selectors = ['.search-results a', 'article a', 'a[href]']
            for sel in selectors:
                for a in soup.select(sel):
                    href = a.get('href') or ''
                    text = a.get_text(strip=True)
                    # Avoid search, tag, and homepage links
                    if not text or 'search' in href or '/topic/' in href or href == '/' or href.endswith('#'):
                        continue
                    if (
                        '/news/' in href or '/opinion/' in href or '/sport/' in href or '/entertainment/' in href
                    ) and is_article_like(site['base'], href):
                        low = f"{href} {text}".lower()
                        if 'corrections-and-clarifications' in low:
                            continue
                        match = sum(1 for t in TOKENS if t in low)
                        if match >= 1:
                            links.append((href, text))
                if links:
                    break
        elif site['name'] == 'TimesOfIndia':
            for a in soup.select('a[href]'):
                href = a.get('href') or ''
                text = a.get_text(strip=True)
                low = f"{href} {text}".lower()
                if not text or 'search' in href or '/topic/' in href or href == '/' or href.endswith('#'):
                    continue
                if '/videos/' in href or '/sports/' in href or '/entertainment/' in href:
                    continue
                if (
                    '/business/' in href or '/city/' in href or '/india/' in href or '/world/' in href
                ) and is_article_like(site['base'], href):
                    match = sum(1 for t in TOKENS if t in low)
                    if match >= 1:
                        links.append((href, text))
        elif site['name'] == 'IndianExpress':
            # Prefer result list if present
            selectors = ['.search-result a', 'article a', 'a[href]']
            for sel in selectors:
                for a in soup.select(sel):
                    href = a.get('href') or ''
                    text = a.get_text(strip=True)
                    low = href.lower()
                    if not text or 'search' in href or href == '/' or href.endswith('#'):
                        continue
                    if low.startswith('https://indianexpress.com') and is_article_like(site['base'], href):
                        match = sum(1 for t in TOKENS if t in low)
                        if match >= 1:
                            links.append((href, text))
                if links:
                    break
        elif site['name'] == 'HindustanTimes':
            for a in soup.select('a[href]'):
                href = a.get('href') or ''
                text = a.get_text(strip=True)
                low = href.lower()
                if not text or 'search' in href or href == '/' or href.endswith('#'):
                    continue
                if low.startswith('https://www.hindustantimes.com') and is_article_like(site['base'], href):
                    match = sum(1 for t in TOKENS if t in low)
                    if match >= 1:
                        links.append((href, text))
        elif site['name'] == 'EconomicTimes':
            for a in soup.select('a[href]'):
                href = a.get('href') or ''
                text = a.get_text(strip=True)
                if not text or 'search' in href or href == '/' or href.endswith('#'):
                    continue
                if ('/markets/' in href or '/industry/' in href or '/news/' in href or '/wealth/' in href) and is_article_like(site['base'], href):
                    low = f"{href} {text}".lower()
                    match = sum(1 for t in TOKENS if t in low)
                    if match >= 1:
                        links.append((href, text))
        elif site['name'] == 'Moneycontrol':
            for a in soup.select('a[href]'):
                href = a.get('href') or ''
                text = a.get_text(strip=True)
                low = href.lower()
                if not text or 'search' in href or href == '/' or href.endswith('#'):
                    continue
                if low.startswith('https://www.moneycontrol.com') and is_article_like(site['base'], href):
                    match = sum(1 for t in TOKENS if t in low)
                    if match >= 1:
                        links.append((href, text))
        elif site['name'] == 'BusinessStandard':
            for a in soup.select('a[href]'):
                href = a.get('href') or ''
                text = a.get_text(strip=True)
                low = href.lower()
                if not text or 'search' in href or href == '/' or href.endswith('#'):
                    continue
                if low.startswith('https://www.business-standard.com') and is_article_like(site['base'], href):
                    match = sum(1 for t in TOKENS if t in low)
                    if match >= 1:
                        links.append((href, text))
        elif site['name'] == 'LiveMint':
            for a in soup.select('a[href]'):
                href = a.get('href') or ''
                text = a.get_text(strip=True)
                low = href.lower()
                if not text or 'search' in href or href == '/' or href.endswith('#'):
                    continue
                if low.startswith('https://www.livemint.com') and is_article_like(site['base'], href):
                    match = sum(1 for t in TOKENS if t in low)
                    if match >= 1:
                        links.append((href, text))

        for href, title in links[:5]:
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

seen = set()
unique = []
for item in results:
    if item['url'] not in seen:
        seen.add(item['url'])
        unique.append(item)

print(json.dumps(unique))
