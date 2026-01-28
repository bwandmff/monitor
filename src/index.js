const express = require('express');
const Crawler = require('./crawler');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(express.json());
app.use(express.static('public'));

// 创建爬虫实例
const crawler = new Crawler({ delay: 500 });

/**
 * 首页
 */
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="zh-CN">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Sniper - 网页爬虫系统</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          min-height: 100vh;
          color: #fff;
          padding: 40px 20px;
        }
        .container { max-width: 800px; margin: 0 auto; }
        h1 { 
          font-size: 3rem; 
          margin-bottom: 10px;
          background: linear-gradient(90deg, #00d4ff, #7c3aed);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .subtitle { color: #888; margin-bottom: 40px; }
        .card {
          background: rgba(255,255,255,0.05);
          border-radius: 16px;
          padding: 30px;
          margin-bottom: 20px;
          border: 1px solid rgba(255,255,255,0.1);
        }
        label { display: block; margin-bottom: 8px; color: #aaa; }
        input, textarea {
          width: 100%;
          padding: 12px 16px;
          border: 1px solid rgba(255,255,255,0.2);
          border-radius: 8px;
          background: rgba(0,0,0,0.3);
          color: #fff;
          font-size: 16px;
          margin-bottom: 20px;
        }
        input:focus, textarea:focus { 
          outline: none; 
          border-color: #00d4ff; 
        }
        button {
          background: linear-gradient(90deg, #00d4ff, #7c3aed);
          color: #fff;
          border: none;
          padding: 14px 32px;
          border-radius: 8px;
          font-size: 16px;
          cursor: pointer;
          transition: transform 0.2s;
        }
        button:hover { transform: scale(1.02); }
        button:disabled { opacity: 0.5; cursor: not-allowed; }
        #result {
          background: rgba(0,0,0,0.3);
          border-radius: 8px;
          padding: 20px;
          margin-top: 20px;
          white-space: pre-wrap;
          font-family: monospace;
          max-height: 400px;
          overflow-y: auto;
          display: none;
        }
        .api-list { color: #888; font-size: 14px; }
        .api-list code { 
          background: rgba(0,212,255,0.2); 
          padding: 2px 6px; 
          border-radius: 4px;
          color: #00d4ff;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🎯 Sniper</h1>
        <p class="subtitle">简单高效的网页爬虫系统</p>
        
        <div class="card">
          <label for="url">目标网址</label>
          <input type="url" id="url" placeholder="https://example.com" />
          
          <label for="selector">CSS选择器 (可选)</label>
          <input type="text" id="selector" placeholder="例如: h1, .title, #content" />
          
          <button onclick="crawl()">🚀 开始抓取</button>
          
          <div id="result"></div>
        </div>
        
        <div class="card">
          <h3 style="margin-bottom: 15px;">📡 API 接口</h3>
          <div class="api-list">
            <p>• <code>GET /api/crawl?url=URL</code> - 抓取单个页面</p>
            <p>• <code>POST /api/crawl</code> - 批量抓取 (body: { urls: [...] })</p>
            <p>• <code>GET /api/links?url=URL</code> - 提取页面链接</p>
          </div>
        </div>
      </div>
      
      <script>
        async function crawl() {
          const url = document.getElementById('url').value;
          const selector = document.getElementById('selector').value;
          const resultDiv = document.getElementById('result');
          
          if (!url) {
            alert('请输入网址');
            return;
          }
          
          resultDiv.style.display = 'block';
          resultDiv.textContent = '正在抓取...';
          
          try {
            const apiUrl = '/api/crawl?url=' + encodeURIComponent(url) + 
              (selector ? '&selector=' + encodeURIComponent(selector) : '');
            const response = await fetch(apiUrl);
            const data = await response.json();
            resultDiv.textContent = JSON.stringify(data, null, 2);
          } catch (error) {
            resultDiv.textContent = '错误: ' + error.message;
          }
        }
      </script>
    </body>
    </html>
  `);
});

/**
 * API: 抓取单个页面
 * GET /api/crawl?url=xxx&selector=xxx
 */
app.get('/api/crawl', async (req, res) => {
  const { url, selector } = req.query;

  if (!url) {
    return res.status(400).json({ error: '缺少 url 参数' });
  }

  try {
    const page = await crawler.fetch(url);
    
    if (!page.success) {
      return res.status(500).json({ error: page.error });
    }

    let result = { url, title: '' };

    if (selector) {
      // 使用自定义选择器
      const data = crawler.parse(page.html, { content: selector });
      result.content = data.content;
    }

    // 提取标题
    const titleData = crawler.parse(page.html, { title: 'title' });
    result.title = titleData.title;

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * API: 批量抓取
 * POST /api/crawl
 * Body: { urls: [...], selectors: {...} }
 */
app.post('/api/crawl', async (req, res) => {
  const { urls, selectors = {} } = req.body;

  if (!urls || !Array.isArray(urls) || urls.length === 0) {
    return res.status(400).json({ error: '缺少 urls 数组' });
  }

  if (urls.length > 10) {
    return res.status(400).json({ error: '单次最多抓取10个URL' });
  }

  try {
    const results = await crawler.crawlMultiple(urls, selectors);
    res.json({ count: results.length, results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * API: 提取链接
 * GET /api/links?url=xxx
 */
app.get('/api/links', async (req, res) => {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ error: '缺少 url 参数' });
  }

  try {
    const page = await crawler.fetch(url);
    
    if (!page.success) {
      return res.status(500).json({ error: page.error });
    }

    const links = crawler.extractLinks(page.html, url);
    res.json({ url, count: links.length, links });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`
  🎯 Sniper 爬虫系统已启动
  
  本地访问: http://localhost:${PORT}
  
  API 接口:
  - GET  /api/crawl?url=URL     抓取页面
  - POST /api/crawl             批量抓取
  - GET  /api/links?url=URL     提取链接
  `);
});
