#!/usr/bin/env python3
import sys
import json
import time
from urllib.parse import quote_plus

try:
    import requests
    from bs4 import BeautifulSoup
except Exception:
    print(json.dumps([]))
    sys.exit(0)

SITES = [
    { 'name': 'Wikipedia', 'base': 'https://en.wikipedia.org', 'search': 'https://en.wikipedia.org/w/index.php?search={query}' },
    { 'name': 'Britannica', 'base': 'https://www.britannica.com', 'search': 'https://www.britannica.com/search?query={query}' },
    { 'name': 'NASA', 'base': 'https://www.nasa.gov', 'search': 'https://www.nasa.gov/search/?search={query}' },
    { 'name': 'NationalGeographic', 'base': 'https://www.nationalgeographic.com', 'search': 'https://www.nationalgeographic.com/search?q={query}' },
]

HEADERS = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0 Safari/537.36'}

if len(sys.argv) < 2:
    print(json.dumps([]))
    sys.exit(0)

try:
    keywords = json.loads(sys.argv[1])
except Exception:
    keywords = []

query = ' '.join(keywords)
query_enc = quote_plus(query)

results = []
for site in SITES:
    try:
        url = site['search'].format(query=query_enc)
        r = requests.get(url, headers=HEADERS, timeout=10)
        if r.status_code != 200:
            continue
        soup = BeautifulSoup(r.text, 'html.parser')
        links = []
        if site['name'] == 'Wikipedia':
            for a in soup.select('a[href]'):
                href = a.get('href') or ''
                text = a.get_text(strip=True)
                if not text or href.endswith('#'):
                    continue
                if href.startswith('/wiki/') and ':' not in href and text:
                    links.append((href, text))
        elif site['name'] == 'Britannica':
            for a in soup.select('a[href]'):
                href = a.get('href') or ''
                text = a.get_text(strip=True)
                if not text or 'search' in href or href.endswith('#'):
                    continue
                if href.startswith('https://www.britannica.com') and text:
                    links.append((href, text))
        elif site['name'] == 'NASA':
            for a in soup.select('a[href]'):
                href = a.get('href') or ''
                text = a.get_text(strip=True)
                if not text or 'search' in href or href == '/' or href.endswith('#'):
                    continue
                if (href.startswith('https://www.nasa.gov') or href.startswith('/')) and text:
                    links.append((href, text))
        elif site['name'] == 'NationalGeographic':
            for a in soup.select('a[href]'):
                href = a.get('href') or ''
                text = a.get_text(strip=True)
                if not text or 'search' in href or href == '/' or href.endswith('#'):
                    continue
                if ('nationalgeographic.com' in href) and text:
                    links.append((href, text))
        for href, title in links[:5]:
            if href.startswith('/'):
                href = site['base'] + href
            if href and href.startswith('http'):
                results.append({ 'site': site['name'], 'url': href, 'title': title or '' })
        time.sleep(0.3)
    except Exception:
        continue

# Dedup
seen = set()
unique = []
for item in results:
    # Prefer authoritative sources (.edu, .gov) in dedup order
    url = item['url']
    if url not in seen:
        seen.add(item['url'])
        unique.append(item)

print(json.dumps(unique))
