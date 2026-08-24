import re, json, os, urllib.request, time
from collections import defaultdict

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

all_urls = {}
for sub, fpath in FILES.items():
    with open(fpath, 'r', encoding='utf-8', errors='ignore') as f:
        html = f.read()
    pattern = r'https://i5\.walmartimages\.com/seo/[A-Za-z0-9_.-]+\.[a-f0-9]+\.(?:jpeg|png)'
    urls = list(dict.fromkeys(re.findall(pattern, html)))
    all_urls[sub] = urls
    print(sub + ': ' + str(len(urls)) + ' URLs')

out_dir = r'E:\web\web18\assets\images\products'
os.makedirs(out_dir, exist_ok=True)

for f in os.listdir(out_dir):
    if f.endswith(('.jpeg', '.png', '.jpg')):
        os.remove(os.path.join(out_dir, f))

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}

downloaded = {}
img_count = 0
existing_sizes = set()

for sub in ['scissors', 'rulers', 'hoops', 'measuring-tools', 'thread-organizer',
            'cutting-mats', 'storage', 'thread-kits', 'accessories']:
    downloaded[sub] = []
    urls = all_urls[sub]
    for url in urls[:25]:
        if len(downloaded[sub]) >= 11:
            break
        img_count += 1
        ext = '.jpeg' if '.jpeg' in url else '.png'
        fname = 'img_{:03d}{}'.format(img_count, ext)
        fpath_out = os.path.join(out_dir, fname)
        try:
            dl_url = url + '?odnHeight=800&odnWidth=800&odnBg=FFFFFF'
            req = urllib.request.Request(dl_url, headers=headers)
            resp = urllib.request.urlopen(req, timeout=15)
            data = resp.read()
            if len(data) > 2000 and len(data) not in existing_sizes:
                with open(fpath_out, 'wb') as f:
                    f.write(data)
                existing_sizes.add(len(data))
                downloaded[sub].append(fname)
            time.sleep(0.2)
        except:
            pass
    print(sub + ': downloaded ' + str(len(downloaded[sub])) + ' images')

with open(r'E:\web\web18\assets\data\products.json', 'r', encoding='utf-8') as f:
    products = json.load(f)

sub_products = defaultdict(list)
for p in products:
    sub_products[p['subcategory']].append(p)

for sub, prods in sub_products.items():
    imgs = downloaded.get(sub, [])
    if not imgs:
        continue
    n = len(imgs)
    for i, p in enumerate(prods):
        primary = i % n
        second = (i + 1) % n
        third = (i + 2) % n
        p['images'] = [
            'assets/images/products/' + imgs[primary],
            'assets/images/products/' + imgs[second],
            'assets/images/products/' + imgs[third],
        ]

with open(r'E:\web\web18\assets\data\products.json', 'w', encoding='utf-8') as f:
    json.dump(products, f, indent=2)

total_imgs = sum(len(v) for v in downloaded.values())
print('\n=== SUMMARY ===')
print('Total unique images: ' + str(total_imgs))
print('Products updated: ' + str(len(products)))
for sub, imgs in downloaded.items():
    print('  ' + sub + ': ' + str(len(imgs)) + ' images for ' + str(len(sub_products[sub])) + ' products')

size_map = defaultdict(list)
for f in os.listdir(out_dir):
    if f.endswith(('.jpeg', '.png')):
        s = os.path.getsize(os.path.join(out_dir, f))
        size_map[s].append(f)
file_dupes = {s: fs for s, fs in size_map.items() if len(fs) > 1}
if file_dupes:
    print('FILE DUPLICATES: ' + str(len(file_dupes)))
else:
    print('No file duplicates!')

# Show first 3 scissors products to verify unique images
print('\n=== Verify scissors (first 3) ===')
for p in sub_products['scissors'][:3]:
    print(p['name'][:40] + ': ' + ', '.join(p['images']))
