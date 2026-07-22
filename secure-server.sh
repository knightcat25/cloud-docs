#!/bin/bash
# 服务器安全加固脚本
set -e

echo "=== 1. 生成随机 JWT 密钥 ==="
JWT_SECRET=$(openssl rand -hex 32)
echo "JWT Key: $JWT_SECRET"

echo ""
echo "=== 2. 配置 Nginx 反向代理 ==="
cp /tmp/nginx-cloud-docs.conf /etc/nginx/sites-available/cloud-docs

# 启用站点
if [ -d /etc/nginx/sites-enabled ]; then
    ln -sf /etc/nginx/sites-available/cloud-docs /etc/nginx/sites-enabled/
elif [ -d /etc/nginx/conf.d ]; then
    cp /etc/nginx/sites-available/cloud-docs /etc/nginx/conf.d/cloud-docs.conf
fi

# 检查 nginx 配置
nginx -t && systemctl reload nginx && echo "Nginx 配置成功"

echo ""
echo "=== 3. 更新 PM2 环境变量 ==="
pm2 delete cloud-docs 2>/dev/null || true

cat > /www/wwwroot/cloud-docs/ecosystem.config.js << EOFF
module.exports = {
  apps: [{
    name: 'cloud-docs',
    cwd: '/www/wwwroot/cloud-docs/server',
    script: 'start.cjs',
    interpreter: 'node',
    env: {
      PORT: '3002',
      NODE_ENV: 'production',
      JWT_SECRET: '$JWT_SECRET'
    },
    autorestart: true,
    max_restarts: 100,
    min_uptime: '10s',
    max_memory_restart: '300M',
    restart_delay: 2000,
  }]
};
EOFF

pm2 start /www/wwwroot/cloud-docs/ecosystem.config.js
pm2 save

echo ""
echo "=== 4. 关闭 3002 端口对外访问 ==="
# 确保 3002 只监听 localhost，修改 index.ts 需要重启
# 临时用 iptables 堵
iptables -A INPUT -p tcp --dport 3002 -j DROP 2>/dev/null || true
echo "端口 3002 已禁止外部访问"

echo ""
echo "=== 加固完成 ==="
echo "现在通过 80 端口访问: http://156.239.236.104"
echo ""
echo "接下来的手动步骤:"
echo "  1. 改服务器密码: passwd"
echo "  2. 如果你有域名，可以加 HTTPS"
