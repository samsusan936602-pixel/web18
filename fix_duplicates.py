import re, json, os, urllib.request, time

# The problem: some images are duplicated across categories because Walmart search results overlap
# Fix: download replacement images from the HTML files, skipping URLs that produce duplicates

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

# Extract ALL image URLs from each file
all_urls = {}
for sub, fpath in FILES.items():
    with open(fpath, 'r', encoding='utf-8', errors='ignore') as f:
        html = f.read()
    pattern = r'https://i5\.walmartimages\.com/seo/[A-Za-z0-9_.-]+\.[a-f0-9]+\.(?:jpeg|png)'
    urls = list(dict.fromkeys(re.findall(pattern, html)))
    all_urls[sub] = urls
    print(sub + ': ' + str(len(urls)) + ' URLs available')

# Current images per category (from the download script)
# scissors: img_01-05, rulers: img_06-10, hoops: img_11-15
# measuring: img_16-20, thread-org: img_21-25, cutting: img_26-30
# storage: img_31-35, thread-kits: img_36-40, accessories: img_41-45

# Duplicate file sizes to replace:
# img_38 (thread-kits, 11200B) = img_15 (hoops) -> need new thread-kits image
# img_39 (thread-kits, 28917B) = img_45 (accessories) -> need new thread-kits + accessories
# img_40 (thread-kits, 29730B) = img_14 (hoops) -> need new thread-kits
# img_42 (accessories, 37648B) = img_12 (hoops) -> need new accessories
# img_43 (accessories, 253758B) = img_13 (hoops) = img_37 (thread-kits) -> need new accessories + thread-kits
# img_44 (accessories, 11200B) = img_15 (hoops) = img_38 (thread-kits) -> need new accessories

# Strategy: Download images 6-10 (indices 5-9) for thread-kits and accessories
# These are categories that had duplicates

out_dir = r'E:\web\web18\assets\images\products'
headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}

# Categories that need more unique images
NEED_MORE = {
    'thread-kits': 3,  # Need 3 more (indices 5,6,7)
    'accessories': 3,  # Need 3 more (indices 5,6,7)
}

# Track all downloaded file sizes to avoid new duplicates
existing_sizes = set()
for f in os.listdir(out_dir):
    if f.endswith(('.jpeg', '.png')):
        existing_sizes.add(os.path.getsize(os.path.join(out_dir, f)))

# Download additional images for thread-kits and accessories
new_images = {}
img_count = 45  # Start after img_45

for sub, count in NEED_MORE.items():
    new_images[sub] = []
    urls = all_urls[sub]
    # Skip first 5 URLs (already downloaded), get next ones
    for url in urls[5:]:
        if len(new_images[sub]) >= count:
            break
        img_count += 1
        ext = '.jpeg' if '.jpeg' in url else '.png'
        fname = 'img_{:02d}{}'.format(img_count, ext)
        fpath = os.path.join(out_dir, fname)
        try:
            dl_url = url + '?odnHeight=800&odnWidth=800&odnBg=FFFFFF'
            req = urllib.request.Request(dl_url, headers=headers)
            resp = urllib.request.urlopen(req, timeout=15)
            data = resp.read()
            if len(data) > 2000 and len(data) not in existing_sizes:
                with open(fpath, 'wb') as f:
                    f.write(data)
                existing_sizes.add(len(data))
                new_images[sub].append(fname)
                print('OK ' + fname + ' (' + str(len(data)) + 'B) - ' + sub)
            else:
                print('SKIP ' + fname + ' (duplicate size or too small)')
            time.sleep(0.3)
        except Exception as e:
            print('FAIL ' + fname + ': ' + str(e)[:40])

# Now update products.json
# Replace duplicate images with new ones
DUPLICATE_REPLACEMENTS = {
    # thread-kits: replace img_38, img_39, img_40 with new images
    'thread-kits': {
        'assets/images/products/img_38.jpeg': None,  # Will be replaced
        'assets/images/products/img_39.jpeg': None,
        'assets/images/products/img_40.jpeg': None,
    },
    # accessories: replace img_42, img_43, img_44 with new images
    'accessories': {
        'assets/images/products/img_42.jpeg': None,
        'assets/images/products/img_43.png': None,
        'assets/images/products/img_44.jpeg': None,
    },
}

# Build replacement mapping
for sub in ['thread-kits', 'accessories']:
    new_imgs = new_images.get(sub, [])
    old_imgs = list(DUPLICATE_REPLACEMENTS[sub].keys())
    for i, old_img in enumerate(old_imgs):
        if i < len(new_imgs):
            DUPLICATE_REPLACEMENTS[sub][old_img] = 'assets/images/products/' + new_imgs[i]
            print('Replace: ' + old_img + ' -> ' + DUPLICATE_REPLACEMENTS[sub][old_img] + ' (' + sub + ')')

# Apply replacements to products.json
with open(r'E:\web\web18\assets\data\products.json', 'r', encoding='utf-8') as f:
    products = json.load(f)

replaced = 0
for p in products:
    sub = p['subcategory']
    if sub in DUPLICATE_REPLACEMENTS:
        new_images_list = []
        for img in p['images']:
            if img in DUPLICATE_REPLACEMENTS[sub] and DUPLICATE_REPLACEMENTS[sub][img]:
                new_images_list.append(DUPLICATE_REPLACEMENTS[sub][img])
                replaced += 1
            else:
                new_images_list.append(img)
        p['images'] = new_images_list

with open(r'E:\web\web18\assets\data\products.json', 'w', encoding='utf-8') as f:
    json.dump(products, f, indent=2)

# Verify no more cross-category duplicates
from collections import defaultdict
sub_imgs = defaultdict(set)
for p in products:
    for img in p['images']:
        sub_imgs[p['subcategory']].add(img)

all_imgs = {}
for sub, imgs in sub_imgs.items():
    for img in imgs:
        if img not in all_imgs:
            all_imgs[img] = []
        all_imgs[img].append(sub)

dupes = {img: subs for img, subs in all_imgs.items() if len(subs) > 1}
print('\n=== After fix ===')
print('Images replaced: ' + str(replaced))
if dupes:
    print('STILL DUPLICATED:')
    for img, subs in dupes.items():
        print('  ' + img + ' -> ' + ', '.join(subs))
else:
    print('No cross-category duplicates!')

# Also check file-level duplicates
size_map = defaultdict(list)
for f in os.listdir(out_dir):
    if f.endswith(('.jpeg', '.png')):
        size = os.path.getsize(os.path.join(out_dir, f))
        size_map[size].append(f)

file_dupes = {s: fs for s, fs in size_map.items() if len(fs) > 1}
if file_dupes:
    print('\nFile-level duplicates still exist:')
    for size, fnames in file_dupes.items():
        print('  ' + str(size) + 'B: ' + ', '.join(fnames))
else:
    print('\nNo file-level duplicates!')
