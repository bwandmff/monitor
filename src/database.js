const fs = require('fs').promises;
const path = require('path');

class Database {
  constructor(dataDir = './data') {
    this.dataDir = dataDir;
    this.ensureDataDir();
  }

  /**
   * 确保数据目录存在
   */
  async ensureDataDir() {
    try {
      await fs.mkdir(this.dataDir, { recursive: true });
    } catch (error) {
      console.error('创建数据目录失败:', error.message);
    }
  }

  /**
   * 保存舆情数据
   * @param {Object} data - 舆情数据
   * @returns {Promise<string>} - 返回保存的文件路径
   */
  async saveSentimentData(data) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `sentiment_${timestamp}.json`;
    const filepath = path.join(this.dataDir, filename);

    // 添加时间戳
    data.timestamp = new Date().toISOString();
    
    await fs.writeFile(filepath, JSON.stringify(data, null, 2), 'utf8');
    return filepath;
  }

  /**
   * 保存监控任务
   * @param {Object} task - 监控任务
   * @returns {Promise<string>} - 返回保存的文件路径
   */
  async saveMonitorTask(task) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `task_${timestamp}.json`;
    const filepath = path.join(this.dataDir, filename);

    task.created_at = new Date().toISOString();
    
    await fs.writeFile(filepath, JSON.stringify(task, null, 2), 'utf8');
    return filepath;
  }

  /**
   * 获取所有舆情数据
   * @returns {Promise<Array>} - 返回舆情数据数组
   */
  async getAllSentimentData() {
    try {
      const files = await fs.readdir(this.dataDir);
      const sentimentFiles = files.filter(file => file.startsWith('sentiment_'));
      
      const data = [];
      for (const file of sentimentFiles) {
        const filepath = path.join(this.dataDir, file);
        const content = await fs.readFile(filepath, 'utf8');
        data.push(JSON.parse(content));
      }
      
      // 按时间排序（最新的在前）
      return data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    } catch (error) {
      console.error('读取舆情数据失败:', error.message);
      return [];
    }
  }

  /**
   * 根据关键词获取舆情数据
   * @param {string} keyword - 关键词
   * @returns {Promise<Array>} - 返回匹配的舆情数据
   */
  async getSentimentDataByKeyword(keyword) {
    const allData = await this.getAllSentimentData();
    return allData.filter(item => {
      // 检查关键词是否存在于数据的任何字段中
      return JSON.stringify(item).toLowerCase().includes(keyword.toLowerCase());
    });
  }

  /**
   * 获取监控任务列表
   * @returns {Promise<Array>} - 返回监控任务数组
   */
  async getMonitorTasks() {
    try {
      const files = await fs.readdir(this.dataDir);
      const taskFiles = files.filter(file => file.startsWith('task_'));
      
      const tasks = [];
      for (const file of taskFiles) {
        const filepath = path.join(this.dataDir, file);
        const content = await fs.readFile(filepath, 'utf8');
        tasks.push(JSON.parse(content));
      }
      
      return tasks;
    } catch (error) {
      console.error('读取监控任务失败:', error.message);
      return [];
    }
  }

  /**
   * 获取指定时间段内的数据
   * @param {Date} startDate - 开始日期
   * @param {Date} endDate - 结束日期
   * @returns {Promise<Array>} - 返回时间范围内的数据
   */
  async getDataByDateRange(startDate, endDate) {
    const allData = await this.getAllSentimentData();
    return allData.filter(item => {
      const itemDate = new Date(item.timestamp);
      return itemDate >= startDate && itemDate <= endDate;
    });
  }
}

module.exports = Database;