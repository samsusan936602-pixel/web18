import re, json, os, urllib.request, time

# All saved Walmart HTML files with their subcategory mapping
FILES = {
    'scissors': r'C:\Users\app\.local\share\opencode\tool-output\tool_f807f96c4001FdIQnJv797qADp',
    'rulers': r'C:\Users\app\.local\share\opencode\tool-output\tool_f807f9e770018nRs61XM6wDW3U',
    'hoops': r'C:\Users\app\.local\share\opencode\tool-output\tool_f807f9892001Oz2uX2rtMvJE9S',
    'measuring-tools': r'C:\Users\app\.local\share\opencode\tool-output\tool_f834437430012wW7YMb9LBl58H',
    'thread-organizer': r'C:\Users\app\.local\share\opencode\tool-output\tool_f834434300013pbXDc0TB4U9v1',
    'cutting-mats': r'C:\Users\app\.local\share\opencode\tool-output\tool_f834432a1001KqToPAOTS72mQ9',
    'storage': r'C:\Users\app\.local\share\opencode\tool-output\tool_f834439cf001ks9docMr65K2KI',
    'thread-kits': r'C:\Users\app\.local\share\opencode\tool-output\tool_f83442e1d001zG8vQB8v7QLvTz',
    'accessories': r'C:\Users\app\.local\share\opencode\tool-output\tool_f83442fe7001l45gQ0gPiabCSB',
}

# Extract image URLs from each file
all_urls = {}
for sub, fpath in FILES.items():
    try:
        with open(fpath, 'r', encoding='utf-8', errors='ignore') as f:
            html = f.read()
        # Pattern: i5.walmartimages.com/seo/ProductName_id.hash.jpeg
        pattern = r'https://i5\.walmartimages\.com/seo/[A-Za-z0-9_.-]+\.[a-f0-9]+\.(?:jpeg|png)'
        urls = list(dict.fromkeys(re.findall(pattern, html)))
        all_urls[sub] = urls
        print(sub + ': ' + str(len(urls)) + ' image URLs found')
    except Exception as e:
        print(sub + ': ERROR ' + str(e)[:50])
        all_urls[sub] = []

# Download images - 5 per subcategory
out_dir = r'E:\web\web18\assets\images\products'
os.makedirs(out_dir, exist_ok=True)

# Clear old images
for f in os.listdir(out_dir):
    if f.endswith(('.jpg', '.jpeg', '.png')):
        os.remove(os.path.join(out_dir, f))

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}

downloaded = {}
img_count = 0

for sub, urls in all_urls.items():
    downloaded[sub] = []
    for url in urls[:5]:
        img_count += 1
        ext = '.jpeg' if '.jpeg' in url else '.png'
        fname = 'img_{:02d}{}'.format(img_count, ext)
        fpath = os.path.join(out_dir, fname)
        try:
            # Request larger image
            dl_url = url + '?odnHeight=800&odnWidth=800&odnBg=FFFFFF'
            req = urllib.request.Request(dl_url, headers=headers)
            resp = urllib.request.urlopen(req, timeout=15)
            data = resp.read()
            if len(data) > 2000:
                with open(fpath, 'wb') as f:
                    f.write(data)
                downloaded[sub].append(fname)
                print('OK ' + fname + ' (' + str(len(data)) + 'B) - ' + sub)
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
        p['images'] = ['assets/images/products/' + imgs[i] for i in range(3)]
    elif len(imgs) > 0:
        p['images'] = ['assets/images/products/' + imgs[i % len(imgs)] for i in range(3)]
    else:
        # Fallback: use scissors images
        fb = downloaded.get('scissors', [])
        if fb:
            p['images'] = ['assets/images/products/' + fb[i % len(fb)] for i in range(3)]

with open(r'E:\web\web18\assets\data\products.json', 'w', encoding='utf-8') as f:
    json.dump(products, f, indent=2)

print('\n=== SUMMARY ===')
total = sum(len(v) for v in downloaded.values())
print('Total images: ' + str(total))
print('Products updated: ' + str(len(products)))
for sub, imgs in downloaded.items():
    print('  ' + sub + ': ' + str(len(imgs)) + ' images')
