const Crawler = require('./src/crawler');

// 创建爬虫实例
const crawler = new Crawler({ delay: 500 });

// 设置测试关键词
crawler.setKeywords(['科技', '创新', '人工智能']);

console.log('🔍 测试关键词匹配功能...');

// 测试关键词匹配功能
const testContent = '这是一篇关于人工智能科技创新的文章，探讨了未来科技发展趋势。';
const result = crawler.checkKeywords(testContent);

console.log('📄 测试内容:', testContent);
console.log('🔑 匹配结果:', result);

// 测试添加新关键词
crawler.addKeyword('发展');
const result2 = crawler.checkKeywords(testContent);
console.log('\n➕ 添加新关键词后匹配结果:', result2);

console.log('\n✅ 关键词匹配功能测试完成！');
console.log('📋 当前监控关键词:', crawler.keywords);