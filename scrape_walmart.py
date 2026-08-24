import urllib.request, re, json, os, time

SEARCHES = {
    'scissors': 'fabric+scissors+sewing',
    'measuring-tools': 'sewing+measuring+tape',
    'thread-organizer': 'thread+organizer+rack',
    'cutting-mats': 'self+healing+cutting+mat',
    'rulers': 'quilting+ruler+template',
    'storage': 'sewing+storage+organizer',
    'hoops': 'embroidery+hoop+set',
    'thread-kits': 'embroidery+thread+kit',
    'accessories': 'embroidery+accessories+tools',
}

headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml',
    'Accept-Language': 'en-US,en;q=0.9',
}

all_data = {}

for sub, query in SEARCHES.items():
    url = 'https://www.walmart.com/search?q=' + query
    try:
        req = urllib.request.Request(url, headers=headers)
        resp = urllib.request.urlopen(req, timeout=15)
        html = resp.read().decode('utf-8', errors='ignore')
        
        # Extract product image URLs from preload links
        pattern = r'href="(https://i5\.walmartimages\.com/seo/[^"]+\.(?:jpeg|png)\?odnHeight=576[^"]*)"'
        urls = re.findall(pattern, html)
        
        seen = set()
        products = []
        for u in urls:
            if u not in seen:
                seen.add(u)
                name_match = re.search(r'/seo/([A-Za-z0-9_-]+)_', u)
                name = name_match.group(1).replace('-', ' ') if name_match else sub
                products.append({'url': u, 'name': name})
        
        all_data[sub] = products
        print(sub + ': ' + str(len(products)) + ' products')
        for p in products[:3]:
            print('  ' + p['name'][:60])
        time.sleep(1)
    except Exception as e:
        print(sub + ': ERROR ' + str(e)[:60])
        all_data[sub] = []

with open(r'E:\web\web18\walmart_products.json', 'w', encoding='utf-8') as f:
    json.dump(all_data, f, indent=2)

total = sum(len(v) for v in all_data.values())
print('\nTotal: ' + str(total))
