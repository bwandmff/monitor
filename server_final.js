const express = require('express');
const Crawler = require('./src/crawler');
const Monitor = require('./src/monitor');
const Database = require('./src/database');
const Analyzer = require('./src/analyzer');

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

// 生成HTML页面
function getDashboardHTML() {
  let html = '<!DOCTYPE html>';
  html += '<html lang="zh-CN">';
  html += '<head>';
  html += '<meta charset="UTF-8">';
  html += '<meta name="viewport" content="width=device-width, initial-scale=1.0">';
  html += '<title>Monitor - 互联网舆情监测系统</title>';
  html += '<link rel="stylesheet" href="/css/dashboard.css">';
  html += '</head>';
  html += '<body>';
  html += '<div class="container">';
  html += '<header>';
  html += '<h1>📊 Monitor</h1>';
  html += '<p>互联网舆情监测系统 - 实时监控、分析、预警</p>';
  html += '</header>';
  
  html += '<div class="dashboard">';
  // 实时统计
  html += '<div class="card">';
  html += '<h3>📈 实时统计</h3>';
  html += '<div class="stats-grid" id="stats-container">';
  html += '<div class="stat-card">';
  html += '<div class="stat-value" id="active-tasks">0</div>';
  html += '<div class="stat-label">活跃任务</div>';
  html += '</div>';
  html += '<div class="stat-card">';
  html += '<div class="stat-value" id="total-data">0</div>';
  html += '<div class="stat-label">数据条目</div>';
  html += '</div>';
  html += '<div class="stat-card">';
  html += '<div class="stat-value" id="positive-ratio">0%</div>';
  html += '<div class="stat-label">正面情绪</div>';
  html += '</div>';
  html += '<div class="stat-card">';
  html += '<div class="stat-value" id="heat-score">0</div>';
  html += '<div class="stat-label">热度指数</div>';
  html += '</div>';
  html += '</div>';
  html += '</div>';
  
  // 监控配置
  html += '<div class="card">';
  html += '<h3>🎯 添加监控任务</h3>';
  html += '<label for="monitor-type">监控类型</label>';
  html += '<select id="monitor-type">';
  html += '<option value="keyword">关键词监控</option>';
  html += '<option value="url">网址监控</option>';
  html += '</select>';
  
  html += '<label for="monitor-target">监控目标</label>';
  html += '<input type="text" id="monitor-target" placeholder="输入关键词或网址" />';
  
  html += '<label for="monitor-frequency">监控频率</label>';
  html += '<select id="monitor-frequency">';
  html += '<option value="hourly">每小时</option>';
  html += '<option value="daily">每天</option>';
  html += '<option value="real-time">实时</option>';
  html += '</select>';
  
  html += '<button onclick="addMonitorTask()">➕ 添加任务</button>';
  html += '</div>';
  
  // 热词展示
  html += '<div class="card">';
  html += '<h3>🔥 热门关键词 <button class="refresh-btn" onclick="refreshHotKeywords()">🔄</button></h3>';
  html += '<div class="heatmap" id="hot-keywords">';
  html += '<!-- 动态填充 -->';
  html += '</div>';
  html += '</div>';
  html += '</div>';
  
  // 情绪分析可视化
  html += '<div class="visualization-section">';
  html += '<h3 class="section-title">😊 情绪分析</h3>';
  html += '<div class="chart-container">';
  html += '<div id="sentiment-indicator"></div>';
  html += '<div id="sentiment-chart"></div>';
  html += '</div>';
  html += '</div>';
  
  // 热度趋势可视化
  html += '<div class="visualization-section">';
  html += '<h3 class="section-title">🔥 热度趋势</h3>';
  html += '<div class="chart-container">';
  html += '<div id="heat-indicator"></div>';
  html += '<div id="heat-chart"></div>';
  html += '</div>';
  html += '</div>';
  
  // 关键词分布可视化
  html += '<div class="visualization-section">';
  html += '<h3 class="section-title">🏷️ 关键词分布</h3>';
  html += '<div class="chart-container">';
  html += '<div id="keyword-chart"></div>';
  html += '</div>';
  html += '</div>';
  
  // 任务列表
  html += '<div class="card">';
  html += '<h3>📋 监控任务列表 <button class="refresh-btn" onclick="refreshTasks()">🔄</button></h3>';
  html += '<div id="tasks-list">';
  html += '<!-- 动态填充 -->';
  html += '</div>';
  html += '</div>';
  
  // 历史数据表格
  html += '<div class="card">';
  html += '<h3>📜 历史数据 <button class="refresh-btn" onclick="refreshHistory()">🔄</button></h3>';
  html += '<table class="data-table" id="history-table">';
  html += '<thead>';
  html += '<tr>';
  html += '<th>时间</th>';
  html += '<th>URL</th>';
  html += '<th>标题</th>';
  html += '<th>情绪</th>';
  html += '<th>热度</th>';
  html += '<th>关键词</th>';
  html += '</tr>';
  html += '</thead>';
  html += '<tbody id="history-body">';
  html += '<!-- 动态填充 -->';
  html += '</tbody>';
  html += '</table>';
  html += '</div>';
  
  // 测试区域
  html += '<div class="card">';
  html += '<h3>🔍 手动测试</h3>';
  html += '<label for="test-url">测试网址</label>';
  html += '<input type="url" id="test-url" placeholder="https://example.com" />';
  
  html += '<label for="test-keyword">测试关键词</label>';
  html += '<input type="text" id="test-keyword" placeholder="输入关键词进行测试" />';
  
  html += '<button onclick="testCrawl()">🚀 测试抓取</button>';
  
  html += '<div id="result"></div>';
  html += '</div>';
  
  html += '</div>';
  
  html += '<div class="footer">';
  html += '<p>Monitor 舆情监测系统 v1.0 | 实时数据分析与可视化</p>';
  html += '</div>';
  
  html += '<script src="/js/chart.js"></script>';
  html += '<script>';
  html += `
    // 全局变量
    let currentSentimentData = null;
    let currentHeatData = null;
    let currentKeywordData = null;
    
    // 页面加载后获取统计数据
    window.onload = function() {
      refreshStats();
      refreshTasks();
      refreshHotKeywords();
      refreshHistory();
      refreshVisualizations();
      
      // 每30秒刷新一次统计数据
      setInterval(refreshStats, 30000);
      setInterval(refreshVisualizations, 60000); // 每分钟刷新可视化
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

    async function refreshTasks() {
      try {
        const response = await fetch('/api/monitor/tasks');
        const tasks = await response.json();
        
        const tasksList = document.getElementById('tasks-list');
        tasksList.innerHTML = '';
        
        if (tasks.length === 0) {
          tasksList.innerHTML = '<p>暂无监控任务</p>';
          return;
        }
        
        tasks.forEach(task => {
          const taskElement = document.createElement('div');
          taskElement.className = 'stat-card fade-in';
          taskElement.innerHTML = '<div><strong>任务ID:</strong> ' + task.id + '</div>' +
                                 '<div><strong>类型:</strong> ' + task.type + '</div>' +
                                 '<div><strong>目标:</strong> ' + task.target + '</div>' +
                                 '<div><strong>频率:</strong> ' + task.frequency + '</div>' +
                                 '<div><strong>状态:</strong> ' + task.status + '</div>' +
                                 '<div><strong>上次执行:</strong> ' + (task.lastRun || '从未执行') + '</div>';
          tasksList.appendChild(taskElement);
        });
      } catch (error) {
        console.error('获取任务列表失败:', error);
      }
    }

    async function refreshHotKeywords() {
      try {
        const response = await fetch('/api/keywords');
        const keywords = await response.json();
        
        const hotKeywords = document.getElementById('hot-keywords');
        hotKeywords.innerHTML = '';
        
        if (keywords.length === 0) {
          hotKeywords.innerHTML = '<span>暂无热门关键词</span>';
          return;
        }
        
        keywords.forEach(kw => {
          const tag = document.createElement('span');
          tag.className = 'keyword-tag fade-in';
          tag.textContent = kw.word + ' (' + kw.count + ')';
          hotKeywords.appendChild(tag);
        });
      } catch (error) {
        console.error('获取热门关键词失败:', error);
      }
    }

    async function refreshHistory() {
      try {
        const response = await fetch('/api/history');
        const history = await response.json();
        
        const historyBody = document.getElementById('history-body');
        historyBody.innerHTML = '';
        
        if (history.length === 0) {
          const row = document.createElement('tr');
          row.innerHTML = '<td colspan="6">暂无历史数据</td>';
          historyBody.appendChild(row);
          return;
        }
        
        // 只显示最近10条记录
        const recentHistory = history.slice(0, 10);
        
        recentHistory.forEach(item => {
          const row = document.createElement('tr');
          var sentimentText = 'N/A';
          if (item.analysis && item.analysis.sentiment) {
            sentimentText = item.analysis.sentiment.sentiment.toUpperCase() + ' (' + item.analysis.sentiment.score + ')';
          }
          
          row.innerHTML = '<td>' + (item.timestamp ? new Date(item.timestamp).toLocaleString() : 'N/A') + '</td>' +
                         '<td>' + (item.url || 'N/A') + '</td>' +
                         '<td>' + (item.title || 'N/A') + '</td>' +
                         '<td>' + sentimentText + '</td>' +
                         '<td>' + (item.analysis ? item.analysis.heat : 'N/A') + '</td>' +
                         '<td>' + (item.analysis ? item.analysis.keywords.slice(0, 3).join(', ') : 'N/A') + '</td>';
          historyBody.appendChild(row);
        });
      } catch (error) {
        console.error('获取历史数据失败:', error);
      }
    }

    async function refreshVisualizations() {
      try {
        // 获取用于可视化的数据
        const response = await fetch('/api/visualize');
        const vizData = await response.json();
        
        // 更新情绪可视化
        if (vizData.sentiment) {
          currentSentimentData = vizData.sentiment;
          updateSentimentVisualization(vizData.sentiment);
        }
        
        // 更新热度可视化
        if (vizData.heat) {
          currentHeatData = vizData.heat;
          updateHeatVisualization(vizData.heat);
        }
        
        // 更新关键词可视化
        if (vizData.keywords) {
          currentKeywordData = vizData.keywords;
          updateKeywordVisualization(vizData.keywords);
        }
      } catch (error) {
        console.error('更新可视化失败:', error);
      }
    }

    function updateSentimentVisualization(data) {
      // 情绪指示器
      const sentimentIndicator = new SentimentIndicator('sentiment-indicator');
      sentimentIndicator.update(data.current || { score: 0, positive: 0, negative: 0 });
      
      // 情绪趋势图
      if (data.trend && data.trend.values && data.trend.labels) {
        const chart = new SimpleChart('sentiment-chart');
        chart.drawLineChart(data.trend.values, data.trend.labels, '情绪趋势');
      }
    }

    function updateHeatVisualization(data) {
      // 热度指示器
      const heatIndicator = new HeatIndicator('heat-indicator');
      heatIndicator.update(data.current || 0);
      
      // 热度趋势图
      if (data.trend && data.trend.values && data.trend.labels) {
        const chart = new SimpleChart('heat-chart');
        chart.drawLineChart(data.trend.values, data.trend.labels, '热度趋势');
      }
    }

    function updateKeywordVisualization(data) {
      // 关键词分布饼图
      if (data.words && data.counts) {
        const chart = new SimpleChart('keyword-chart');
        chart.drawPieChart(data.counts, data.words, '关键词分布');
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
          refreshTasks();
          refreshVisualizations(); // 刷新可视化
        } else {
          alert('添加失败: ' + result.error);
        }
      } catch (error) {
        alert('添加失败: ' + error.message);
      }
    }

    async function testCrawl() {
      const url = document.getElementById('test-url').value;
      const keyword = document.getElementById('test-keyword').value;
      const resultDiv = document.getElementById('result');
      
      if (!url) {
        alert('请输入测试网址');
        return;
      }
      
      resultDiv.style.display = 'block';
      resultDiv.textContent = '正在测试抓取...';
      resultDiv.className = 'loading';
      
      try {
        let apiUrl = '/api/crawl?url=' + encodeURIComponent(url);
        if (keyword) {
          apiUrl += '&keyword=' + encodeURIComponent(keyword);
        }
        
        const response = await fetch(apiUrl);
        const data = await response.json();
        resultDiv.textContent = JSON.stringify(data, null, 2);
        resultDiv.className = '';
      } catch (error) {
        resultDiv.textContent = '错误: ' + error.message;
        resultDiv.className = '';
      }
    }
  `;
  html += '</script>';
  html += '</body>';
  html += '</html>';

  return html;
}

/**
 * 首页 - 大屏展示
 */
app.get('/', (req, res) => {
  res.send(getDashboardHTML());
});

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
      const hourLabel = hourAgo.getHours() + ':00';
      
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
  
  本地访问: http://localhost:${PORT}
  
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