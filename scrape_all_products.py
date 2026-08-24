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
    if f.endswith(('.jpeg', '.jpg', '.png')):
        os.remove(os.path.join(out_dir, f))

with open(r'E:\web\web18\assets\data\products.json', 'r', encoding='utf-8') as f:
    products = json.load(f)

sub_products = defaultdict(list)
for i, p in enumerate(products):
    sub_products[p['subcategory']].append((i, p))

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}

existing_sizes = set()
downloaded = {}
total_ok = 0
total_fail = 0

for sub, prods in sub_products.items():
    downloaded[sub] = []
    urls = all_urls.get(sub, [])
    url_idx = 0
    for j, (i, product) in enumerate(prods):
        success = False
        while url_idx < len(urls):
            url = urls[url_idx]
            url_idx += 1
            ext = '.jpeg' if '.jpeg' in url else '.png'
            fname = 'prod_{:03d}{}'.format(i + 1, ext)
            fpath = os.path.join(out_dir, fname)
            try:
                dl_url = url + '?odnHeight=800&odnWidth=800&odnBg=FFFFFF'
                req = urllib.request.Request(dl_url, headers=headers)
                resp = urllib.request.urlopen(req, timeout=15)
                data = resp.read()
                if len(data) > 3000 and len(data) not in existing_sizes:
                    with open(fpath, 'wb') as f:
                        f.write(data)
                    existing_sizes.add(len(data))
                    downloaded[sub].append(fname)
                    product['images'] = [
                        'assets/images/products/' + fname,
                        'assets/images/products/' + fname,
                        'assets/images/products/' + fname,
                    ]
                    success = True
                    total_ok += 1
                    print('OK prod_{:03d} {} ({:.0f}KB)'.format(i+1, product['name'][:35], len(data)/1024))
                    time.sleep(0.2)
                    break
                else:
                    continue
            except:
                continue
        if not success:
            total_fail += 1
            print('FAIL prod_{:03d} {}'.format(i+1, product['name'][:35]))

with open(r'E:\web\web18\assets\data\products.json', 'w', encoding='utf-8') as f:
    json.dump(products, f, indent=2)

total_dl = sum(len(v) for v in downloaded.values())
print('\n=== SUMMARY ===')
print('Downloaded: ' + str(total_ok) + '/' + str(len(products)))
print('Failed: ' + str(total_fail))
for sub, imgs in downloaded.items():
    print('  ' + sub + ': ' + str(len(imgs)) + '/' + str(len(sub_products[sub])))
actual = [f for f in os.listdir(out_dir) if f.endswith(('.jpeg', '.png'))]
print('Total files on disk: ' + str(len(actual)))
