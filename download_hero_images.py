import re, os, urllib.request, time

# Use Walmart image URLs from saved HTML files
FILES = {
    'sewing': r'C:\Users\app\.local\share\opencode\tool-output\tool_f807f96c4001FdIQnJv797qADp',
    'quilting': r'C:\Users\app\.local\share\opencode\tool-output\tool_f807f9e770018nRs61XM6wDW3U',
    'embroidery': r'C:\Users\app\.local\share\opencode\tool-output\tool_f807f9892001Oz2uX2rtMvJE9S',
}

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}

hero_dir = r'E:\web\web18\assets\images\hero'
os.makedirs(hero_dir, exist_ok=True)

# Clear old PIL-generated images
for f in os.listdir(hero_dir):
    if f.endswith(('.jpg', '.png', '.jpeg')):
        os.remove(os.path.join(hero_dir, f))

# Extract URLs from each file
all_urls = {}
for key, fpath in FILES.items():
    with open(fpath, 'r', encoding='utf-8', errors='ignore') as f:
        html = f.read()
    pattern = r'https://i5\.walmartimages\.com/seo/[A-Za-z0-9_.-]+\.[a-f0-9]+\.(?:jpeg|png)'
    urls = list(dict.fromkeys(re.findall(pattern, html)))
    all_urls[key] = urls
    print(key + ': ' + str(len(urls)) + ' URLs')

# Download images for different purposes
# hero.jpg - wide hero background (use sewing category, large size)
# category-sewing.jpg - portrait 3:4 (use sewing)
# category-quilting.jpg - portrait 3:4 (use quilting)
# category-embroidery.jpg - portrait 3:4 (use embroidery)
# promo-banner.jpg - wide banner (use quilting)
# brand-story.jpg - 4:3 landscape (use embroidery)
# about-workshop.jpg - 4:3 landscape (use sewing)
# team-1.jpg ~ team-4.jpg - square avatars (mix of all)

downloads = [
    ('hero.jpg', all_urls['sewing'][0], 1600, 900),
    ('category-sewing.jpg', all_urls['sewing'][1], 800, 1000),
    ('category-quilting.jpg', all_urls['quilting'][0], 800, 1000),
    ('category-embroidery.jpg', all_urls['embroidery'][0], 800, 1000),
    ('promo-banner.jpg', all_urls['quilting'][2], 1600, 600),
    ('brand-story.jpg', all_urls['embroidery'][1], 1200, 900),
    ('about-workshop.jpg', all_urls['sewing'][3], 800, 600),
    ('team-1.jpg', all_urls['sewing'][4], 300, 300),
    ('team-2.jpg', all_urls['quilting'][1], 300, 300),
    ('team-3.jpg', all_urls['embroidery'][2], 300, 300),
    ('team-4.jpg', all_urls['quilting'][3], 300, 300),
]

existing_sizes = set()

for fname, url, w, h in downloads:
    fpath = os.path.join(hero_dir, fname)
    try:
        dl_url = url + '?odnHeight=' + str(h) + '&odnWidth=' + str(w) + '&odnBg=FFFFFF'
        req = urllib.request.Request(dl_url, headers=headers)
        resp = urllib.request.urlopen(req, timeout=15)
        data = resp.read()
        if len(data) > 2000 and len(data) not in existing_sizes:
            with open(fpath, 'wb') as f:
                f.write(data)
            existing_sizes.add(len(data))
            print('OK ' + fname + ' (' + str(len(data)) + 'B)')
        else:
            # Try with different size
            dl_url2 = url + '?odnHeight=800&odnWidth=800&odnBg=FFFFFF'
            req2 = urllib.request.Request(dl_url2, headers=headers)
            resp2 = urllib.request.urlopen(req2, timeout=15)
            data2 = resp2.read()
            if len(data2) > 2000 and len(data2) not in existing_sizes:
                with open(fpath, 'wb') as f:
                    f.write(data2)
                existing_sizes.add(len(data2))
                print('OK ' + fname + ' (' + str(len(data2)) + 'B) [alt size]')
            else:
                print('SKIP ' + fname + ' (duplicate)')
        time.sleep(0.3)
    except Exception as e:
        print('FAIL ' + fname + ': ' + str(e)[:50])

print('\nDone! Files in hero dir:')
for f in sorted(os.listdir(hero_dir)):
    if f.endswith(('.jpg', '.png', '.jpeg')):
        print('  ' + f + ': ' + str(os.path.getsize(os.path.join(hero_dir, f))) + 'B')
