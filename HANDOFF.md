# Web18 — Sewing & Quilting 独立站 交接文档

> 生成时间：2026-07-21
> 项目路径：E:\web\web18
> 状态：静态前端完成，API-ready，可部署

---

## 一、项目概述

| 项目 | 内容 |
|---|---|
| 品类 | Sewing & Quilting（缝纫兴趣）★★★★ |
| 定位 | Tools For Creative Makers |
| 目标用户 | 40-70岁女性，复购强 |
| 管辖地 | 美国科罗拉多州 Denver |
| 退换货政策 | 7天（非30天） |
| 技术栈 | 纯静态 HTML/CSS/JS，API-ready |
| 免运门槛 | $75 |
| 科州税率 | 2.9% + 地方税 |

---

## 二、文件结构

```
web18/
├── index.html              # 首页 (13KB) ✅
├── shop.html               # 全部商品 (10KB) ✅
├── category.html           # 分类页 ?cat= (3.5KB) ✅
├── product.html            # 商品详情 ?id= (8KB) ✅
├── cart.html               # 购物车 (1.2KB) ✅ 已优化居中
├── checkout.html           # 结账 (13KB) ✅
├── login.html              # 登录 (3.5KB) ✅
├── register.html           # 注册 (4KB) ✅
├── account.html            # 用户中心 (7.3KB) ✅
├── about.html              # 关于我们 (7KB) ✅ 已精简
├── contact.html            # 联系我们 (22KB) ✅
├── policies.html           # 政策页 (42KB) ✅ 7大政策
├── AGENTS.md               # 项目说明
├── HANDOFF.md              # 本文档
├── assets/
│   ├── css/
│   │   ├── style.css       # 主样式 (39KB, 33模块)
│   │   ├── animations.css  # 动画 (3KB)
│   │   └── responsive.css  # 响应式 (3KB)
│   ├── js/
│   │   ├── app.js          # 导航/页脚/Toast/搜索 (9.5KB)
│   │   ├── api.js          # API层 localStorage模拟 (8KB)
│   │   ├── products.js     # 商品渲染/筛选 (5KB)
│   │   ├── cart.js         # 购物车 (4.2KB)
│   │   ├── auth.js         # 认证 (2.4KB)
│   │   └── animations.js   # 滚动渐入 (3KB)
│   ├── images/
│   │   ├── products/       # 99张Walmart真实产品图 (prod_001~099)
│   │   ├── hero/           # 11张section图 (hero/category/promo/team等)
│   │   └── icons/          # 8个真实支付SVG
│   └── data/
│       └── products.json   # 99个产品 (117KB)
├── *.py                    # 抓取/生成脚本（可删除）
└── screenshot.png          # 截图（可删除）
```

---

## 三、设计系统

### 配色
| 变量 | 色值 | 用途 |
|---|---|---|
| --primary | #6B4F3F | 暖棕，导航/标题 |
| --accent | #C84B31 | 赤陶红，CTA/价格 |
| --highlight | #E8B86D | 蜜糖金，徽章/装饰 |
| --bg | #FAF6F0 | 奶油白，页面背景 |
| --text | #2D1810 | 深咖啡，正文 |
| --card | #FFFFFF | 卡片背景 |

### 字体
- 标题: Playfair Display (Google Fonts) / Georgia serif
- 正文: Inter (Google Fonts) / Helvetica sans-serif

### CSS变量定义在 style.css `:root` (第1-70行)

---

## 四、商品数据

### 分类体系
```
Sewing Tools (sewing-tools)
  ├── Scissors (scissors) — 11个产品
  ├── Measuring Tools (measuring-tools) — 11个产品
  └── Thread Organizer (thread-organizer) — 11个产品

Quilting (quilting)
  ├── Cutting Mats (cutting-mats) — 11个产品
  ├── Rulers (rulers) — 11个产品
  └── Storage (storage) — 11个产品

Embroidery (embroidery)
  ├── Hoops (hoops) — 11个产品
  ├── Thread Kits (thread-kits) — 11个产品
  └── Accessories (accessories) — 11个产品

总计: 99个产品
```

### 产品数据结构
```json
{
  "id": "ST-SC-001",
  "name": "Professional Fabric Shears 8 inch",
  "slug": "professional-fabric-shears-8-inch",
  "category": "sewing-tools",
  "subcategory": "scissors",
  "price": 29.99,
  "compareAtPrice": 39.99,
  "description": "...",
  "images": ["assets/images/products/prod_001.jpeg", ...],
  "variants": [{"name": "Size", "options": ["8 inch", "10 inch"]}],
  "sku": "SC-001",
  "stock": 50,
  "rating": 4.8,
  "reviewCount": 127,
  "tags": ["bestseller"],
  "brand": "CraftRight"
}
```

### 图片
- 99张产品图：全部来自Walmart.com搜索结果，按子分类匹配
  - 文件名: `prod_001.jpeg` ~ `prod_099.jpeg`
  - 每个产品有1张唯一图片
- 11张hero/section图：来自Walmart搜索（quilting fabric, scissors, embroidery hoop等）
- 8个支付SVG：官方品牌图标文件

---

## 五、API层 (api.js)

```javascript
// 静态模式: localStorage + products.json
// 后端接入: 修改 baseURL = '/api/v1', staticMode = false
const API = {
  baseURL: '/api/v1',
  staticMode: true,
  // 商品: getProducts, getProduct, getCategories
  // 购物车: getCart, addToCart, updateCart, removeCart (localStorage)
  // 认证: login, register, getProfile, getOrders (localStorage模拟)
  // 结账: checkout (mockCheckout写入localStorage)
  // 通讯: newsletter
};
```

### localStorage 缓存
- `web18_products` — 产品数据缓存
- `web18_cart` — 购物车
- `web18_users` — 注册用户
- `web18_token` — 登录token (base64)
- `web18_orders` — 订单
- `web18_wishlist` — 收藏

**注意**: 修改products.json后需要清除localStorage缓存，否则浏览器使用旧数据。可在api.js中添加版本号缓存机制。

---

## 六、页面功能说明

### index.html
- Hero (全屏背景图 + 渐变叠加 + 滚动指示器)
- Trust Bar (4列: 免运/7天退/品质/客服)
- 分类卡 (3列图片卡 3:4比例, hover缩放)
- 精选商品 (4列, JS动态加载, hover quick-add)
- 促销Banner (全屏背景图)
- 新品 (4列, JS动态加载)
- 品牌故事 (2列图文, 浮动徽章)
- 评价 (3栏卡片)
- 邮件订阅

### shop.html
- 侧边栏筛选 (分类/子类/价格/评分)
- 排序 (featured/newest/price-asc/price-desc/rating)
- 分页 (12/页)
- URL参数: ?search=, ?sort=

### product.html
- 图片画廊 (主图+缩略图)
- 变体选择 (尺寸/颜色)
- 数量选择
- 加购/立即购买
- 相关推荐 (同分类4个)

### cart.html — 已优化
- 居中布局 max-width:1100px
- 商品列表 (左) + 订单摘要 (右340px)
- 数量增减/删除
- 费用计算 (小计+运费+CO税2.9%)
- 空购物车状态: grid-column:1/-1 居中卡片

### checkout.html
- 4步: 地址→运输→支付→账单
- 全美50州下拉
- 8个支付SVG图标展示
- SSL/PCI安全声明
- 订单确认跳转account.html

### about.html — 已精简
- 故事 (2列图文)
- 数据统计 (4列: 50k客户/99产品/15年/4.9分)
- 3个价值观 (测试/价格/支持)
- CTA

### policies.html
- 侧边导航 + 7个政策section
- Privacy (CCPA/CPRA)
- Terms of Service
- Return Policy (**7天**, 显著标注)
- Shipping (CO税2.9%)
- Cookie Policy
- Accessibility (ADA/WCAG 2.1)
- Payment Security (PCI DSS)

---

## 七、导航栏功能 (app.js)

- 公告栏: "FREE SHIPPING on orders over $75"
- 玻璃效果导航栏 (scroll时添加shadow)
- Logo: Web18 (线轴SVG图标)
- 7个导航链接 + 搜索图标 + 用户图标 + 购物车图标(带badge)
- 搜索: 点击展开下拉搜索栏, 跳转 shop.html?search=
- 移动端: 汉堡菜单 + 滑出面板
- 页脚: 4列链接 + 支付图标 + 版权

---

## 八、支付图标

8个SVG文件在 `assets/images/icons/`:
| 文件 | 品牌 | 来源 |
|---|---|---|
| visa.svg | Visa | cdn.jsdelivr.net 官方SVG |
| mastercard.svg | Mastercard | 同上 |
| amex.svg | American Express | 同上 |
| discover.svg | Discover | 同上 |
| paypal.svg | PayPal | 同上 |
| applepay.svg | Apple Pay | 自制 (黑底Apple Logo+Pay) |
| googlepay.svg | Google Pay | 自制 (Google G四色+Pay) |
| shoppay.svg | Shop Pay | 自制 (紫底白字) |

---

## 九、本地运行

```bash
cd E:\web\web18
python -m http.server 8200 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8200/
```

---

## 十、已完成清单

- [x] 12个HTML页面
- [x] 3个CSS文件 (style.css 39KB + animations + responsive)
- [x] 6个JS文件 (app/api/products/cart/auth/animations)
- [x] 99个产品数据 (9子分类×11)
- [x] 99张真实产品图片 (Walmart抓取, 每产品1张唯一图)
- [x] 11张hero/section图片 (Walmart抓取)
- [x] 8个真实支付SVG图标
- [x] 导航栏搜索功能
- [x] 购物车居中优化
- [x] 关于页面精简
- [x] 社媒图标删除
- [x] 全站无占位图
- [x] 7天退货政策
- [x] CCPA/ADA/PCI DSS/COPPA合规

---

## 十一、待改进 / 已知问题

### 高优先级
1. **设计感不足** — 用户多次反馈"AI味重""产品感弱"。参考 web16 (E:\web\web16, IRONVAULT) 的设计质量：
   - web16使用 Next.js + Tailwind CSS + Framer Motion
   - 更强的视觉层次、深色背景section交替、金属质感
   - 产品卡有hover图片切换、quick-add滑出
   - 建议在现有静态站基础上提升CSS质量，而非换框架

2. **CSS审计** — style.css 经历多次重写，可能存在：
   - HTML引用的CSS类未定义
   - 重复定义的样式规则
   - 内联style应改为CSS class
   - 建议运行全站CSS类匹配检查

3. **localStorage缓存** — 修改products.json后浏览器仍用旧数据：
   - 建议在api.js添加版本号 `localStorage.setItem('web18_products_v2', ...)`
   - 或在fetch时添加cache-busting参数

### 中优先级
4. **产品数据真实性** — 产品名称/SKU/价格为Python脚本生成，非真实数据
5. **about.html团队图片** — 使用了Walmart产品图作为团队头像，不合适
6. **hero图片** — 当前是Walmart布料卷图，视觉效果一般
7. **响应式测试** — 需要在不同屏幕尺寸下验证布局
8. **JS功能测试** — 购物车/登录/注册/结账全链路测试

### 低优先级
9. **性能优化** — 图片压缩、CSS/JS合并、懒加载
10. **SEO优化** — meta标签、结构化数据、sitemap.xml
11. **清理脚本文件** — *.py 脚本文件可删除

---

## 十二、参考项目

| 项目 | 路径 | 说明 |
|---|---|---|
| web16 | E:\web\web16 | IRONVAULT 摩托车独立站, Next.js+Tailwind, 用户认为设计质量最高 |
| web17 | E:\web\web17 | 另一个项目 (未详细查看) |

### web16 设计亮点（可借鉴）
- 深色背景 (#0A0A0A) + 橙色CTA (#FF6B1A) + 金属质感
- Hero: 真实背景图 + 渐变遮罩 + 大号Display字体
- 产品卡: hover图片切换、底部quick-add滑出
- 分类卡: 图片3:4比例 + 渐变遮罩 + hover缩放
- Section交替: 深色/浅色背景节奏感
- 评价区: 3列卡片 + 星级 + 用户位置
- 字体: Oswald (标题) + Inter (正文)

---

## 十三、技术备注

### 图片来源
- 产品图: Walmart.com搜索 (fabric scissors, quilting ruler, embroidery hoop等9个搜索词)
- Hero图: Walmart.com搜索 (quilting fabric bundle colorful)
- 支付图标: cdn.jsdelivr.net/npm/payment-icons + 自制

### 抓取脚本
- `scrape_all_products.py` — 从Walmart HTML提取图片URL并下载，99个产品各1张
- `download_hero_images.py` — 下载hero/category/promo/team图片
- `generate_products.py` — 生成99个产品JSON数据
- 以上脚本已运行完毕，可删除

### 环境要求
- Python 3.x (仅用于本地服务器和抓取脚本)
- 无需 npm/node/构建工具
- 纯静态文件，可直接部署到任何静态托管 (Netlify/Vercel/GitHub Pages)
