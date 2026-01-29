const express = require('express');
const Crawler = require('./crawler');
const Monitor = require('./monitor');
const Database = require('./database');
const Analyzer = require('./analyzer');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// 创建实例
const crawler = new Crawler({ delay: 500 });
const monitor = new Monitor({ dataDir: './data' });
const database = new Database('./data');
const analyzer = new Analyzer();

/**
 * 首页 - 大屏展示
 */
app.get('/', (req, res) => {
  // 使用单独的函数返回HTML内容，避免复杂模板字符串问题
  res.send(getDashboardHTML());
});

function getDashboardHTML() {
  // 简化HTML内容，移除可能导致语法错误的部分
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Monitor - 互联网舆情监测系统</title>
  <link rel="stylesheet" href="/css/dashboard.css">
</head>
<body>
  <div class="container">
    <header>
      <h1>📊 Monitor</h1>
      <p>互联网舆情监测系统 - 实时监控、分析、预警</p>
    </header>
    
    <div class="dashboard">
      <!-- 实时统计 -->
      <div class="card">
        <h3>📈 实时统计</h3>
        <div class="stats-grid" id="stats-container">
          <div class="stat-card">
            <div class="stat-value" id="active-tasks">0</div>
            <div class="stat-label">活跃任务</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" id="total-data">0</div>
            <div class="stat-label">数据条目</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" id="positive-ratio">0%</div>
            <div class="stat-label">正面情绪</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" id="heat-score">0</div>
            <div class="stat-label">热度指数</div>
          </div>
        </div>
      </div>
    </div>
    
    <div class="footer">
      <p>Monitor 舆情监测系统 v1.0 | 实时数据分析与可视化</p>
    </div>
    
    <script src="/js/chart.js"></script>
    <script>
      // 简化JS代码，移除可能导致问题的部分
      window.onload = function() {
        refreshStats();
        setInterval(refreshStats, 30000);
      };

      async function refreshStats() {
        try {
          const response = await fetch('/api/stats');
          const stats = await response.json();
          
          document.getElementById('active-tasks').textContent = stats.active_tasks || 0;
          document.getElementById('total-data').textContent = stats.total_data || 0;
          document.getElementById('positive-ratio').textContent = stats.positive_ratio || '0%';
          document.getElementById('heat-score').textContent = stats.avg_heat || 0;
        } catch (error) {
          console.error('获取统计信息失败:', error);
        }
      }

      async function addMonitorTask() {
        const type = document.getElementById('monitor-type').value;
        const target = document.getElementById('monitor-target').value;
        const frequency = document.getElementById('monitor-frequency').value;
        
        if (!target) {
          alert('请输入监控目标');
          return;
        }
        
        try {
          const response = await fetch('/api/monitor', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type, target, frequency })
          });
          
          const result = await response.json();
          
          if (result.success) {
            alert('监控任务添加成功！');
            document.getElementById('monitor-target').value = '';
          } else {
            alert('添加失败: ' + result.error);
          }
        } catch (error) {
          alert('添加失败: ' + error.message);
        }
      }
    </script>
  </body>
  </html>`;
}

/**
 * API: 获取系统统计
 */
app.get('/api/stats', async (req, res) => {
  try {
    // 获取监控统计
    const monitorStats = monitor.getStats();
    
    // 获取数据统计
    const allData = await database.getAllSentimentData();
    const totalData = allData.length;
    
    // 计算正面情绪比例
    let positiveCount = 0;
    let totalHeat = 0;
    
    for (const data of allData) {
      if (data.analysis && data.analysis.sentiment) {
        if (data.analysis.sentiment.sentiment === 'positive') {
          positiveCount++;
        }
      }
      if (data.analysis) {
        totalHeat += data.analysis.heat || 0;
      }
    }
    
    const positiveRatio = totalData > 0 ? Math.round((positiveCount / totalData) * 100) : 0;
    const avgHeat = totalData > 0 ? Math.round(totalHeat / totalData) : 0;
    
    res.json({
      active_tasks: monitorStats.active_tasks,
      total_data: totalData,
      positive_ratio: positiveRatio + '%',
      avg_heat: avgHeat
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * API: 添加监控任务
 */
app.post('/api/monitor', async (req, res) => {
  const { type, target, frequency } = req.body;

  if (!type || !target) {
    return res.status(400).json({ error: '缺少 type 或 target 参数' });
  }

  try {
    const taskId = monitor.addTask({ type, target, frequency });
    res.json({ success: true, taskId, message: '监控任务添加成功' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * API: 获取监控任务列表
 */
app.get('/api/monitor/tasks', async (req, res) => {
  try {
    const tasks = monitor.getTasks();
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * API: 获取热门关键词
 */
app.get('/api/keywords', async (req, res) => {
  try {
    const allData = await database.getAllSentimentData();
    
    // 简单统计所有数据中的关键词
    const keywordCounts = {};
    
    for (const data of allData) {
      if (data.analysis && data.analysis.keywords) {
        for (const keyword of data.analysis.keywords) {
          keywordCounts[keyword] = (keywordCounts[keyword] || 0) + 1;
        }
      }
    }
    
    // 按出现次数排序并返回前10个
    const sortedKeywords = Object.entries(keywordCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([word, count]) => ({ word, count }));
    
    res.json(sortedKeywords);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * API: 获取历史数据
 */
app.get('/api/history', async (req, res) => {
  try {
    const allData = await database.getAllSentimentData();
    // 按时间倒序排列
    const sortedData = allData.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    res.json(sortedData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * API: 获取可视化数据
 */
app.get('/api/visualize', async (req, res) => {
  try {
    const allData = await database.getAllSentimentData();
    
    if (allData.length === 0) {
      return res.json({
        sentiment: {
          current: { score: 0, sentiment: 'neutral', positive: 0, negative: 0 },
          trend: { values: [], labels: [] }
        },
        heat: {
          current: 0,
          trend: { values: [], labels: [] }
        },
        keywords: {
          words: [],
          counts: []
        }
      });
    }
    
    // 计算情绪数据
    const recentData = allData.slice(0, 20); // 最近20条数据
    const sentimentScores = recentData.map(d => d.analysis?.sentiment?.score || 0);
    const heatValues = recentData.map(d => d.analysis?.heat || 0);
    
    // 计算当前平均情绪得分
    const avgSentiment = sentimentScores.reduce((sum, score) => sum + score, 0) / sentimentScores.length;
    const positiveCount = sentimentScores.filter(s => s > 0.1).length;
    const negativeCount = sentimentScores.filter(s => s < -0.1).length;
    
    // 获取最近的关键词
    const keywordCounts = {};
    for (const data of allData.slice(0, 50)) { // 最近50条数据
      if (data.analysis?.keywords) {
        for (const kw of data.analysis.keywords) {
          keywordCounts[kw] = (keywordCounts[kw] || 0) + 1;
        }
      }
    }
    
    // 按时间分组用于趋势图
    const now = new Date();
    const timeLabels = [];
    const timeSentiment = [];
    const timeHeat = [];
    
    // 按小时分组最近12小时的数据
    for (let i = 11; i >= 0; i--) {
      const hourAgo = new Date(now.getTime() - i * 60 * 60 * 1000);
      const hourLabel = `\${hourAgo.getHours()}:00`;
      
      const hourData = allData.filter(data => {
        const dataTime = new Date(data.timestamp);
        return dataTime >= new Date(hourAgo.getTime() - 60 * 60 * 1000) && 
               dataTime < hourAgo;
      });
      
      if (hourData.length > 0) {
        const hourSentiment = hourData.reduce((sum, d) => 
          sum + (d.analysis?.sentiment?.score || 0), 0) / hourData.length;
        const hourHeat = hourData.reduce((sum, d) => 
          sum + (d.analysis?.heat || 0), 0) / hourData.length;
        
        timeLabels.push(hourLabel);
        timeSentiment.push(parseFloat(hourSentiment.toFixed(2)));
        timeHeat.push(Math.round(hourHeat));
      } else {
        timeLabels.push(hourLabel);
        timeSentiment.push(0);
        timeHeat.push(0);
      }
    }
    
    // 整理关键词数据
    const sortedKeywords = Object.entries(keywordCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 8); // 前8个关键词
    
    const keywordWords = sortedKeywords.map(([word]) => word);
    const keywordCountsArr = sortedKeywords.map(([,count]) => count);
    
    res.json({
      sentiment: {
        current: {
          score: parseFloat(avgSentiment.toFixed(2)),
          sentiment: avgSentiment > 0.1 ? 'positive' : avgSentiment < -0.1 ? 'negative' : 'neutral',
          positive: positiveCount,
          negative: negativeCount
        },
        trend: {
          values: timeSentiment,
          labels: timeLabels
        }
      },
      heat: {
        current: Math.round(recentData.reduce((sum, d) => sum + (d.analysis?.heat || 0), 0) / recentData.length),
        trend: {
          values: timeHeat,
          labels: timeLabels
        }
      },
      keywords: {
        words: keywordWords,
        counts: keywordCountsArr
      }
    });
  } catch (error) {
    console.error('获取可视化数据失败:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * API: 抓取单个页面（增强版）
 * GET /api/crawl?url=xxx&keyword=xxx
 */
app.get('/api/crawl', async (req, res) => {
  const { url, keyword } = req.query;

  if (!url) {
    return res.status(400).json({ error: '缺少 url 参数' });
  }

  try {
    const page = await crawler.fetch(url);
    
    if (!page.success) {
      return res.status(500).json({ error: page.error });
    }

    // 解析页面内容
    let result = { url, title: '', success: true };

    // 提取标题
    const titleData = crawler.parse(page.html, { title: 'title' });
    result.title = titleData.title;

    // 提取正文内容
    const contentData = crawler.parse(page.html, { content: 'body' });
    result.content = contentData.content.substring(0, 500) + '...'; // 截取前500字符

    // 如果提供了关键词，则进行关键词匹配
    if (keyword) {
      result.keyword_check = crawler.checkKeywords(contentData.content);
    }

    // 进行情感分析
    result.analysis = analyzer.analyze(result);

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * API: 批量抓取
 * POST /api/crawl
 * Body: { urls: [...], keywords: [...] }
 */
app.post('/api/crawl', async (req, res) => {
  const { urls, keywords = [] } = req.body;

  if (!urls || !Array.isArray(urls) || urls.length === 0) {
    return res.status(400).json({ error: '缺少 urls 数组' });
  }

  if (urls.length > 10) {
    return res.status(400).json({ error: '单次最多抓取10个URL' });
  }

  try {
    // 设置关键词
    if (keywords.length > 0) {
      crawler.setKeywords(keywords);
    }

    const results = await crawler.crawlMultipleWithKeywordCheck(urls);
    
    // 对每个结果进行分析
    const analyzedResults = results.map(result => {
      return {
        ...result,
        analysis: analyzer.analyze(result)
      };
    });
    
    res.json({ count: analyzedResults.length, results: analyzedResults });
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
  📊 Monitor 舆情监测系统已启动
  
  本地访问: http://localhost:\${PORT}
  
  API 接口:
  - GET  /api/crawl?url=URL                 抓取页面
  - POST /api/crawl                         批量抓取
  - GET  /api/links?url=URL                 提取链接
  - GET  /api/stats                         系统统计
  - POST /api/monitor                       添加监控任务
  - GET  /api/monitor/tasks                 获取任务列表
  - GET  /api/keywords                      获取热门关键词
  - GET  /api/history                       获取历史数据
  - GET  /api/visualize                     获取可视化数据
  `);
  
  // 启动监控服务
  monitor.start()
    .then(() => {
      console.log('🔄 监控服务已启动');
    })
    .catch(error => {
      console.error('❌ 启动监控服务失败:', error.message);
    });
});