// 简单的图表库实现
class SimpleChart {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.ctx = null;
    this.canvas = null;
  }

  // 创建画布
  createCanvas(width, height) {
    if (this.canvas) {
      this.container.removeChild(this.canvas);
    }
    
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d');
    this.container.appendChild(this.canvas);
    
    return this.ctx;
  }

  // 绘制柱状图
  drawBarChart(data, labels, title = '') {
    const ctx = this.createCanvas(this.container.clientWidth, 300);
    const width = ctx.canvas.width - 60; // 留边距
    const height = ctx.canvas.height - 40;
    const barWidth = width / (data.length * 1.5);
    const maxValue = Math.max(...data, 10); // 至少显示到10
    
    // 绘制标题
    if (title) {
      ctx.font = '16px Arial';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(title, ctx.canvas.width / 2, 20);
    }
    
    // 绘制坐标轴
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, 20);
    ctx.lineTo(40, height + 20);
    ctx.lineTo(width + 40, height + 20);
    ctx.stroke();
    
    // 绘制刻度和标签
    ctx.fillStyle = '#aaaaaa';
    ctx.font = '12px Arial';
    ctx.textAlign = 'right';
    
    // Y轴刻度
    for (let i = 0; i <= 5; i++) {
      const yValue = Math.round((maxValue / 5) * i);
      const yPos = height + 20 - (i * height / 5);
      ctx.fillText(yValue.toString(), 35, yPos + 4);
      
      ctx.beginPath();
      ctx.moveTo(38, yPos);
      ctx.lineTo(42, yPos);
      ctx.stroke();
    }
    
    // 绘制柱子和X轴标签
    for (let i = 0; i < data.length; i++) {
      const x = 60 + i * barWidth * 1.5;
      const barHeight = (data[i] / maxValue) * height;
      const y = height + 20 - barHeight;
      
      // 设置颜色（根据数值大小变化）
      const hue = (data[i] / maxValue) * 120; // 0=红色，120=绿色
      ctx.fillStyle = `hsl(${hue}, 70%, 60%)`;
      
      // 绘制柱子
      ctx.fillRect(x, y, barWidth, barHeight);
      
      // 绘制数值标签
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(data[i].toString(), x + barWidth / 2, y - 5);
      
      // 绘制X轴标签
      ctx.fillStyle = '#aaaaaa';
      ctx.save();
      ctx.translate(x + barWidth / 2, height + 35);
      ctx.rotate(-45 * Math.PI / 180);
      ctx.textAlign = 'right';
      ctx.fillText(labels[i], 0, 0);
      ctx.restore();
    }
  }

  // 绘制饼图
  drawPieChart(data, labels, colors = null) {
    const ctx = this.createCanvas(this.container.clientWidth, 300);
    const centerX = ctx.canvas.width / 2;
    const centerY = ctx.canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 40;
    
    if (!colors) {
      colors = [
        '#00d4ff', '#7c3aed', '#f97316', '#ef4444', 
        '#22c55e', '#eab308', '#8b5cf6', '#ec4899'
      ];
    }
    
    let currentAngle = -Math.PI / 2; // 从顶部开始
    const total = data.reduce((sum, value) => sum + value, 0);
    
    // 绘制饼图扇形
    for (let i = 0; i < data.length; i++) {
      const sliceAngle = (data[i] / total) * 2 * Math.PI;
      
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
      ctx.closePath();
      
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
      
      currentAngle += sliceAngle;
    }
    
    // 绘制图例
    let legendY = 20;
    for (let i = 0; i < data.length; i++) {
      const percentage = Math.round((data[i] / total) * 100);
      
      // 颜色方块
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(20, legendY, 15, 15);
      
      // 标签
      ctx.fillStyle = '#ffffff';
      ctx.font = '12px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(`${labels[i]}: ${data[i]} (${percentage}%)`, 40, legendY + 12);
      
      legendY += 25;
    }
  }

  // 绘制折线图
  drawLineChart(data, labels, title = '') {
    const ctx = this.createCanvas(this.container.clientWidth, 300);
    const width = ctx.canvas.width - 60;
    const height = ctx.canvas.height - 40;
    const maxValue = Math.max(...data, 10);
    const minValue = Math.min(...data, 0);
    const range = maxValue - minValue;
    
    // 绘制标题
    if (title) {
      ctx.font = '16px Arial';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(title, ctx.canvas.width / 2, 20);
    }
    
    // 绘制坐标轴
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, 20);
    ctx.lineTo(40, height + 20);
    ctx.lineTo(width + 40, height + 20);
    ctx.stroke();
    
    // 绘制网格线和刻度
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 0.5;
    
    // 水平网格线
    for (let i = 0; i <= 5; i++) {
      const yValue = minValue + (range / 5) * (5 - i);
      const yPos = 20 + (i * height / 5);
      
      ctx.beginPath();
      ctx.moveTo(40, yPos);
      ctx.lineTo(width + 40, yPos);
      ctx.stroke();
      
      ctx.fillStyle = '#aaaaaa';
      ctx.font = '10px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(Math.round(yValue).toString(), 35, yPos + 4);
    }
    
    // 绘制数据点和连线
    ctx.beginPath();
    for (let i = 0; i < data.length; i++) {
      const x = 40 + (i * width / (data.length - 1 || 1)); // 防止除零
      const y = 20 + ((maxValue - data[i]) / range) * height;
      
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
      
      // 绘制数据点
      ctx.fillStyle = '#00d4ff';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.strokeStyle = '#00d4ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // 绘制X轴标签
    ctx.fillStyle = '#aaaaaa';
    ctx.font = '10px Arial';
    ctx.textAlign = 'center';
    for (let i = 0; i < labels.length; i++) {
      const x = 40 + (i * width / (labels.length - 1 || 1));
      ctx.fillText(labels[i], x, height + 35);
    }
  }
}

// 情绪指示器
class SentimentIndicator {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
  }
  
  update(sentimentData) {
    // 清空容器
    this.container.innerHTML = '';
    
    // 创建情绪指示器
    const indicator = document.createElement('div');
    indicator.style.cssText = `
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(0,0,0,0.3);
      border-radius: 12px;
      margin: 10px 0;
    `;
    
    const score = sentimentData.score || 0;
    let color, emoji, text;
    
    if (score > 0.3) {
      color = '#22c55e';
      emoji = '😊';
      text = '正面情绪';
    } else if (score < -0.3) {
      color = '#ef4444';
      emoji = '😞';
      text = '负面情绪';
    } else {
      color = '#6b7280';
      emoji = '😐';
      text = '中性情绪';
    }
    
    indicator.innerHTML = `
      <div style="font-size: 3em; margin-right: 15px;">${emoji}</div>
      <div>
        <div style="font-size: 1.2em; font-weight: bold; color: ${color};">${text}</div>
        <div style="color: #aaa; font-size: 0.9em;">情绪得分: ${score.toFixed(2)}</div>
        <div style="color: #aaa; font-size: 0.9em;">
          正面词汇: ${sentimentData.positive || 0}, 负面词汇: ${sentimentData.negative || 0}
        </div>
      </div>
    `;
    
    this.container.appendChild(indicator);
  }
}

// 热度指示器
class HeatIndicator {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
  }
  
  update(heatValue) {
    this.container.innerHTML = '';
    
    const heatLevel = Math.min(100, Math.max(0, heatValue));
    let levelText, color;
    
    if (heatLevel >= 70) {
      levelText = '极高';
      color = '#ef4444';
    } else if (heatLevel >= 40) {
      levelText = '高';
      color = '#f97316';
    } else if (heatLevel >= 20) {
      levelText = '中';
      color = '#eab308';
    } else {
      levelText = '低';
      color = '#22c55e';
    }
    
    const indicator = document.createElement('div');
    indicator.style.cssText = `
      background: rgba(0,0,0,0.3);
      border-radius: 12px;
      padding: 15px;
      text-align: center;
      margin: 10px 0;
    `;
    
    indicator.innerHTML = `
      <div style="font-size: 2em; color: ${color}; margin-bottom: 10px;">🔥</div>
      <div style="font-size: 1.2em; font-weight: bold; color: ${color};">${levelText}热度</div>
      <div style="color: #aaa; font-size: 0.9em;">热度指数: ${heatValue}</div>
      <div style="width: 100%; height: 10px; background: #333; border-radius: 5px; margin-top: 10px; overflow: hidden;">
        <div style="width: ${heatLevel}%; height: 100%; background: ${color}; transition: width 0.3s;"></div>
      </div>
    `;
    
    this.container.appendChild(indicator);
  }
}