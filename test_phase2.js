const Monitor = require('./src/monitor');
const Database = require('./src/database');
const Analyzer = require('./src/analyzer');

console.log('🎯 开始测试Monitor舆情监测系统第二阶段功能...\n');

async function testPhase2() {
  // 创建实例
  const monitor = new Monitor({ dataDir: './data' });
  const database = new Database('./data');
  const analyzer = new Analyzer();

  console.log('📋 1. 测试数据存储功能:');
  
  // 测试数据存储
  const testData = {
    url: 'https://example.com',
    title: '示例标题',
    content: '这是一个包含人工智能和科技创新的示例内容',
    keywordAnalysis: {
      hasMatch: true,
      matchedKeywords: [
        { keyword: '人工智能', count: 1 },
        { keyword: '创新', count: 1 }
      ],
      totalMatches: 2
    }
  };
  
  const savedFile = await database.saveSentimentData(testData);
  console.log('   数据保存成功:', savedFile);
  
  // 测试获取数据
  const allData = await database.getAllSentimentData();
  console.log('   获取到数据条目数:', allData.length);
  
  if (allData.length > 0) {
    console.log('   最新数据标题:', allData[0].title);
  }

  console.log('\n🔍 2. 测试舆情分析功能:');
  
  // 测试情感分析
  const sentimentResult = analyzer.analyzeSentiment('这个产品真的很棒，我喜欢它的设计和功能！');
  console.log('   情感分析结果:', sentimentResult);
  
  const negativeResult = analyzer.analyzeSentiment('产品质量很差，我很失望，不推荐购买。');
  console.log('   负面情感分析结果:', negativeResult);
  
  // 测试热度计算
  const heatResult = analyzer.calculateHeat(testData);
  console.log('   热度计算结果:', heatResult);
  
  // 测试关键词提取
  const keywords = analyzer.extractKeywords('人工智能技术正在快速发展，科技创新推动社会进步', 5);
  console.log('   提取关键词:', keywords);
  
  // 测试综合分析
  const analysisResult = analyzer.analyze(testData);
  console.log('   综合分析结果:', {
    sentiment: analysisResult.sentiment.sentiment,
    heat: analysisResult.heat,
    keywords: analysisResult.keywords
  });

  console.log('\n⚙️ 3. 测试监控任务功能:');
  
  // 添加关键词监控任务
  const keywordTaskId = monitor.addTask({
    type: 'keyword',
    target: '人工智能',
    frequency: 'hourly'
  });
  console.log('   关键词监控任务ID:', keywordTaskId);
  
  // 添加网址监控任务
  const urlTaskId = monitor.addTask({
    type: 'url',
    target: 'https://www.163.com',
    frequency: 'hourly',
    keywords: ['科技', '创新']
  });
  console.log('   网址监控任务ID:', urlTaskId);
  
  // 获取任务列表
  const tasks = monitor.getTasks();
  console.log('   当前任务总数:', tasks.length);
  
  // 获取任务统计
  const stats = monitor.getStats();
  console.log('   任务统计:', {
    total: stats.total_tasks,
    active: stats.active_tasks,
    inactive: stats.inactive_tasks
  });

  console.log('\n✅ 第二阶段功能测试完成！');
  console.log('📋 已完成的功能:');
  console.log('   - 数据存储与检索');
  console.log('   - 情感分析');
  console.log('   - 热度计算');
  console.log('   - 关键词提取');
  console.log('   - 监控任务管理');
  console.log('   - 定时任务调度');
}

// 运行测试
testPhase2().catch(console.error);