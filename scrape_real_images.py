import urllib.request, re, json, os, time

# Process saved Walmart HTML files + do new searches
# Walmart image URLs are in <link rel="preload" ... href="https://i5.walmartimages.com/seo/...">

SAVED_FILES = [
    (r'C:\Users\app\.local\share\opencode\tool-output\tool_f807f96c4001FdIQnJv797qADp', 'scissors'),
    (r'C:\Users\app\.local\share\opencode\tool-output\tool_f807f9e770018nRs61XM6wDW3U', 'rulers'),
    (r'C:\Users\app\.local\share\opencode\tool-output\tool_f807f9892001Oz2uX2rtMvJE9S', 'hoops'),
]

# Also search Walmart for remaining categories
NEW_SEARCHES = {
    'measuring-tools': 'sewing+measuring+tape',
    'thread-organizer': 'thread+spool+organizer',
    'cutting-mats': 'rotary+cutting+mat+self+healing',
    'storage': 'sewing+project+storage+bin',
    'thread-kits': 'embroidery+floss+thread+set',
    'accessories': 'embroidery+needle+threader+tools',
}

headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml',
    'Accept-Language': 'en-US,en;q=0.9',
}

all_images = {}

# Process saved files
for fpath, subcat in SAVED_FILES:
    try:
        with open(fpath, 'r', encoding='utf-8', errors='ignore') as f:
            html = f.read()
        # Find all walmart image URLs
        pattern = r'https://i5\.walmartimages\.com/seo/[A-Za-z0-9_.-]+\.[a-f0-9]+\.(?:jpeg|png)'
        urls = list(dict.fromkeys(re.findall(pattern, html)))
        all_images[subcat] = urls
        print(subcat + ': ' + str(len(urls)) + ' images from saved file')
    except Exception as e:
        print(subcat + ': ERROR reading file: ' + str(e)[:50])
        all_images[subcat] = []

# Do new searches
for sub, query in NEW_SEARCHES.items():
    url = 'https://www.walmart.com/search?q=' + query
    try:
        req = urllib.request.Request(url, headers=headers)
        resp = urllib.request.urlopen(req, timeout=15)
        html = resp.read().decode('utf-8', errors='ignore')
        pattern = r'https://i5\.walmartimages\.com/seo/[A-Za-z0-9_.-]+\.[a-f0-9]+\.(?:jpeg|png)'
        urls = list(dict.fromkeys(re.findall(pattern, html)))
        all_images[sub] = urls
        print(sub + ': ' + str(len(urls)) + ' images from search')
        time.sleep(1)
    except Exception as e:
        print(sub + ': ERROR searching: ' + str(e)[:50])
        all_images[sub] = []

# Download images
out_dir = r'E:\web\web18\assets\images\products'
os.makedirs(out_dir, exist_ok=True)

# Clear old generated images
for f in os.listdir(out_dir):
    if f.endswith(('.jpg', '.png')):
        os.remove(os.path.join(out_dir, f))

downloaded = {}
img_count = 0

for sub, urls in all_images.items():
    downloaded[sub] = []
    for url in urls[:5]:  # Download up to 5 per category
        img_count += 1
        ext = '.jpeg' if '.jpeg' in url else '.png'
        fname = 'img_{:02d}{}'.format(img_count, ext)
        fpath = os.path.join(out_dir, fname)
        try:
            # Use larger image size
            dl_url = url + '?odnHeight=800&odnWidth=800&odnBg=FFFFFF'
            req = urllib.request.Request(dl_url, headers=headers)
            resp = urllib.request.urlopen(req, timeout=15)
            data = resp.read()
            if len(data) > 2000:
                with open(fpath, 'wb') as f:
                    f.write(data)
                downloaded[sub].append(fname)
                print('Downloaded ' + fname + ' (' + str(len(data)) + ' bytes) - ' + sub)
            time.sleep(0.3)
        except Exception as e:
            print('FAIL ' + fname + ': ' + str(e)[:40])

# Update products.json
with open(r'E:\web\web18\assets\data\products.json', 'r', encoding='utf-8') as f:
    products = json.load(f)

for p in products:
    sub = p['subcategory']
    imgs = downloaded.get(sub, [])
    if len(imgs) >= 3:
        p['images'] = ['assets/images/products/' + imgs[i] for i in range(min(3, len(imgs)))]
    elif len(imgs) > 0:
        p['images'] = ['assets/images/products/' + imgs[i % len(imgs)] for i in range(3)]
    else:
        # Fallback: use any downloaded images
        all_dl = []
        for v in downloaded.values():
            all_dl.extend(v)
        if all_dl:
            p['images'] = ['assets/images/products/' + all_dl[i % len(all_dl)] for i in range(3)]

with open(r'E:\web\web18\assets\data\products.json', 'w', encoding='utf-8') as f:
    json.dump(products, f, indent=2)

print('\n=== SUMMARY ===')
total_imgs = sum(len(v) for v in downloaded.values())
print('Total downloaded images: ' + str(total_imgs))
print('Products updated: ' + str(len(products)))
for sub, imgs in downloaded.items():
    print('  ' + sub + ': ' + str(len(imgs)) + ' images')
