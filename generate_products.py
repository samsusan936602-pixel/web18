#!/usr/bin/env python3
"""Generate 90+ sewing & quilting products for products.json"""

import json
import os

BRANDS = [
    "CraftRight", "StitchPro", "QuiltMaster", "ThreadEase", "SewLux",
    "NeedleCraft", "FabricJoy", "PrecisionCut", "HoopArt", "BobbinBox"
]

TAGS_POOL = ["bestseller", "new", "sale", "featured"]

def img(seed):
    return f"https://picsum.photos/seed/{seed}/800/800"

def make_product(pid, name, slug, category, subcategory, price, compare_at,
                 desc, short_desc, sku, stock, rating, reviews, tags, brand,
                 variants, img_seeds):
    return {
        "id": pid,
        "name": name,
        "slug": slug,
        "category": category,
        "subcategory": subcategory,
        "price": round(price, 2),
        "compareAtPrice": round(compare_at, 2),
        "description": desc,
        "shortDescription": short_desc,
        "images": [img(s) for s in img_seeds],
        "variants": variants,
        "sku": sku,
        "stock": stock,
        "rating": rating,
        "reviewCount": reviews,
        "tags": tags,
        "brand": brand
    }

products = []

# ============================================================
# 1. SCISSORS (sewing-tools / scissors) — 11 products
# ============================================================
scissors = [
    ("Professional Fabric Shears 8 inch", 29.99, 39.99,
     "These professional-grade fabric shears feature razor-sharp stainless steel blades that glide through cotton, linen, silk, and denim with ease. The ergonomically designed offset handle reduces hand fatigue during long cutting sessions, making them perfect for quilters and garment makers alike.",
     "Razor-sharp 8-inch fabric shears with ergonomic offset handle.",
     ["Size", ["8 inch", "10 inch", "12 inch"]], ["Handle", ["Gold Handle", "Silver Handle"]]),
    ("Embroidery Stork Scissors 4 inch", 12.99, 16.99,
     "Delicate stork-shaped embroidery scissors with fine pointed tips for precise thread snipping and detail work. Made from high-carbon German steel with a gold-plated finish, these ornamental scissors are both functional and beautiful.",
     "Decorative stork scissors for precise embroidery thread cutting.",
     ["Size", ["4 inch", "5 inch"]], ["Finish", ["Gold", "Silver"]]),
    ("Rotary Cutter 45mm Ergonomic", 18.99, 24.99,
     "A 45mm rotary cutter with an ergonomic gel-grip handle that contours to your hand for comfortable cutting. The safety guard retracts automatically, and the titanium-coated blade stays sharp through hundreds of cuts on fabric, felt, and paper.",
     "Ergonomic 45mm rotary cutter with safety guard.",
     ["Blade Size", ["28mm", "45mm", "60mm"]], ["Color", ["Purple", "Blue", "Pink"]]),
    ("Pinking Shears 9 inch Stainless Steel", 22.99, 29.99,
     "Professional pinking shears with precision-ground zigzag blades that create clean, fray-resistant edges on woven fabrics. The stainless steel construction ensures long-lasting sharpness, while the cushioned handle provides comfort for extended use.",
     "9-inch pinking shears for clean fray-resistant edges.",
     ["Size", ["8 inch", "9 inch", "10 inch"]], ["Handle", ["Black", "Navy"]]),
    ("Spring-Loaded Thread Snips 6 inch", 14.99, 19.99,
     "Spring-loaded thread snips that automatically open after each cut, reducing hand strain during embroidery and quilting. The micro-serrated blades grip thread firmly for clean cuts without fraying, and the safety latch keeps blades closed when not in use.",
     "Spring-loaded thread snips with micro-serrated blades.",
     ["Size", ["5 inch", "6 inch"]], ["Color", ["Green", "Red"]]),
    ("Duckbill Applique Scissors 6 inch", 27.99, 34.99,
     "Specialty duckbill applique scissors with a wide flat blade that lifts and protects the underlying fabric while cutting close to the applique edge. The offset design prevents accidental cutting of the base layer, making them ideal for needle-turn and machine applique.",
     "Duckbill scissors for precise applique cutting.",
     ["Size", ["6 inch", "7 inch"]], ["Handle", ["Blue", "Purple"]]),
    ("Heavy Duty Tailor Shears 12 inch", 39.99, 49.99,
     "Forged from high-carbon steel, these 12-inch tailor shears cut through multiple layers of heavy fabric, leather, and canvas with minimal effort. The large bent-handled design allows for smooth cutting on a flat surface, and the adjustable tension screw lets you customize blade pressure.",
     "Heavy-duty 12-inch tailor shears for thick fabrics.",
     ["Size", ["10 inch", "12 inch"]], ["Handle", ["Chrome", "Black"]]),
    ("Curved Tip Embroidery Scissors 4.5 inch", 11.99, 15.99,
     "Curved-tip embroidery scissors designed for precise cutting in tight spaces and hoop work. The upward-curved blades allow you to clip threads close to the fabric surface without snipping the ground cloth, and the stainless steel construction resists rust.",
     "Curved-tip scissors for tight-space embroidery work.",
     ["Size", ["4 inch", "4.5 inch"]], ["Finish", ["Matte", "Polished"]]),
    ("Non-Stick Coated Scissors 8 inch", 24.99, 32.99,
     "Non-stick coated scissors that cut through adhesive-backed fabrics, fusible web, and vinyl without gumming up. The titanium-coated blades are six times harder than stainless steel, and the soft-grip handle provides excellent control.",
     "Non-stick scissors for adhesive fabrics and fusible web.",
     ["Size", ["8 inch", "10 inch"]], ["Color", ["Teal", "Orange"]]),
    ("Mini Razor Edge Nippers 3.5 inch", 9.99, 13.99,
     "Compact razor-edge nippers for quick thread cutting and seam ripping. The ultra-sharp pointed blades reach tight seams, and the finger loop design allows for one-handed operation while sewing at the machine.",
     "Mini nippers for quick thread and seam work.",
     ["Color", ["Pink", "Yellow", "Green"]],),
    ("Left-Handed Fabric Shears 9 inch", 32.99, 42.99,
     "True left-handed fabric shears with reversed blades for clean, accurate cuts without fabric distortion. The forged stainless steel blades hold their edge beautifully, and the cushioned handle is contoured for left-handed comfort.",
     "Left-handed 9-inch fabric shears with reversed blades.",
     ["Size", ["8 inch", "9 inch", "10 inch"]], ["Handle", ["Red", "Black"]]),
]

for i, item in enumerate(scissors, 1):
    pid = f"ST-SC-{i:03d}"
    name, price, compare, desc, short, *variant_data = item
    img_seeds = [f"scissors{i}a", f"scissors{i}b", f"scissors{i}c"]
    variants = []
    for v in variant_data:
        if isinstance(v, list) and len(v) == 2:
            variants.append({"name": v[0], "options": v[1]})
    tags = [TAGS_POOL[(i + 0) % 4]] if i % 3 == 0 else [TAGS_POOL[(i + 2) % 4]]
    if i % 5 == 0:
        tags.append("bestseller")
    products.append(make_product(
        pid, name, name.lower().replace(" ", "-"), "sewing-tools", "scissors",
        price, compare, desc, short, f"SC-{i:03d}",
        30 + (i * 7) % 70, round(4.2 + (i % 8) * 0.1, 1), 20 + (i * 17) % 330,
        list(set(tags)), BRANDS[i % len(BRANDS)], variants, img_seeds
    ))

# ============================================================
# 2. MEASURING TOOLS (sewing-tools / measuring-tools) — 11 products
# ============================================================
measuring = [
    ("Retractable Measuring Tape 60 inch", 6.99, 9.99,
     "A durable 60-inch retractable measuring tape with both imperial and metric markings printed in clear, easy-to-read type. The compact case features a push-button retractor and belt clip, making it convenient to carry during fitting and alterations.",
     "60-inch dual-scale retractable measuring tape with belt clip.",
     ["Length", ["60 inch", "120 inch"]], ["Color", ["Yellow", "White", "Pink"]]),
    ("Quilting Ruler 6.5 x 24.5 inch", 24.99, 32.99,
     "A premium quilting ruler with laser-cut precision markings in 1-inch grids and 1/8-inch increments. The non-slip ring backing keeps the ruler firmly in place on fabric, and the patented double-line design makes fussy cutting and squaring blocks effortless.",
     "6.5x24.5-inch quilting ruler with non-slip backing.",
     ["Size", ["6.5x24.5", "8.5x24.5", "6x24"]], ["Color", ["Clear", "Tinted"]]),
    ("Seam Gauge Stainless Steel 6 inch", 4.99, 7.99,
     "A versatile 6-inch stainless steel seam gauge with a sliding marker that holds your measurement securely. Perfect for hem allowances, button spacing, seam allowances, and pleat depths, this compact tool is a must-have for any sewing kit.",
     "6-inch sliding seam gauge for accurate measurements.",
     ["Size", ["6 inch", "8 inch"]], ["Color", ["Silver", "Gold"]]),
    ("Adjustable Square Ruler 12 inch", 19.99, 25.99,
     "An adjustable 12-inch square ruler that combines an L-square and T-square in one tool, perfect for squaring quilt blocks and marking right angles. The clear acrylic construction with bold black markings ensures visibility on both light and dark fabrics.",
     "Adjustable 12-inch square ruler for quilt blocks and right angles.",
     ["Size", ["12 inch", "16 inch"]], ["Style", ["Standard", "Glow"]]),
    ("Flexible Curve Ruler 24 inch", 14.99, 19.99,
     "A 24-inch flexible curve ruler that holds any shape for tracing curves, armholes, necklines, and hip lines on patterns. The lead-core construction maintains its position until you reshape it, and the smooth outer coating won't snag delicate fabrics.",
     "Flexible curve ruler for tracing complex curves.",
     ["Length", ["24 inch", "36 inch"]], ["Color", ["Blue", "Green"]]),
    ("Hem Ruler with Adjustable Guide 8 inch", 12.99, 16.99,
     "An 8-inch hem ruler with an adjustable sliding guide that ensures consistent hem depths from 1/4 inch to 4 inches. The clear acrylic design lets you see your fabric underneath, and the beveled edge prevents marking pencil smudging.",
     "Hem ruler with adjustable guide for consistent hems.",
     ["Size", ["8 inch", "12 inch"]], ["Color", ["Clear", "Tinted"]]),
    ("Quilter's Tape Measure 120 inch Double-Sided", 8.99, 12.99,
     "A double-sided 120-inch tape measure with inches on one side and centimeters on the other, printed in large, easy-to-read numerals. The fiberglass construction prevents stretching and shrinking, ensuring accurate measurements for years of use.",
     "120-inch fiberglass tape measure with dual-scale printing.",
     ["Length", ["120 inch", "60 inch"]], ["Color", ["Yellow", "White"]]),
    ("Magnetic Measuring Guide Set", 15.99, 21.99,
     "A set of magnetic measuring guides that snap onto your sewing machine's throat plate to maintain consistent seam allowances. Includes guides for 1/4 inch, 3/8 inch, 1/2 inch, and 5/8 inch seams, with strong magnets that stay firmly in place.",
     "Magnetic seam guide set for consistent seam allowances.",
     ["Pieces", ["4 Piece Set", "6 Piece Set"]], ["Color", ["Silver", "Multi"]]),
    ("T-Square Acrylic Ruler 24 inch", 17.99, 23.99,
     "A 24-inch acrylic T-square ruler with precision-etched markings that won't fade or wear off. Perfect for squaring fabric edges, marking cutting lines, and aligning patterns on large quilting projects, with frosted non-slip pads on the underside.",
     "24-inch acrylic T-square for squaring and marking.",
     ["Size", ["24 inch", "36 inch"]], ["Color", ["Clear", "Tinted"]]),
    ("Button Hole Spacing Gauge 5 inch", 5.99, 8.99,
     "A specialized 5-inch buttonhole spacing gauge that ensures even button and buttonhole placement every time. The sliding markers lock at precise intervals, and the stainless steel construction provides lasting durability for garment sewing.",
     "Buttonhole spacing gauge for even button placement.",
     ["Size", ["5 inch", "7 inch"]], ["Finish", ["Chrome", "Matte"]]),
    ("Multi-Grid Cutting Ruler 10 x 10 inch", 21.99, 28.99,
     "A 10x10-inch multi-grid cutting ruler with 1-inch grid lines, 1/4-inch hash marks, and 45-degree diagonal lines for precise squaring of quilt blocks. The frosted non-slip backing and beveled edge make cutting safe and accurate.",
     "10x10-inch multi-grid ruler with diagonal lines.",
     ["Size", ["10x10", "12.5x12.5", "8x8"]], ["Color", ["Clear", "Tinted"]]),
]

for i, item in enumerate(measuring, 1):
    pid = f"ST-MT-{i:03d}"
    name, price, compare, desc, short, *variant_data = item
    img_seeds = [f"measuring{i}a", f"measuring{i}b", f"measuring{i}c"]
    variants = []
    for v in variant_data:
        if isinstance(v, list) and len(v) == 2:
            variants.append({"name": v[0], "options": v[1]})
    tags = [TAGS_POOL[(i + 1) % 4]] if i % 4 == 0 else [TAGS_POOL[(i + 3) % 4]]
    if i % 3 == 0:
        tags.append("featured")
    products.append(make_product(
        pid, name, name.lower().replace(" ", "-"), "sewing-tools", "measuring-tools",
        price, compare, desc, short, f"MT-{i:03d}",
        20 + (i * 9) % 80, round(4.3 + (i % 7) * 0.1, 1), 15 + (i * 23) % 335,
        list(set(tags)), BRANDS[(i + 2) % len(BRANDS)], variants, img_seeds
    ))

# ============================================================
# 3. THREAD ORGANIZER (sewing-tools / thread-organizer) — 11 products
# ============================================================
thread_org = [
    ("Wooden Thread Rack 60 Spool", 34.99, 44.99,
     "A beautiful handcrafted wooden thread rack that holds up to 60 spools of sewing thread neatly on angled wooden dowels. The wall-mountable design saves valuable workspace, and the natural oak finish complements any sewing room decor.",
     "60-spool wooden thread rack with wall-mount design.",
     ["Capacity", ["30 Spool", "60 Spool", "120 Spool"]], ["Finish", ["Natural Oak", "Walnut", "White"]]),
    ("Bobbin Box Clear 25 Bobbin", 9.99, 13.99,
     "A transparent bobbin storage box with individual compartments that keep up to 25 bobbins organized and tangle-free. The snap-tight lid prevents bobbins from spilling, and the clear design lets you see thread colors at a glance.",
     "Clear bobbin box holding 25 bobbins with secure lid.",
     ["Capacity", ["25 Bobbin", "50 Bobbin"]], ["Color", ["Clear", "Tinted"]]),
    ("Thread Spool Holder Desktop 30 Spool", 19.99, 26.99,
     "A desktop thread spool holder with a tiered design that displays 30 spools at a comfortable viewing angle. The sturdy wooden base has non-slip feet, and the angled dowels prevent spools from sliding off when removing one.",
     "Tiered desktop holder for 30 thread spools.",
     ["Capacity", ["20 Spool", "30 Spool", "50 Spool"]], ["Finish", ["Natural", "Espresso"]]),
    ("Bobbin Ring Organizer Silicone 50 Bobbin", 11.99, 15.99,
     "A flexible silicone bobbin ring that holds 50 bobbins upright and visible around its circumference. The soft silicone grips bobbins gently without damaging thread, and the open-center design allows easy access from any angle.",
     "Silicone bobbin ring holding 50 bobbins upright.",
     ["Capacity", ["30 Bobbin", "50 Bobbin", "80 Bobbin"]], ["Color", ["Purple", "Teal", "Pink"]]),
    ("Stackable Thread Storage Tower 40 Spool", 27.99, 35.99,
     "A stackable thread storage tower with four removable trays, each holding 10 spools. The clear acrylic construction lets you see all colors at once, and the snap-lock system keeps trays securely stacked while allowing quick removal.",
     "Stackable acrylic tower for 40 thread spools.",
     ["Capacity", ["40 Spool", "80 Spool"]], ["Color", ["Clear", "Smoke"]]),
    ("Magnetic Thread Holder Wall Strip 24 inch", 16.99, 22.99,
     "A magnetic wall strip that holds metal-topped thread spools securely without pegs or dowels. The 24-inch strip mounts easily with included hardware, and the strong magnetic surface keeps spools in place even in active sewing rooms.",
     "24-inch magnetic wall strip for metal-topped spools.",
     ["Length", ["18 inch", "24 inch", "36 inch"]], ["Color", ["Silver", "Black"]]),
    ("Bobbin Box with Thread Color Chart 40 Bobbin", 14.99, 19.99,
     "A bobbin storage box with a built-in color chart that lets you match bobbins to spool colors at a glance. Holds 40 bobbins in individual slots with a see-through lid, and the chart panel slides out for easy updating.",
     "40-bobbin box with built-in thread color chart.",
     ["Capacity", ["40 Bobbin", "60 Bobbin"]], ["Color", ["Clear", "Blue"]]),
    ("Thread Cabinet with Drawers 80 Spool", 49.99, 64.99,
     "A compact thread storage cabinet with three pull-out drawers, each holding up to 80 spools on angled dowels. The solid wood construction with dovetail joints ensures durability, and the felt-lined drawer bottoms prevent noise.",
     "Three-drawer wooden thread cabinet for 80 spools per drawer.",
     ["Drawers", ["3 Drawer", "5 Drawer"]], ["Finish", ["Oak", "Cherry", "White"]]),
    ("Portable Thread Travel Case 20 Spool", 18.99, 24.99,
     "A portable thread travel case with foam inserts that hold 20 spools and 20 bobbins securely during transport. The hard-shell exterior protects contents, and the carrying handle and latch closure make it perfect for retreats and classes.",
     "Portable hard-shell case for 20 spools and 20 bobbins.",
     ["Capacity", ["10 Spool", "20 Spool", "30 Spool"]], ["Color", ["Black", "Blue", "Pink"]]),
    ("Wall-Mount Thread Organizer pegboard 50 Spool", 29.99, 38.99,
     "A pegboard-style wall-mount thread organizer with 50 adjustable pegs that accommodate various spool sizes. The included spacing guide helps you arrange spools by color family, and the mounting hardware is suitable for drywall or wood surfaces.",
     "Pegboard thread organizer with 50 adjustable pegs.",
     ["Capacity", ["30 Spool", "50 Spool", "75 Spool"]], ["Color", ["White", "Gray"]]),
    ("Bamboo Thread Spool Stand 12 Spool", 13.99, 18.99,
     "An eco-friendly bamboo thread spool stand that holds 12 spools in a compact footprint. The natural bamboo finish is both beautiful and sustainable, and the angled design lets you read thread labels without removing spools.",
     "Compact bamboo stand for 12 thread spools.",
     ["Capacity", ["8 Spool", "12 Spool", "16 Spool"]], ["Finish", ["Natural Bamboo"]]),
]

for i, item in enumerate(thread_org, 1):
    pid = f"ST-TO-{i:03d}"
    name, price, compare, desc, short, *variant_data = item
    img_seeds = [f"threadorg{i}a", f"threadorg{i}b", f"threadorg{i}c"]
    variants = []
    for v in variant_data:
        if isinstance(v, list) and len(v) == 2:
            variants.append({"name": v[0], "options": v[1]})
    tags = [TAGS_POOL[(i + 2) % 4]] if i % 2 == 0 else [TAGS_POOL[(i + 1) % 4]]
    if i % 4 == 0:
        tags.append("new")
    products.append(make_product(
        pid, name, name.lower().replace(" ", "-"), "sewing-tools", "thread-organizer",
        price, compare, desc, short, f"TO-{i:03d}",
        15 + (i * 6) % 85, round(4.2 + (i % 9) * 0.1, 1), 15 + (i * 19) % 335,
        list(set(tags)), BRANDS[(i + 4) % len(BRANDS)], variants, img_seeds
    ))

# ============================================================
# 4. CUTTING MATS (quilting / cutting-mats) — 11 products
# ============================================================
cutting_mats = [
    ("Self-Healing Cutting Mat 18x24 inch", 22.99, 29.99,
     "A professional self-healing cutting mat that absorbs blade cuts and reseals for thousands of cuts. The 5-layer PVC construction provides a durable cutting surface on both sides, with imperial grid markings on one side and metric on the other.",
     "18x24-inch self-healing cutting mat with dual grid.",
     ["Size", ["18x24", "24x36", "12x18"]], ["Color", ["Green", "Blue", "Gray"]]),
    ("Rotary Cutting Mat 12x18 inch Double-Sided", 12.99, 17.99,
     "A compact 12x18-inch double-sided rotary cutting mat perfect for small projects and travel. The self-healing surface preserves blade sharpness, with 1-inch grid lines and 1/4-inch hash marks for precise fabric cutting.",
     "Compact 12x18-inch double-sided rotary cutting mat.",
     ["Size", ["12x18", "8x12"]], ["Color", ["Green", "Pink"]]),
    ("Self-Healing Cutting Mat 24x36 inch Professional", 39.99, 52.99,
     "A large 24x36-inch professional cutting mat with 5-layer construction that self-heals after cuts. Features angled grid lines at 30, 45, and 60 degrees for precise bias cutting, with non-slip corners that keep the mat firmly on your table.",
     "24x36-inch professional cutting mat with angle markings.",
     ["Size", ["24x36", "36x58"]], ["Color", ["Green", "Gray", "Blue"]]),
    ("Foldable Cutting Mat 18x24 inch", 19.99, 25.99,
     "An innovative foldable cutting mat that collapses to half its size for easy storage and transport. The self-healing surface works perfectly even after repeated folding, and the hinge-free design eliminates seam lines on the cutting surface.",
     "Foldable 18x24-inch cutting mat for easy storage.",
     ["Size", ["18x24", "12x18"]], ["Color", ["Green", "Purple"]]),
    ("Cutting Mat Set 3 Piece with Ruler", 29.99, 39.99,
     "A complete cutting mat set including three self-healing mats (12x18, 18x24, and 24x36 inches) and a 6x24-inch acrylic ruler. All mats feature dual grid markings and angle lines, making this set perfect for quilters of all skill levels.",
     "3-piece cutting mat set with bonus acrylic ruler.",
     ["Sets", ["3 Piece Set", "5 Piece Set"]], ["Color", ["Green", "Blue"]]),
    ("Omnigrid Cutting Mat 12x12 inch", 9.99, 13.99,
     "A 12x12-inch Omnigrid cutting mat with a premium self-healing surface designed specifically for squaring quilt blocks. The precision grid markings and 45-degree angle lines make it easy to cut accurate squares, triangles, and diamonds.",
     "12x12-inch Omnigrid mat for quilt block squaring.",
     ["Size", ["12x12", "16x16"]], ["Color", ["Green", "Yellow"]]),
    ("Rotary Cutting Mat 36x58 inch Extra Large", 59.99, 79.99,
     "An extra-large 36x58-inch cutting mat that covers your entire work surface for big quilting projects. The thick 3mm self-healing core withstands heavy rotary cutting, and the double-sided design doubles the mat's lifespan.",
     "Extra-large 36x58-inch cutting mat for full projects.",
     ["Size", ["36x58", "24x36"]], ["Color", ["Green", "Gray"]]),
    ("Self-Healing Cutting Mat 6x8 inch Mini", 5.99, 8.99,
     "A mini 6x8-inch self-healing cutting mat perfect for paper piecing, small applique, and trimming embroidery designs. The compact size fits in your travel kit, and the non-slip backing keeps it steady on any surface.",
     "Mini 6x8-inch cutting mat for small craft work.",
     ["Size", ["6x8", "8x10"]], ["Color", ["Green", "Pink", "Blue"]]),
    ("Cutting Mat with Hanging Grommets 24x36 inch", 34.99, 44.99,
     "A 24x36-inch cutting mat with brass hanging grommets in each corner for easy wall storage. The self-healing surface features both grid and bias angle markings, and the medium density core provides excellent blade protection.",
     "24x36-inch cutting mat with grommets for wall storage.",
     ["Size", ["24x36", "18x24"]], ["Color", ["Green", "Blue"]]),
    ("Translucent Cutting Mat 18x24 inch Light Pad Compatible", 26.99, 34.99,
     "A translucent cutting mat designed to work with LED light pads for tracing and fussy cutting. The semi-transparent surface allows light to pass through while still providing a self-healing cutting surface with precision grid markings.",
     "Translucent cutting mat for use with light pads.",
     ["Size", ["18x24", "12x18"]], ["Color", ["Frosted", "Clear"]]),
    ("Double-Sided Cutting Mat 17x23 inch with Angles", 16.99, 22.99,
     "A double-sided 17x23-inch cutting mat with different grid patterns on each side for maximum versatility. One side features a 1-inch grid with 45-degree lines, while the other has a 1/2-inch grid with 30 and 60-degree angle markings.",
     "Double-sided 17x23-inch mat with two grid patterns.",
     ["Size", ["17x23", "11x17"]], ["Color", ["Green", "Gray"]]),
]

for i, item in enumerate(cutting_mats, 1):
    pid = f"QU-CM-{i:03d}"
    name, price, compare, desc, short, *variant_data = item
    img_seeds = [f"cutmat{i}a", f"cutmat{i}b", f"cutmat{i}c"]
    variants = []
    for v in variant_data:
        if isinstance(v, list) and len(v) == 2:
            variants.append({"name": v[0], "options": v[1]})
    tags = [TAGS_POOL[(i + 3) % 4]] if i % 3 == 0 else [TAGS_POOL[i % 4]]
    if i % 5 == 0:
        tags.append("bestseller")
    products.append(make_product(
        pid, name, name.lower().replace(" ", "-"), "quilting", "cutting-mats",
        price, compare, desc, short, f"CM-{i:03d}",
        20 + (i * 8) % 80, round(4.3 + (i % 7) * 0.1, 1), 18 + (i * 21) % 332,
        list(set(tags)), BRANDS[(i + 1) % len(BRANDS)], variants, img_seeds
    ))

# ============================================================
# 5. RULERS (quilting / rulers) — 11 products
# ============================================================
rulers = [
    ("Square Quilting Ruler 6.5 inch", 16.99, 22.99,
     "A 6.5-inch square quilting ruler with laser-accurate grid lines and 45-degree diagonal markings. The frosted non-slip backing keeps it firmly in place on fabric, and the precision corners are perfect for squaring up half-square triangles.",
     "6.5-inch square ruler with non-slip backing.",
     ["Size", ["6.5 inch", "9.5 inch", "12.5 inch"]], ["Color", ["Clear", "Tinted"]]),
    ("Triangle Quilting Ruler 60 Degree 8 inch", 18.99, 24.99,
     "A 60-degree triangle ruler for cutting equilateral triangles, diamonds, and hexagons with precision. The clear acrylic has bold markings in 1-inch increments, with patented dual-line technology for both left and right-handed cutting.",
     "60-degree triangle ruler for triangles and hexagons.",
     ["Size", ["8 inch", "10 inch", "12 inch"]], ["Color", ["Clear", "Tinted"]]),
    ("Rectangle Quilting Ruler 4.5 x 12.5 inch", 14.99, 19.99,
     "A versatile 4.5x12.5-inch rectangle ruler that's perfect for sashing, borders, and binding strips. The non-slip ring backing prevents shifting, and the patented marking system includes 1/8-inch hash marks for ultra-precise cutting.",
     "4.5x12.5-inch rectangle ruler for strips and borders.",
     ["Size", ["4.5x12.5", "6.5x12.5", "3x18"]], ["Color", ["Clear", "Glow"]]),
    ("Hexagon Quilting Ruler Set 3 Piece", 24.99, 32.99,
     "A 3-piece hexagon ruler set with 2-inch, 4-inch, and 6-inch hexagons for English paper piecing and modern quilt designs. Each ruler features precision-cut edges with 1/4-inch seam allowance guides, and the clear acrylic shows fabric clearly.",
     "3-piece hexagon ruler set with seam allowance guides.",
     ["Pieces", ["3 Piece", "5 Piece"]], ["Color", ["Clear", "Tinted"]]),
    ("Companion Angle Ruler for Half Squares", 15.99, 20.99,
     "A companion angle ruler that makes perfect half-square and quarter-square triangles without cutting individual triangles. Simply layer two fabrics, cut on the diagonal lines, and sew for perfectly aligned triangle units every time.",
     "Companion angle ruler for easy half-square triangles.",
     ["Size", ["Standard", "Large"]], ["Color", ["Clear", "Glow"]]),
    ("Fat Quarter Ruler 5.5 x 8.5 inch", 12.99, 16.99,
     "A fat quarter ruler designed specifically for cutting pieces from fat quarter fabrics with minimal waste. The 5.5x8.5-inch size cuts the most common quilt pieces, and the markings include popular block sizes from 2 to 5 inches.",
     "Fat quarter ruler for minimal-waste cutting.",
     ["Size", ["5.5x8.5", "6x10"]], ["Color", ["Clear", "Tinted"]]),
    ("Drunkard's Path Ruler Set 4 Piece", 22.99, 29.99,
     "A 4-piece Drunk's Path ruler set for creating the classic curved quilt block in four sizes from 3 to 6 inches. The thick acrylic rulers have 1/4-inch seam allowance markings and convex/concave curves for perfect piecing.",
     "4-piece Drunkard's Path ruler set for curved blocks.",
     ["Pieces", ["4 Piece", "6 Piece"]], ["Color", ["Clear"]]),
    ("Flying Geese Ruler Set 3 Size", 19.99, 26.99,
     "A flying geese ruler set that makes perfect flying geese units in three sizes without wasting fabric. The no-waste method creates four geese at once, and the rulers include 1/4-inch seam allowances and trimming lines for oversized units.",
     "3-size flying geese ruler set with no-waste method.",
     ["Sizes", ["Small Set", "Large Set"]], ["Color", ["Clear", "Tinted"]]),
    ("24 inch Cutting Ruler with Non-Slip Backing", 21.99, 28.99,
     "A 6x24-inch cutting ruler with full-length non-slip backing strips that grip fabric securely without leaving residue. The ruler features bold 1-inch grid lines, 1/8-inch hash marks, and 30/45/60-degree angle lines for versatile cutting.",
     "6x24-inch ruler with non-slip backing and angle lines.",
     ["Size", ["6x24", "8.5x24"]], ["Color", ["Clear", "Glow"]]),
    ("Log Cabin Ruler 8 inch", 16.99, 22.99,
     "A specialized 8-inch log cabin ruler with markings for all common log cabin strip widths from 1 to 2 inches. The center square guide and pre-marked cutting lines make log cabin blocks faster and more accurate than traditional methods.",
     "8-inch log cabin ruler with strip width guides.",
     ["Size", ["8 inch", "12 inch"]], ["Color", ["Clear", "Tinted"]]),
    ("Diamond Quilting Ruler 45 Degree 10 inch", 19.99, 25.99,
     "A 45-degree diamond ruler for cutting diamonds, side triangles, and setting triangles for on-point quilts. The clear acrylic has 1-inch grid lines and 1/4-inch seam allowance markings, with non-slip dots on the underside.",
     "45-degree diamond ruler for on-point quilt blocks.",
     ["Size", ["10 inch", "14 inch"]], ["Color", ["Clear", "Tinted"]]),
]

for i, item in enumerate(rulers, 1):
    pid = f"QU-RU-{i:03d}"
    name, price, compare, desc, short, *variant_data = item
    img_seeds = [f"ruler{i}a", f"ruler{i}b", f"ruler{i}c"]
    variants = []
    for v in variant_data:
        if isinstance(v, list) and len(v) == 2:
            variants.append({"name": v[0], "options": v[1]})
    tags = [TAGS_POOL[(i + 1) % 4]] if i % 4 == 0 else [TAGS_POOL[(i + 2) % 4]]
    if i % 3 == 0:
        tags.append("featured")
    products.append(make_product(
        pid, name, name.lower().replace(" ", "-"), "quilting", "rulers",
        price, compare, desc, short, f"RU-{i:03d}",
        25 + (i * 7) % 75, round(4.2 + (i % 8) * 0.1, 1), 16 + (i * 25) % 334,
        list(set(tags)), BRANDS[(i + 3) % len(BRANDS)], variants, img_seeds
    ))

# ============================================================
# 6. STORAGE (quilting / storage) — 11 products
# ============================================================
storage = [
    ("Quilt Project Storage Bin Large", 19.99, 26.99,
     "A large quilt project storage bin with clear front panel that lets you see the project inside without opening. The sturdy canvas construction with metal frame holds its shape, and the handles make it easy to carry works in progress.",
     "Large project bin with clear panel for WIP storage.",
     ["Size", ["Medium", "Large", "Extra Large"]], ["Color", ["Natural", "Gray", "Navy"]]),
    ("Fabric Storage Organizer Shelves 5 Tier", 44.99, 59.99,
     "A 5-tier fabric storage organizer with adjustable shelves that accommodate folded fabric bolts up to 8 inches wide. The powder-coated steel frame supports up to 100 pounds, and the included shelf dividers keep fabric stacks tidy.",
     "5-tier adjustable fabric storage with dividers.",
     ["Tiers", ["3 Tier", "5 Tier", "7 Tier"]], ["Color", ["White", "Black"]]),
    ("Pattern Storage Binder with Sleeves 50 Pack", 24.99, 32.99,
     "A pattern storage binder with 50 crystal-clear sleeves that protect sewing and quilting patterns from tears and spills. The 3-ring binder has divider tabs for categorizing, and the sleeves fit both standard and oversized patterns.",
     "Pattern binder with 50 clear protective sleeves.",
     ["Capacity", ["25 Sleeves", "50 Sleeves", "100 Sleeves"]], ["Color", ["Navy", "Burgundy", "Black"]]),
    ("Clear Fabric Storage Bins Set of 4", 29.99, 39.99,
     "A set of 4 clear fabric storage bins with lids that keep dust off your fabric stash while letting you see every piece. The stackable design maximizes vertical space, and the side handles make pulling bins from shelves effortless.",
     "Set of 4 clear stackable fabric storage bins.",
     ["Quantity", ["Set of 2", "Set of 4", "Set of 6"]], ["Color", ["Clear", "Tinted"]]),
    ("Rolling Craft Cart 3 Tier Drawer", 49.99, 69.99,
     "A 3-tier rolling craft cart with smooth-gliding drawers that store all your quilting supplies in one organized unit. The lockable casters keep it in place when needed, and the top surface provides extra workspace for small cutting tasks.",
     "3-tier rolling cart with lockable casters.",
     ["Tiers", ["3 Tier", "4 Tier"]], ["Color", ["White", "Turquoise", "Pink"]]),
    ("Project Tote Bag with Pockets Extra Large", 22.99, 29.99,
     "An extra-large project tote with interior and exterior pockets that organize scissors, thread, rulers, and notions alongside your project. The sturdy cotton canvas with reinforced bottom holds heavy quilts, and the magnetic closure keeps contents secure.",
     "Large project tote with multiple pockets.",
     ["Size", ["Large", "Extra Large"]], ["Color", ["Floral", "Stripe", "Solid"]]),
    ("FQ Storage Cube for Fat Quarters 40 Slot", 16.99, 22.99,
     "A fat quarter storage cube with 40 individual slots that keep folded fat quarters visible and organized by color. The rigid insert maintains shape even when partially filled, and the fabric exterior matches any sewing room decor.",
     "40-slot fat quarter storage cube with rigid insert.",
     ["Capacity", ["20 Slot", "40 Slot", "60 Slot"]], ["Color", ["Gray", "Navy", "Cream"]]),
    ("Under Bed Fabric Storage Container", 19.99, 25.99,
     "An under-bed fabric storage container with a clear zippered lid that protects fabric from dust while staying visible. The low-profile design fits under most beds, and the rigid base allows smooth sliding on carpet.",
     "Under-bed storage container with clear zippered lid.",
     ["Size", ["Standard", "Jumbo"]], ["Color", ["Gray", "Beige", "Black"]]),
    ("Thread and Bobbin Wall Organizer 60 Pocket", 27.99, 35.99,
     "A wall-mounted organizer with 60 clear pockets that store thread, bobbins, needles, and small notions where you can see them. The heavy-duty canvas backing hangs from any rod, and the clear pockets make finding supplies instant.",
     "60-pocket wall organizer for threads and notions.",
     ["Pockets", ["30 Pocket", "60 Pocket"]], ["Color", ["Natural", "Gray"]]),
    ("Quilt Block Design Board Set of 2", 17.99, 23.99,
     "A set of 2 quilt block design boards with felt surfaces that hold fabric pieces in place without pins. The lightweight foam core boards are perfect for auditioning block layouts, and they stack flat for storage between uses.",
     "Set of 2 felt design boards for block layout.",
     ["Quantity", ["Set of 2", "Set of 4"]], ["Size", ["12 inch", "16 inch"]]),
    ("Portable Scrap Fabric Organizer Sorter", 14.99, 19.99,
     "A portable scrap fabric sorter with divided sections that organize scraps by color and size. The compact carrying case with handle makes it easy to take scraps to retreats, and the clear lid lets you find the perfect scrap instantly.",
     "Portable scrap sorter with divided color sections.",
     ["Sections", ["6 Section", "10 Section"]], ["Color", ["Clear", "Rainbow"]]),
]

for i, item in enumerate(storage, 1):
    pid = f"QU-ST-{i:03d}"
    name, price, compare, desc, short, *variant_data = item
    img_seeds = [f"storage{i}a", f"storage{i}b", f"storage{i}c"]
    variants = []
    for v in variant_data:
        if isinstance(v, list) and len(v) == 2:
            variants.append({"name": v[0], "options": v[1]})
    tags = [TAGS_POOL[(i + 2) % 4]] if i % 2 == 0 else [TAGS_POOL[(i + 0) % 4]]
    if i % 5 == 0:
        tags.append("new")
    products.append(make_product(
        pid, name, name.lower().replace(" ", "-"), "quilting", "storage",
        price, compare, desc, short, f"ST-{i:03d}",
        15 + (i * 9) % 85, round(4.3 + (i % 7) * 0.1, 1), 15 + (i * 18) % 335,
        list(set(tags)), BRANDS[(i + 5) % len(BRANDS)], variants, img_seeds
    ))

# ============================================================
# 7. HOOPS (embroidery / hoops) — 11 products
# ============================================================
hoops = [
    ("Wooden Embroidery Hoop 6 inch Beech", 5.99, 8.99,
     "A classic 6-inch beech wood embroidery hoop with a smooth sanded finish that won't snag delicate fabrics. The solid brass adjustment screw provides precise tension control, and the beveled inner ring grips fabric firmly without distortion.",
     "6-inch beech wood hoop with brass tension screw.",
     ["Size", ["4 inch", "6 inch", "8 inch", "10 inch"]], ["Material", ["Beech", "Bamboo"]]),
    ("Flexi Embroidery Hoop 7 inch Plastic", 6.99, 9.99,
     "A flexible plastic embroidery hoop that snaps fabric into place without a screw, providing even tension across the entire hoop. The lightweight design is perfect for long stitching sessions, and the inner lip prevents fabric slippage.",
     "7-inch flexi plastic hoop with snap-tension design.",
     ["Size", ["5 inch", "7 inch", "9 inch"]], ["Color", ["White", "Pastel", "Clear"]]),
    ("Spring Tension Embroidery Hoop 5 inch", 7.99, 10.99,
     "A spring-tension embroidery hoop with a lever-action mechanism that applies consistent pressure without hand tightening. Perfect for stitchers with arthritis or hand pain, the smooth plastic surface won't mark even the most delicate silk.",
     "Spring-tension hoop with lever action for easy use.",
     ["Size", ["5 inch", "8 inch", "11 inch"]], ["Color", ["Blue", "Green", "Pink"]]),
    ("Round Wooden Embroidery Hoop Set 6 Piece", 19.99, 27.99,
     "A complete set of 6 wooden embroidery hoops in sizes from 4 to 12 inches, perfect for multi-project stitchers. Each hoop features a smooth finish and brass adjustment screw, and the set comes with a storage bag for organization.",
     "6-piece wooden hoop set from 4 to 12 inches.",
     ["Pieces", ["3 Piece", "6 Piece"]], ["Material", ["Beech", "Birch"]]),
    ("Oval Embroidery Hoop 9x6 inch", 9.99, 13.99,
     "An oval embroidery hoop that accommodates wider designs without fabric distortion. The 9x6-inch size is perfect for monograms and border patterns, with a wooden outer ring and sturdy screw closure that maintains consistent tension.",
     "Oval 9x6-inch hoop for wide embroidery designs.",
     ["Size", ["7x5", "9x6", "11x8"]], ["Material", ["Wood", "Plastic"]]),
    ("No-Slip Embroidery Hoop 8 inch with Lip", 11.99, 15.99,
     "A no-slip embroidery hoop with an inner lip that grips fabric tightly, preventing the slippage common with standard hoops. The smooth hardwood construction and extra-large adjustment screw make this hoop a favorite for serious embroiderers.",
     "8-inch no-slip hoop with inner lip design.",
     ["Size", ["6 inch", "8 inch", "10 inch"]], ["Material", ["Hardwood", "Plastic"]]),
    ("Machine Embroidery Hoop 5x7 inch Magnetic", 34.99, 44.99,
     "A magnetic machine embroidery hoop for compatible sewing machines that holds fabric with powerful magnets instead of tension screws. The 5x7-inch size handles most embroidery designs, and the quick-release system speeds up multi-hoop projects.",
     "5x7-inch magnetic hoop for machine embroidery.",
     ["Size", ["4x4", "5x7", "6x10"]], ["Compatibility", ["Universal", "Brother", "Janome"]]),
    ("Square Embroidery Frame 10 inch", 12.99, 16.99,
     "A square embroidery frame that provides even tension across large designs without hoop marks. The 10-inch square frame is ideal for cross-stitch and counted thread work, with scroll action that allows working on larger pieces.",
     "10-inch square scroll frame for large embroidery.",
     ["Size", ["8 inch", "10 inch", "14 inch"]], ["Material", ["Wood", "Plastic"]]),
    ("Mini Embroidery Hoop Necklace 2 inch", 8.99, 12.99,
     "A decorative 2-inch mini embroidery hoop necklace that turns your stitching into wearable art. The adjustable waxed cord lets you wear your finished mini hoop as a pendant, and the kit includes a beginner-friendly floral pattern.",
     "2-inch mini hoop necklace with wearable art kit.",
     ["Style", ["Necklace", "Ornament"]], ["Color", ["Natural", "Dark"]]),
    ("Q-Snap Frame Set 11 inch 4 Piece", 16.99, 22.99,
     "A Q-Snap frame set with four 11-inch PVC pipes that snap together to create a frame with rolling tension. The smooth rounded edges hold fabric firmly without leaving marks, making it ideal for delicate fabrics and large cross-stitch projects.",
     "11-inch Q-Snap frame with rolling tension system.",
     ["Size", ["8 inch", "11 inch", "17 inch"]], ["Color", ["White", "Clear"]]),
    ("Floor Standing Embroidery Frame 24 inch", 69.99, 89.99,
     "A floor-standing embroidery frame with an adjustable 24-inch scroll that holds large projects taut at a comfortable working height. The solid hardwood construction with adjustable angle and height makes long stitching sessions comfortable.",
     "Floor-standing 24-inch scroll frame with adjustable stand.",
     ["Size", ["18 inch", "24 inch", "31 inch"]], ["Material", ["Oak", "Cherry"]]),
]

for i, item in enumerate(hoops, 1):
    pid = f"EM-HP-{i:03d}"
    name, price, compare, desc, short, *variant_data = item
    img_seeds = [f"hoop{i}a", f"hoop{i}b", f"hoop{i}c"]
    variants = []
    for v in variant_data:
        if isinstance(v, list) and len(v) == 2:
            variants.append({"name": v[0], "options": v[1]})
    tags = [TAGS_POOL[(i + 0) % 4]] if i % 3 == 0 else [TAGS_POOL[(i + 1) % 4]]
    if i % 4 == 0:
        tags.append("bestseller")
    products.append(make_product(
        pid, name, name.lower().replace(" ", "-"), "embroidery", "hoops",
        price, compare, desc, short, f"HP-{i:03d}",
        10 + (i * 8) % 90, round(4.2 + (i % 9) * 0.1, 1), 15 + (i * 22) % 335,
        list(set(tags)), BRANDS[(i + 6) % len(BRANDS)], variants, img_seeds
    ))

# ============================================================
# 8. THREAD KITS (embroidery / thread-kits) — 11 products
# ============================================================
thread_kits = [
    ("Embroidery Floss Set 100 Colors Cotton", 19.99, 27.99,
     "A complete embroidery floss set with 100 vibrant cotton colors, each individually wrapped and labeled for easy identification. The colorfast threads are perfect for cross-stitch, friendship bracelets, and decorative embroidery on any fabric.",
     "100-color cotton embroidery floss set with labels.",
     ["Colors", ["50 Colors", "100 Colors", "200 Colors"]], ["Brand", ["CraftRight", "StitchPro"]]),
    ("DMC Color Variations Thread Set 24 Skeins", 24.99, 32.99,
     "A premium set of 24 DMC Color Variations skeins that shift between multiple shades in a single thread for beautiful gradient effects. Each skein is 8 meters of 6-strand divisible cotton that's colorfast and fade resistant.",
     "24-skein DMC Color Variations gradient thread set.",
     ["Skeins", ["12 Skeins", "24 Skeins", "48 Skeins"]], ["Type", ["Variegated", "Solid"]]),
    ("Pearl Cotton Thread Collection Size 8 12 Colors", 16.99, 22.99,
     "A pearl cotton thread collection with 12 skeins of size 8 non-divisible thread, perfect for hand embroidery, redwork, and sashiko. The lustrous finish adds dimension to your stitching, and each skein contains 80 meters of premium thread.",
     "12-color size 8 pearl cotton thread collection.",
     ["Colors", ["6 Colors", "12 Colors", "24 Colors"]], ["Size", ["Size 5", "Size 8", "Size 12"]]),
    ("Metallic Embroidery Thread Set 12 Colors", 14.99, 19.99,
     "A shimmering metallic embroidery thread set with 12 colors that add sparkle to any embroidery project. The soft metallic construction prevents kinking and breaking, and each spool contains 50 meters for extensive decorative stitching.",
     "12-color metallic embroidery thread set, 50m each.",
     ["Colors", ["6 Colors", "12 Colors"]], ["Type", ["Gold/Silver", "Rainbow"]]),
    ("Embroidery Thread Kit with Organizer Box 48 Colors", 22.99, 30.99,
     "An embroidery thread kit with 48 colors of 6-strand cotton floss plus a clear organizer box that keeps skeins separated by color family. The kit includes needles, a needle threader, and a color chart for easy project planning.",
     "48-color thread kit with organizer box and accessories.",
     ["Colors", ["24 Colors", "48 Colors", "96 Colors"]], ["Box", ["With Box", "No Box"]]),
    ("Variegated Embroidery Floss 24 Skeins", 17.99, 23.99,
     "A set of 24 variegated embroidery floss skeins with multi-tonal color transitions that create beautiful shading effects. Each skein is 8 meters of 6-strand divisible cotton that's colorfast, and the included color chart helps plan gradient projects.",
     "24-skein variegated floss with gradient effects.",
     ["Skeins", ["12 Skeins", "24 Skeins", "36 Skeins"]], ["Style", ["Pastel", "Bright"]]),
    ("Silk Embroidery Thread Set 12 Colors", 29.99, 39.99,
     "A luxurious silk embroidery thread set with 12 colors that produce a radiant sheen unmatched by cotton. Each skein contains 12 meters of premium silk thread that's strong, smooth, and perfect for fine needlework and silk ribbon embroidery.",
     "12-color premium silk embroidery thread set.",
     ["Colors", ["6 Colors", "12 Colors", "24 Colors"]], ["Weight", ["Fine", "Medium"]]),
    ("Cross Stitch Thread Starter Kit 36 Colors", 14.99, 20.99,
     "A cross-stitch thread starter kit with 36 essential colors, perfect for beginners building their first thread collection. The kit includes a reusable storage bag, needle set, and a beginner cross-stitch pattern to get started immediately.",
     "36-color beginner cross-stitch thread kit with pattern.",
     ["Colors", ["18 Colors", "36 Colors", "72 Colors"]], ["Level", ["Beginner", "Intermediate"]]),
    ("Sashiko Thread Set 5 Colors 20 Skeins", 18.99, 24.99,
     "A sashiko thread set with 20 skeins across 5 traditional Japanese colors, designed specifically for sashiko and visible mending. The thick cotton thread has a soft matte finish and each skein contains 20 meters of non-divisible thread.",
     "20-skein sashiko thread set in 5 traditional colors.",
     ["Skeins", ["10 Skeins", "20 Skeins"]], ["Colors", ["Traditional", "Modern"]]),
    ("Embroidery Thread Rainbow Pack 100 Skeins", 16.99, 21.99,
     "A rainbow embroidery thread pack with 100 skeins covering every color in the spectrum, from soft pastels to rich jewel tones. Each skein is 8 meters of 6-strand divisible cotton with a smooth finish that's easy to separate and stitch.",
     "100-skein rainbow embroidery thread pack.",
     ["Colors", ["50 Colors", "100 Colors"]], ["Sort", ["Rainbow", "Color Family"]]),
    ("Wool Embroidery Thread Set 24 Colors", 22.99, 29.99,
     "A wool embroidery thread set with 24 colors of fine crewel wool, perfect for traditional crewelwork and decorative needlepoint. Each skein contains 25 meters of 2-ply wool that's soft to work with and produces beautiful matte texture.",
     "24-color wool crewel embroidery thread set.",
     ["Colors", ["12 Colors", "24 Colors", "48 Colors"]], ["Weight", ["Light", "Medium"]]),
]

for i, item in enumerate(thread_kits, 1):
    pid = f"EM-TK-{i:03d}"
    name, price, compare, desc, short, *variant_data = item
    img_seeds = [f"threadkit{i}a", f"threadkit{i}b", f"threadkit{i}c"]
    variants = []
    for v in variant_data:
        if isinstance(v, list) and len(v) == 2:
            variants.append({"name": v[0], "options": v[1]})
    tags = [TAGS_POOL[(i + 3) % 4]] if i % 4 == 0 else [TAGS_POOL[(i + 2) % 4]]
    if i % 3 == 0:
        tags.append("sale")
    products.append(make_product(
        pid, name, name.lower().replace(" ", "-"), "embroidery", "thread-kits",
        price, compare, desc, short, f"TK-{i:03d}",
        20 + (i * 7) % 80, round(4.3 + (i % 7) * 0.1, 1), 20 + (i * 19) % 330,
        list(set(tags)), BRANDS[(i + 7) % len(BRANDS)], variants, img_seeds
    ))

# ============================================================
# 9. ACCESSORIES (embroidery / accessories) — 11 products
# ============================================================
accessories = [
    ("Magnetic Needle Minder Enamel Floral", 8.99, 12.99,
     "A beautiful enamel floral needle minder with two strong magnets that hold your needles securely while you change thread colors. The decorative top stays on the front of your fabric while the magnetic back attaches underneath, keeping needles close at hand.",
     "Enamel floral magnetic needle minder with dual magnets.",
     ["Design", ["Floral", "Bee", "Bird", "Cat"]], ["Size", ["1 inch", "1.5 inch"]]),
    ("Water Soluble Transfer Pen Fine Tip", 6.99, 9.99,
     "A water-soluble transfer pen with a fine 0.5mm tip that creates precise, easily-removable marking lines on fabric. Simply draw your design on fabric, embroider over it, then rinse with cold water to completely remove all marks.",
     "Fine-tip water-soluble pen for transfer designs.",
     ["Tip", ["Fine", "Medium"]], ["Color", ["Blue", "Pink"]]),
    ("Stitch Marker Clip Set 50 Piece", 7.99, 10.99,
     "A set of 50 colorful stitch marker clips that snap onto fabric to mark pattern repeats, starting points, and design centers. The small clips won't damage fabric, and the bright colors make them easy to spot and remove after stitching.",
     "50-piece colorful stitch marker clip set.",
     ["Quantity", ["25 Piece", "50 Piece", "100 Piece"]], ["Color", ["Multi", "Pastel"]]),
    ("Carbon Transfer Paper for Fabric 10 Sheets", 9.99, 13.99,
     "A pack of 10 fabric carbon transfer sheets that transfer embroidery designs onto any fabric with a simple tracing. The wax-free formula won't bleed through or stain fabric, and marks wash away with water or rub off after stitching.",
     "10-sheet fabric carbon transfer paper, wax-free.",
     ["Sheets", ["5 Sheets", "10 Sheets", "20 Sheets"]], ["Color", ["White", "Blue", "Red"]]),
    ("Needle Threader Tool Set 6 Piece", 5.99, 8.99,
     "A set of 6 needle threader tools in various sizes for threading everything from fine silk needles to chunky tapestry needles. The aluminum construction is lightweight but durable, and the wire loops are replaceable for long-term use.",
     "6-piece needle threader set in multiple sizes.",
     ["Quantity", ["3 Piece", "6 Piece", "12 Piece"]], ["Style", ["Standard", "Ergonomic"]]),
    ("Embroidery Starter Tool Kit 15 Piece", 24.99, 33.99,
     "A complete 15-piece embroidery starter kit with hoops, needles, threader, scissors, transfer pen, and storage pouch. Everything a beginner needs to start embroidering, with a detailed instruction booklet covering 5 basic stitches.",
     "15-piece embroidery starter kit with instructions.",
     ["Pieces", ["10 Piece", "15 Piece", "25 Piece"]], ["Level", ["Beginner", "All Level"]]),
    ("LED Embroidery Light Box A4 Size", 34.99, 46.99,
     "An A4-size LED light box with adjustable brightness for tracing embroidery designs onto fabric. The ultra-thin design and even LED illumination make tracing easy, and the USB power means you can use it anywhere with a power bank.",
     "A4 LED light box with adjustable brightness for tracing.",
     ["Size", ["A5", "A4", "A3"]], ["Feature", ["USB Powered", "Battery"]]),
    ("Embroidery Needle Set 50 Assorted", 8.99, 12.99,
     "A set of 50 assorted embroidery needles in sizes 3 through 10, covering every fabric weight and thread type. The nickel-plated steel needles have smooth eyes for easy threading and sharp points that pierce fabric cleanly.",
     "50-piece assorted embroidery needle set, sizes 3-10.",
     ["Quantity", ["25 Piece", "50 Piece", "100 Piece"]], ["Type", ["Crewel", "Mixed"]]),
    ("Iron-On Transfer Pattern Set 20 Designs", 11.99, 15.99,
     "A set of 20 iron-on embroidery transfer patterns featuring floral, botanical, and geometric designs. Each pattern transfers cleanly with a household iron and can be used 2-3 times, perfect for embellishing clothing and home decor.",
     "20-design iron-on transfer pattern set for embroidery.",
     ["Quantity", ["10 Designs", "20 Designs", "40 Designs"]], ["Style", ["Floral", "Geometric", "Mixed"]]),
    ("Stitching Stand Clamp-on Tabletop", 27.99, 36.99,
     "A clamp-on tabletop stitching stand that holds your embroidery hoop or frame at the perfect angle for hands-free stitching. The adjustable arm rotates 360 degrees and the sturdy clamp fits tables up to 2.5 inches thick.",
     "Clamp-on stitching stand with 360-degree adjustable arm.",
     ["Type", ["Hoop Stand", "Frame Stand"]], ["Color", ["Wood", "Black"]]),
    ("Embroidery Scissor Fob Tassel Set 6", 9.99, 13.99,
     "A set of 6 decorative scissor fobs with silk tassels that make your embroidery scissors easy to find and beautiful to display. Each fob attaches with a lobster clasp, and the rich colors coordinate with popular thread collections.",
     "6-piece silk tassel scissor fob set with clasps.",
     ["Quantity", ["3 Piece", "6 Piece"]], ["Color", ["Jewel Tones", "Pastels"]]),
]

for i, item in enumerate(accessories, 1):
    pid = f"EM-AC-{i:03d}"
    name, price, compare, desc, short, *variant_data = item
    img_seeds = [f"accessory{i}a", f"accessory{i}b", f"accessory{i}c"]
    variants = []
    for v in variant_data:
        if isinstance(v, list) and len(v) == 2:
            variants.append({"name": v[0], "options": v[1]})
    tags = [TAGS_POOL[(i + 1) % 4]] if i % 2 == 0 else [TAGS_POOL[(i + 3) % 4]]
    if i % 5 == 0:
        tags.append("featured")
    products.append(make_product(
        pid, name, name.lower().replace(" ", "-"), "embroidery", "accessories",
        price, compare, desc, short, f"AC-{i:03d}",
        15 + (i * 8) % 85, round(4.2 + (i % 8) * 0.1, 1), 18 + (i * 20) % 332,
        list(set(tags)), BRANDS[(i + 8) % len(BRANDS)], variants, img_seeds
    ))

# ============================================================
# Write output
# ============================================================
output_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "data", "products.json")
with open(output_path, "w", encoding="utf-8") as f:
    json.dump(products, f, indent=2, ensure_ascii=False)

print(f"Generated {len(products)} products")
print(f"Written to: {output_path}")

# Verify counts per subcategory
from collections import Counter
counts = Counter((p["category"], p["subcategory"]) for p in products)
for (cat, sub), count in sorted(counts.items()):
    print(f"  {cat}/{sub}: {count}")

# Verify unique IDs
ids = [p["id"] for p in products]
assert len(ids) == len(set(ids)), "Duplicate IDs found!"
print(f"All {len(ids)} IDs are unique.")
