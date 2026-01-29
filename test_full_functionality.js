const Crawler = require('./src/crawler');

console.log('🎯 开始全面测试Monitor舆情监测系统...\n');

// 创建爬虫实例
const crawler = new Crawler({ delay: 500 });

// 1. 测试关键词管理功能
console.log('📋 1. 测试关键词管理功能:');
crawler.setKeywords(['科技', '人工智能', '创新']);
console.log('   设置初始关键词:', crawler.keywords);

crawler.addKeyword('发展');
console.log('   添加新关键词后:', crawler.keywords);

// 2. 测试关键词匹配功能
console.log('\n🔍 2. 测试关键词匹配功能:');
const testContent1 = '这是一篇关于人工智能科技创新的文章，探讨了未来科技发展趋势。';
const result1 = crawler.checkKeywords(testContent1);
console.log('   测试文本1:', testContent1);
console.log('   匹配结果:', result1);

const testContent2 = '这是一篇普通的新闻报道，不包含特定关键词。';
const result2 = crawler.checkKeywords(testContent2);
console.log('\n   测试文本2:', testContent2);
console.log('   匹配结果:', result2);

// 3. 测试网页抓取功能
console.log('\n🌐 3. 测试网页抓取功能:');
async function testCrawling() {
  try {
    // 测试抓取一个简单页面
    const pageResult = await crawler.fetch('https://httpbin.org/html');
    console.log('   页面抓取结果:', {
      success: pageResult.success,
      url: pageResult.url,
      status: pageResult.status
    });
    
    // 测试解析功能
    if (pageResult.success) {
      const parsed = crawler.parse(pageResult.html, { title: 'title' });
      console.log('   解析结果:', parsed);
    }
    
    // 测试带关键词分析的解析
    if (pageResult.success) {
      const parsedWithAnalysis = crawler.parse(pageResult.html, { title: 'title' });
      console.log('   带关键词分析的解析结果:', parsedWithAnalysis);
    }
  } catch (error) {
    console.error('   抓取测试出错:', error.message);
  }
  
  // 4. 测试关键词搜索功能
  console.log('\n🔎 4. 测试关键词搜索功能:');
  try {
    const searchResult = await crawler.searchByKeyword('https://httpbin.org/html', 'html');
    console.log('   关键词搜索结果:', searchResult);
  } catch (error) {
    console.error('   搜索测试出错:', error.message);
  }
  
  console.log('\n✅ 全面测试完成！');
}

// 运行异步测试
testCrawling();