class Analyzer {
  constructor() {
    // 情感词典 - 简化版中文情感词典
    this.positiveWords = [
      '好', '优秀', '棒', '赞', '满意', '喜欢', '开心', '高兴', '积极', 
      '正面', '利好', '增长', '上涨', '成功', '进步', '改善', '提升',
      '优秀', '杰出', '出色', '精彩', '完美', '理想', '顺利', '繁荣',
      '发展', '壮大', '扩大', '领先', '先进', '优质', '高效', '实用'
    ];
    
    this.negativeWords = [
      '坏', '差', '糟糕', '失望', '讨厌', '愤怒', '伤心', '难过', '消极',
      '负面', '利空', '下跌', '失败', '退步', '恶化', '下降', '亏损',
      '危险', '风险', '问题', '困难', '挑战', '障碍', '麻烦', '困扰',
      '落后', '陈旧', '低效', '缺陷', '不足', '失误', '错误', '事故'
    ];
  }

  /**
   * 计算文本情感倾向
   * @param {string} text - 要分析的文本
   * @returns {Object} - 情感分析结果
   */
  analyzeSentiment(text) {
    if (!text) return { score: 0, sentiment: 'neutral', positive: 0, negative: 0 };
    
    const lowerText = text.toLowerCase();
    let positiveCount = 0;
    let negativeCount = 0;
    
    // 计算正面词数量
    for (const word of this.positiveWords) {
      const regex = new RegExp(word, 'g');
      const matches = lowerText.match(regex);
      if (matches) {
        positiveCount += matches.length;
      }
    }
    
    // 计算负面词数量
    for (const word of this.negativeWords) {
      const regex = new RegExp(word, 'g');
      const matches = lowerText.match(regex);
      if (matches) {
        negativeCount += matches.length;
      }
    }
    
    // 计算情感得分 (-1 到 1，负数表示负面，正数表示正面)
    const totalCount = positiveCount + negativeCount;
    let score = 0;
    
    if (totalCount > 0) {
      score = (positiveCount - negativeCount) / totalCount;
    }
    
    // 确定情感类别
    let sentiment;
    if (score > 0.1) {
      sentiment = 'positive';
    } else if (score < -0.1) {
      sentiment = 'negative';
    } else {
      sentiment = 'neutral';
    }
    
    return {
      score: parseFloat(score.toFixed(3)),
      sentiment: sentiment,
      positive: positiveCount,
      negative: negativeCount,
      total_analyzed: totalCount
    };
  }

  /**
   * 计算内容热度
   * @param {Object} data - 包含关键词分析的数据
   * @returns {number} - 热度值
   */
  calculateHeat(data) {
    let heat = 0;
    
    // 基于关键词匹配数量计算热度
    if (data.keywordAnalysis && data.keywordAnalysis.totalMatches) {
      heat += data.keywordAnalysis.totalMatches * 10;
    }
    
    // 基于内容长度计算热度
    if (data.content) {
      heat += Math.min(data.content.length / 100, 50); // 最多50分
    }
    
    // 基于标题长度计算热度
    if (data.title) {
      heat += Math.min(data.title.length / 10, 10); // 最多10分
    }
    
    // 基于来源权重计算热度
    if (data.source_weight) {
      heat += data.source_weight * 20;
    }
    
    return Math.round(heat);
  }

  /**
   * 分析趋势
   * @param {Array} dataPoints - 时间序列数据点
   * @returns {Object} - 趋势分析结果
   */
  analyzeTrend(dataPoints) {
    if (dataPoints.length < 2) {
      return { trend: 'stable', direction: 0, strength: 0 };
    }
    
    // 计算最近数据点的变化趋势
    const recentValues = dataPoints.slice(-5).map(point => point.heat || 0);
    const earlierValues = dataPoints.slice(-10, -5).map(point => point.heat || 0);
    
    const recentAvg = recentValues.reduce((sum, val) => sum + val, 0) / recentValues.length;
    const earlierAvg = earlierValues.reduce((sum, val) => sum + val, 0) / earlierValues.length;
    
    const change = recentAvg - earlierAvg;
    const direction = change > 0 ? 1 : change < 0 ? -1 : 0;
    
    // 计算趋势强度
    const strength = Math.min(Math.abs(change) / (earlierAvg || 1), 1);
    
    let trend;
    if (strength > 0.3) {
      trend = direction > 0 ? 'strongly_rising' : direction < 0 ? 'strongly_falling' : 'stable';
    } else if (strength > 0.1) {
      trend = direction > 0 ? 'rising' : direction < 0 ? 'falling' : 'stable';
    } else {
      trend = 'stable';
    }
    
    return {
      trend: trend,
      direction: direction,
      strength: parseFloat(strength.toFixed(3))
    };
  }

  /**
   * 提取关键词
   * @param {string} text - 输入文本
   * @param {number} limit - 返回关键词数量限制
   * @returns {Array} - 关键词数组
   */
  extractKeywords(text, limit = 10) {
    if (!text) return [];
    
    // 简单的关键词提取：统计词频
    const words = text.match(/[\u4e00-\u9fa5]+|[a-zA-Z]+/g) || [];
    
    // 过滤停用词（简单处理）
    const stopWords = ['的', '了', '在', '是', '我', '有', '和', '就', '不', '人', '都', '一', '一个', '上', '也', '很', '到', '说', '要', '去', '你', '会', '着', '没有', '看', '好', '自己', '这'];
    
    const filteredWords = words.filter(word => 
      word.length > 1 && !stopWords.includes(word)
    );
    
    // 统计词频
    const wordFreq = {};
    filteredWords.forEach(word => {
      wordFreq[word] = (wordFreq[word] || 0) + 1;
    });
    
    // 按频率排序并返回前N个
    return Object.entries(wordFreq)
      .sort(([,a], [,b]) => b - a)
      .slice(0, limit)
      .map(([word]) => word);
  }

  /**
   * 综合分析
   * @param {Object} data - 输入数据
   * @returns {Object} - 综合分析结果
   */
  analyze(data) {
    // 创建一个不包含可能引起循环引用的简化版本
    const result = {
      sentiment: this.analyzeSentiment(data.content || data.title || ''),
      heat: this.calculateHeat(data),
      keywords: this.extractKeywords(data.content || '', 5),
      timestamp: new Date().toISOString()
    };
    
    return result;
  }
}

module.exports = Analyzer;