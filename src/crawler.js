const axios = require('axios');
const cheerio = require('cheerio');

class Crawler {
  constructor(options = {}) {
    this.delay = options.delay || 1000;  // 请求间隔(ms)
    this.headers = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      ...options.headers
    };
    this.results = [];
    this.keywords = []; // 存储关键词列表
  }

  /**
   * 设置监控关键词
   * @param {string[]} keywords - 关键词数组
   */
  setKeywords(keywords) {
    this.keywords = Array.isArray(keywords) ? keywords : [keywords];
    console.log(`[Crawler] 设置监控关键词: ${this.keywords.join(', ')}`);
  }

  /**
   * 添加监控关键词
   * @param {string} keyword - 新增关键词
   */
  addKeyword(keyword) {
    if (!this.keywords.includes(keyword)) {
      this.keywords.push(keyword);
      console.log(`[Crawler] 添加监控关键词: ${keyword}`);
    }
  }

  /**
   * 抓取单个页面
   * @param {string} url - 目标URL
   * @returns {Promise<object>} - 页面数据
   */
  async fetch(url) {
    try {
      console.log(`[Crawler] Fetching: ${url}`);
      const response = await axios.get(url, { 
        headers: this.headers,
        timeout: 10000
      });
      return {
        success: true,
        url,
        status: response.status,
        html: response.data
      };
    } catch (error) {
      console.error(`[Crawler] Error fetching ${url}:`, error.message);
      return {
        success: false,
        url,
        error: error.message
      };
    }
  }

  /**
   * 检查内容是否包含关键词
   * @param {string} content - 要检查的内容
   * @returns {object} - 包含关键词信息的对象
   */
  checkKeywords(content) {
    const matchedKeywords = [];
    const lowerContent = content.toLowerCase();
    
    for (const keyword of this.keywords) {
      const lowerKeyword = keyword.toLowerCase();
      if (lowerContent.includes(lowerKeyword)) {
        // 计算关键词出现次数
        const regex = new RegExp(lowerKeyword, 'gi');
        const matches = content.match(regex) || [];
        matchedKeywords.push({
          keyword: keyword,
          count: matches.length,
          positions: [] // 可以扩展以记录位置信息
        });
      }
    }
    
    return {
      hasMatch: matchedKeywords.length > 0,
      matchedKeywords: matchedKeywords,
      totalMatches: matchedKeywords.reduce((sum, item) => sum + item.count, 0)
    };
  }

  /**
   * 解析HTML并提取数据
   * @param {string} html - HTML内容
   * @param {object} selectors - CSS选择器配置
   * @returns {object} - 提取的数据
   */
  parse(html, selectors) {
    const $ = cheerio.load(html);
    const data = {};

    for (const [key, selector] of Object.entries(selectors)) {
      if (typeof selector === 'string') {
        // 单个选择器
        data[key] = $(selector).text().trim();
      } else if (typeof selector === 'object') {
        // 列表选择器
        data[key] = [];
        $(selector.list).each((i, el) => {
          const item = {};
          for (const [field, fieldSelector] of Object.entries(selector.fields)) {
            item[field] = $(el).find(fieldSelector).text().trim();
          }
          data[key].push(item);
        });
      }
    }

    // 添加关键词检测结果
    if (this.keywords.length > 0) {
      const fullText = $('body').text();
      data.keywordAnalysis = this.checkKeywords(fullText);
    }

    return data;
  }

  /**
   * 提取页面中的所有链接
   * @param {string} html - HTML内容
   * @param {string} baseUrl - 基础URL
   * @returns {string[]} - 链接数组
   */
  extractLinks(html, baseUrl) {
    const $ = cheerio.load(html);
    const links = [];
    
    $('a[href]').each((i, el) => {
      let href = $(el).attr('href');
      if (href) {
        // 处理相对路径
        if (href.startsWith('/')) {
          const url = new URL(baseUrl);
          href = `${url.origin}${href}`;
        } else if (!href.startsWith('http')) {
          href = new URL(href, baseUrl).href;
        }
        // 过滤无效链接
        if (href.startsWith('http') && !links.includes(href)) {
          links.push(href);
        }
      }
    });

    return links;
  }

  /**
   * 根据关键词搜索页面内容
   * @param {string} url - 目标URL
   * @param {string} keyword - 搜索关键词
   * @returns {Promise<object>} - 搜索结果
   */
  async searchByKeyword(url, keyword) {
    const page = await this.fetch(url);
    
    if (!page.success) {
      return {
        success: false,
        url: url,
        error: page.error,
        keyword: keyword,
        hasMatch: false
      };
    }

    // 设置临时关键词进行检查
    const originalKeywords = [...this.keywords];
    this.setKeywords([keyword]);
    
    const fullText = cheerio.load(page.html)('body').text();
    const analysis = this.checkKeywords(fullText);
    
    // 恢复原始关键词
    this.keywords = originalKeywords;
    
    return {
      success: true,
      url: url,
      title: this.parse(page.html, { title: 'title' }).title,
      keyword: keyword,
      hasMatch: analysis.hasMatch,
      matchCount: analysis.totalMatches,
      contentPreview: fullText.substring(0, 200) + '...'
    };
  }

  /**
   * 批量抓取多个页面并进行关键词匹配
   * @param {string[]} urls - URL数组
   * @param {object} selectors - 选择器配置
   * @returns {Promise<object[]>} - 结果数组
   */
  async crawlMultipleWithKeywordCheck(urls, selectors = {}) {
    const results = [];

    for (const url of urls) {
      const page = await this.fetch(url);
      
      if (page.success) {
        let data = {};
        
        if (Object.keys(selectors).length > 0) {
          data = this.parse(page.html, selectors);
        } else {
          data = { title: this.parse(page.html, { title: 'title' }).title };
        }
        
        // 添加关键词分析
        if (this.keywords.length > 0) {
          const fullText = cheerio.load(page.html)('body').text();
          data.keywordAnalysis = this.checkKeywords(fullText);
        }
        
        results.push({
          url,
          ...data
        });
      } else {
        results.push({
          url,
          error: page.error,
          keywordAnalysis: { hasMatch: false, matchedKeywords: [], totalMatches: 0 }
        });
      }

      // 请求间隔
      await this.sleep(this.delay);
    }

    this.results = results;
    return results;
  }

  /**
   * 批量抓取多个页面
   * @param {string[]} urls - URL数组
   * @param {object} selectors - 选择器配置
   * @returns {Promise<object[]>} - 结果数组
   */
  async crawlMultiple(urls, selectors = {}) {
    return await this.crawlMultipleWithKeywordCheck(urls, selectors);
  }

  /**
   * 延迟函数
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 获取抓取结果
   */
  getResults() {
    return this.results;
  }
}

module.exports = Crawler;
