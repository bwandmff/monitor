const express = require('express');
const WebSocket = require('ws');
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

// WebSocket服务器
const wss = new WebSocket.Server({ noServer: true });

// 存储连接的客户端
let clients = new Set();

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
  html += '<h3>📈 实时统计 <span id="live-indicator" style="color: #4CAF50; margin-left: 10px;">● LIVE</span></h3>';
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
    let ws = null;
    
    // 建立WebSocket连接
    function connectWebSocket() {
      ws = new WebSocket('ws://localhost:' + window.location.port + '/ws');
      
      ws.onopen = function(event) {
        console.log('WebSocket连接已建立');
        document.getElementById('live-indicator').style.color = '#4CAF50';
      };
      
      ws.onmessage = function(event) {
        const data = JSON.parse(event.data);
        console.log('收到实时数据:', data);
        
        switch(data.type) {
          case 'stats':
            updateStats(data.payload);
            break;
          case 'newData':
            // 当有新数据时，更新所有相关视图
            refreshStats();
            refreshVisualizations();
            refreshHistory();
            refreshHotKeywords();
            break;
          case 'taskAdded':
            refreshTasks();
            break;
          case 'crawlResult':
            // 显示抓取结果通知
            showNotification('抓取完成', '任务执行成功，数据已更新');
            refreshStats();
            refreshVisualizations();
            break;
        }
      };
      
      ws.onclose = function(event) {
        console.log('WebSocket连接已关闭，尝试重连...');
        document.getElementById('live-indicator').style.color = '#f44336';
        setTimeout(connectWebSocket, 3000); // 3秒后重连
      };
      
      ws.onerror = function(error) {
        console.error('WebSocket错误:', error);
      };
    }
    
    // 显示通知
    function showNotification(title, message) {
      // 创建简单的通知元素
      const notification = document.createElement('div');
      notification.style.cssText = \`
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #4CAF50, #45a049);
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        font-family: inherit;
        max-width: 300px;
        animation: slideIn 0.3s ease-out;
      \`;
      notification.innerHTML = '<strong>' + title + '</strong><br>' + message;
      
      document.body.appendChild(notification);
      
      // 3秒后移除通知
      setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => {
          if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
          }
        }, 300);
      }, 3000);
      
      // 添加动画样式
      if (!document.querySelector('#notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = \`
          @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
          @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
          }
        \`;
        document.head.appendChild(style);
      }
    }
    
    // 页面加载后初始化
    window.onload = function() {
      connectWebSocket();
      refreshStats();
      refreshTasks();
      refreshHotKeywords();
      refreshHistory();
      refreshVisualizations();
      
      // 每30秒刷新一次统计数据
      setInterval(refreshStats, 30000);
      setInterval(refreshVisualizations, 60000); // 每分钟刷新可视化
    };

    function updateStats(stats) {
      document.getElementById('active-tasks').textContent = stats.active_tasks || 0;
      document.getElementById('total-data').textContent = stats.total_data || 0;
      document.getElementById('positive-ratio').textContent = stats.positive_ratio || '0%';
      document.getElementById('heat-score').textContent = stats.avg_heat || 0;
    }

    async function refreshStats() {
      try {
        const response = await fetch('/api/stats');
        const stats = await response.json();
        updateStats(stats);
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
          showNotification('任务已添加', '监控任务添加成功并已开始执行');
          document.getElementById('monitor-target').value = '';
          // 不再手动刷新，等待WebSocket消息更新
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
    
    const stats = {
      active_tasks: monitorStats.active_tasks,
      total_data: totalData,
      positive_ratio: positiveRatio + '%',
      avg_heat: avgHeat
    };
    
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * API: 添加监控任务（立即执行一次抓取）
 */
app.post('/api/monitor', async (req, res) => {
  const { type, target, frequency } = req.body;

  if (!type || !target) {
    return res.status(400).json({ error: '缺少 type 或 target 参数' });
  }

  try {
    // 添加任务
    const taskId = monitor.addTask({ type, target, frequency, immediate: true });
    
    // 立即执行一次抓取
    let results = [];
    if (type === 'url') {
      // 如果是URL监控，直接抓取该URL
      const page = await crawler.fetch(target);
      if (page.success) {
        let result = { url: target, title: '', success: true };
        
        // 解析页面内容
        const titleData = crawler.parse(page.html, { title: 'title' });
        result.title = titleData.title;
        
        const contentData = crawler.parse(page.html, { content: 'body' });
        result.content = contentData.content.substring(0, 500) + '...';
        
        // 进行情感分析
        result.analysis = analyzer.analyze(result);
        
        // 保存到数据库
        await database.saveSentimentData(result);
        results.push(result);
      }
    } else if (type === 'keyword') {
      // 如果是关键词监控，需要根据实际逻辑处理
      // 这里简化处理，您可以根据具体需求调整
      results = await crawler.crawlMultipleWithKeywordCheck([target]);
      for (const result of results) {
        result.analysis = analyzer.analyze(result);
        await database.saveSentimentData(result);
      }
    }
    
    // 广播新数据给所有WebSocket客户端
    broadcastToClients({
      type: 'crawlResult',
      payload: {
        taskId,
        results: results.length,
        message: '任务添加并执行成功'
      }
    });
    
    res.json({ 
      success: true, 
      taskId, 
      message: '监控任务添加成功并已立即执行',
      immediateResults: results.length
    });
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

    // 保存到数据库
    await database.saveSentimentData(result);

    // 广播新数据给所有WebSocket客户端
    broadcastToClients({
      type: 'newData',
      payload: result
    });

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
    
    // 对每个结果进行分析并保存
    const analyzedResults = [];
    for (const result of results) {
      const analyzed = {
        ...result,
        analysis: analyzer.analyze(result)
      };
      analyzedResults.push(analyzed);
      
      // 保存到数据库
      await database.saveSentimentData(analyzed);
    }
    
    // 广播新数据给所有WebSocket客户端
    broadcastToClients({
      type: 'newData',
      payload: { count: analyzedResults.length }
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

// WebSocket连接处理
wss.on('connection', (ws) => {
  console.log('客户端已连接');
  clients.add(ws);
  
  // 发送初始数据
  getInitialData().then(initialData => {
    ws.send(JSON.stringify({
      type: 'initialData',
      payload: initialData
    }));
  });
  
  ws.on('close', () => {
    console.log('客户端断开连接');
    clients.delete(ws);
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket错误:', error);
    clients.delete(ws);
  });
});

// 广播消息给所有客户端
function broadcastToClients(message) {
  const data = typeof message === 'string' ? message : JSON.stringify(message);
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

// 获取统计信息的辅助函数
async function getStats() {
  const monitorStats = monitor.getStats();
  const allData = await database.getAllSentimentData();
  const totalData = allData.length;
  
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
  
  return {
    active_tasks: monitorStats.active_tasks,
    total_data: totalData,
    positive_ratio: positiveRatio + '%',
    avg_heat: avgHeat
  };
}

// 获取初始数据
async function getInitialData() {
  try {
    const stats = await getStats();
    return { stats };
  } catch (error) {
    console.error('获取初始数据失败:', error);
    return { stats: {} };
  }
}

// HTTP和WebSocket服务器结合
const server = app.listen(PORT, () => {
  console.log('');
  console.log('  📊 Monitor 舆情监测系统已启动');
  console.log('');
  console.log('  本地访问: http://localhost:' + PORT);
  console.log('');
  console.log('  API 接口:');
  console.log('  - GET  /api/crawl?url=URL                 抓取页面');
  console.log('  - POST /api/crawl                         批量抓取');
  console.log('  - GET  /api/links?url=URL                 提取链接');
  console.log('  - GET  /api/stats                         系统统计');
  console.log('  - POST /api/monitor                       添加监控任务（立即执行）');
  console.log('  - GET  /api/monitor/tasks                 获取任务列表');
  console.log('  - GET  /api/keywords                      获取热门关键词');
  console.log('  - GET  /api/history                       获取历史数据');
  console.log('  - GET  /api/visualize                     获取可视化数据');
  console.log('  - WS   /ws                                WebSocket实时通信');
  console.log('');
  
  // 启动监控服务
  monitor.start()
    .then(() => {
      console.log('🔄 监控服务已启动');
    })
    .catch(error => {
      console.error('❌ 启动监控服务失败:', error.message);
    });
});

// 将HTTP服务器交给WebSocket服务器处理升级请求
server.on('upgrade', (request, socket, head) => {
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit('connection', ws, request);
  });
});