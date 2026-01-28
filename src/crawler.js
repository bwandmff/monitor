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
   * 批量抓取多个页面
   * @param {string[]} urls - URL数组
   * @param {object} selectors - 选择器配置
   * @returns {Promise<object[]>} - 结果数组
   */
  async crawlMultiple(urls, selectors = {}) {
    const results = [];

    for (const url of urls) {
      const page = await this.fetch(url);
      
      if (page.success) {
        const data = Object.keys(selectors).length > 0 
          ? this.parse(page.html, selectors)
          : { title: this.parse(page.html, { title: 'title' }).title };
        
        results.push({
          url,
          ...data
        });
      } else {
        results.push({
          url,
          error: page.error
        });
      }

      // 请求间隔
      await this.sleep(this.delay);
    }

    this.results = results;
    return results;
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
