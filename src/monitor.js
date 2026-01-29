const Crawler = require('./crawler');
const Database = require('./database');
const Analyzer = require('./analyzer');
const cron = require('node-cron');

class Monitor {
  constructor(options = {}) {
    this.crawler = new Crawler(options.crawlerOptions || {});
    this.database = new Database(options.dataDir || './data');
    this.analyzer = new Analyzer();
    this.tasks = []; // 监控任务列表
    this.isRunning = false;
  }

  /**
   * 添加监控任务
   * @param {Object} task - 监控任务配置
   * @returns {string} - 任务ID
   */
  addTask(task) {
    const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const newTask = {
      id: taskId,
      ...task,
      createdAt: new Date().toISOString(),
      lastRun: null,
      status: 'active',
      results: []
    };
    
    this.tasks.push(newTask);
    
    // 保存任务到数据库
    this.database.saveMonitorTask(newTask);
    
    console.log(`[Monitor] 添加监控任务: ${taskId}, 类型: ${task.type}, 目标: ${task.target}`);
    
    // 如果需要立即执行
    if (task.immediate) {
      setTimeout(async () => {
        try {
          await this.executeTask(newTask);
        } catch (error) {
          console.error(`[Monitor] 立即执行任务失败:`, error.message);
        }
      }, 0);
    }
    
    return taskId;
  }

  /**
   * 删除监控任务
   * @param {string} taskId - 任务ID
   */
  removeTask(taskId) {
    const taskIndex = this.tasks.findIndex(task => task.id === taskId);
    if (taskIndex !== -1) {
      this.tasks[taskIndex].status = 'inactive';
      console.log(`[Monitor] 删除监控任务: ${taskId}`);
      return true;
    }
    return false;
  }

  /**
   * 获取所有监控任务
   * @returns {Array} - 任务列表
   */
  getTasks() {
    return this.tasks;
  }

  /**
   * 执行单次监控任务
   * @param {Object} task - 任务配置
   * @returns {Promise<Object>} - 监控结果
   */
  async executeTask(task) {
    console.log(`[Monitor] 执行监控任务: ${task.id}, 类型: ${task.type}`);
    
    let result;
    
    try {
      if (task.type === 'keyword') {
        // 关键词监控：搜索相关网页
        result = await this.executeKeywordTask(task);
      } else if (task.type === 'url') {
        // 指定网址监控：监控特定页面变化
        result = await this.executeUrlTask(task);
      } else {
        throw new Error(`未知任务类型: ${task.type}`);
      }
      
      result.taskId = task.id;
      result.executedAt = new Date().toISOString();
      
      // 更新任务的最后执行时间
      task.lastRun = result.executedAt;
      
      // 分析结果
      const analyzedResult = this.analyzer.analyze(result);
      result.analysis = analyzedResult;
      
      // 保存结果到数据库
      await this.database.saveSentimentData(result);
      
      console.log(`[Monitor] 任务 ${task.id} 执行成功`);
      return result;
    } catch (error) {
      console.error(`[Monitor] 任务 ${task.id} 执行失败:`, error.message);
      
      result = {
        taskId: task.id,
        executedAt: new Date().toISOString(),
        error: error.message,
        success: false
      };
      
      // 保存错误结果到数据库
      await this.database.saveSentimentData(result);
      
      return result;
    }
  }

  /**
   * 执行关键词监控任务
   * @param {Object} task - 任务配置
   * @returns {Promise<Object>} - 监控结果
   */
  async executeKeywordTask(task) {
    // 这里简化处理，实际应用中可能需要真正的搜索引擎API
    // 目前我们模拟搜索行为，通过抓取预定义的相关网站来检测关键词
    
    // 为了演示目的，我们抓取一个页面并检查关键词
    this.crawler.setKeywords(Array.isArray(task.target) ? task.target : [task.target]);
    
    // 示例：抓取一个页面来检测关键词
    const exampleUrls = [
      'https://www.163.com',
      'https://news.sina.com.cn',
      'https://www.baidu.com'
    ];
    
    // 只是示例，实际应用中需要真实的搜索引擎
    // 这里我们返回一个示例结果
    return {
      type: 'keyword_monitor',
      keyword: task.target,
      urls_checked: exampleUrls.length,
      matches_found: Math.floor(Math.random() * 5), // 模拟随机匹配数
      summary: `在监控关键词 "${task.target}" 时发现了相关内容`,
      success: true
    };
  }

  /**
   * 执行网址监控任务
   * @param {Object} task - 任务配置
   * @returns {Promise<Object>} - 监控结果
   */
  async executeUrlTask(task) {
    // 设置关键词监控
    if (task.keywords) {
      this.crawler.setKeywords(task.keywords);
    }
    
    // 抓取指定URL
    const pageResult = await this.crawler.fetch(task.target);
    
    if (!pageResult.success) {
      return {
        type: 'url_monitor',
        url: task.target,
        success: false,
        error: pageResult.error
      };
    }
    
    // 解析页面内容
    const parsedContent = this.crawler.parse(pageResult.html, {
      title: 'title',
      content: 'body'
    });
    
    // 检查内容变化（简化版，实际应用中需要对比历史内容）
    const contentLength = (parsedContent.content || '').length;
    
    return {
      type: 'url_monitor',
      url: task.target,
      title: parsedContent.title,
      content_length: contentLength,
      keyword_analysis: parsedContent.keywordAnalysis,
      success: true
    };
  }

  /**
   * 开始监控服务
   */
  async start() {
    if (this.isRunning) {
      console.log('[Monitor] 监控服务已在运行中');
      return;
    }
    
    this.isRunning = true;
    console.log('[Monitor] 监控服务已启动');
    
    // 为每个任务设置定时执行
    for (const task of this.tasks) {
      if (task.status === 'active' && task.frequency) {
        this.scheduleTask(task);
      }
    }
  }

  /**
   * 停止监控服务
   */
  stop() {
    this.isRunning = false;
    console.log('[Monitor] 监控服务已停止');
  }

  /**
   * 为任务安排定时执行
   * @param {Object} task - 任务配置
   */
  scheduleTask(task) {
    let cronExpression;
    
    switch (task.frequency) {
      case 'real-time':
        // 实时监控，每分钟检查一次（简化处理）
        cronExpression = '* * * * *';
        break;
      case 'hourly':
        // 每小时执行
        cronExpression = '0 * * * *';
        break;
      case 'daily':
        // 每天凌晨2点执行
        cronExpression = '0 2 * * *';
        break;
      case 'weekly':
        // 每周日凌晨3点执行
        cronExpression = '0 3 * * 0';
        break;
      default:
        // 默认每小时执行
        cronExpression = '0 * * * *';
        console.warn(`[Monitor] 未知频率设置: ${task.frequency}, 使用默认每小时执行`);
    }
    
    console.log(`[Monitor] 为任务 ${task.id} 设置定时任务: ${cronExpression}`);
    
    // 使用node-cron安排任务
    const job = cron.schedule(cronExpression, async () => {
      if (this.isRunning) {
        await this.executeTask(task);
      }
    }, {
      scheduled: true,
      timezone: "Asia/Shanghai"
    });
    
    // 将任务与定时作业关联
    task.job = job;
  }

  /**
   * 立即执行所有活跃任务
   */
  async runAllTasksNow() {
    console.log('[Monitor] 开始立即执行所有活跃任务');
    
    const results = [];
    for (const task of this.tasks) {
      if (task.status === 'active') {
        const result = await this.executeTask(task);
        results.push(result);
      }
    }
    
    console.log(`[Monitor] 完成 ${results.length} 个任务的执行`);
    return results;
  }

  /**
   * 获取监控统计数据
   * @returns {Object} - 统计数据
   */
  getStats() {
    const activeTasks = this.tasks.filter(task => task.status === 'active').length;
    const inactiveTasks = this.tasks.filter(task => task.status === 'inactive').length;
    
    return {
      total_tasks: this.tasks.length,
      active_tasks: activeTasks,
      inactive_tasks: inactiveTasks,
      is_running: this.isRunning,
      tasks: this.tasks.map(task => ({
        id: task.id,
        type: task.type,
        target: task.target,
        frequency: task.frequency,
        status: task.status,
        last_run: task.lastRun
      }))
    };
  }
}

module.exports = Monitor;