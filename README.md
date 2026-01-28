# Sniper 🎯

一个简单高效的网页爬虫系统，基于 Node.js 开发。

## ✨ 功能特点

- 🌐 单页面抓取和批量抓取
- 🔗 自动提取页面链接
- 🎨 可视化 Web 界面
- 📡 RESTful API 接口
- ⏱️ 可配置请求延迟
- 🛡️ 自定义 User-Agent

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 启动服务

```bash
npm start
```

然后访问 http://localhost:3000

### 开发模式

```bash
npm run dev
```

## 📡 API 接口

### 抓取单个页面

```bash
GET /api/crawl?url=https://example.com&selector=h1
```

**参数：**
- `url` (必填) - 目标网址
- `selector` (可选) - CSS选择器

**响应：**
```json
{
  "url": "https://example.com",
  "title": "Example Domain",
  "content": "Example Domain"
}
```

### 批量抓取

```bash
POST /api/crawl
Content-Type: application/json

{
  "urls": [
    "https://example.com",
    "https://example.org"
  ],
  "selectors": {
    "title": "h1",
    "description": "meta[name='description']"
  }
}
```

**响应：**
```json
{
  "count": 2,
  "results": [
    { "url": "...", "title": "..." },
    { "url": "...", "title": "..." }
  ]
}
```

### 提取页面链接

```bash
GET /api/links?url=https://example.com
```

**响应：**
```json
{
  "url": "https://example.com",
  "count": 15,
  "links": ["https://...", "https://..."]
}
```

## 📁 项目结构

```
sniper/
├── src/
│   ├── index.js      # 主入口 (Express服务器)
│   └── crawler.js    # 爬虫核心类
├── package.json
├── .gitignore
└── README.md
```

## 🔧 配置选项

在代码中可以配置爬虫参数：

```javascript
const crawler = new Crawler({
  delay: 1000,        // 请求间隔 (ms)
  headers: {          // 自定义请求头
    'User-Agent': 'Custom UA'
  }
});
```

## ⚠️ 注意事项

1. 请遵守目标网站的 robots.txt 规则
2. 合理设置请求间隔，避免对目标服务器造成压力
3. 仅用于合法用途

## 📄 License

MIT License
