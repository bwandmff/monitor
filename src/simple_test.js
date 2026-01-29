// 简化版测试，逐步排查语法错误
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// 简单的首页路由
app.get('/', (req, res) => {
  res.send('<h1>Monitor Test</h1>');
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});