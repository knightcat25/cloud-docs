#!/bin/bash
# Cloud Docs - 更新脚本（不删 node_modules，不丢数据）
set -e

APP_DIR=/www/wwwroot/cloud-docs
SRC_DIR=$APP_DIR/server/src
DIST_DIR=$APP_DIR/server/client-dist

echo "=== Cloud Docs 更新 ==="

cd /tmp

# 1. 停服务
pm2 stop cloud-docs 2>/dev/null || true

# 2. 更新源文件（保留 node_modules 和 data.db）
mkdir -p $APP_DIR $APP_DIR/server $SRC_DIR $DIST_DIR

# 解压临时文件
rm -rf /tmp/_cddeploy
mkdir -p /tmp/_cddeploy
tar -xzf cloud-docs-deploy.tar.gz -C /tmp/_cddeploy/
rm cloud-docs-deploy.tar.gz

# 复制源文件
cp /tmp/_cddeploy/start.cjs $APP_DIR/server/start.cjs
cp /tmp/_cddeploy/server-package.json $APP_DIR/server/package.json
cp -r /tmp/_cddeploy/server-src/* $SRC_DIR/
cp -r /tmp/_cddeploy/client-dist/* $DIST_DIR/
rm -rf /tmp/_cddeploy

# 3. 安装/更新依赖
cd $APP_DIR/server
npm install --omit=dev 2>&1 | tail -2
npm install tsx 2>&1 | tail -1

# 4. PM2 配置（不死版）
cat > $APP_DIR/ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'cloud-docs',
    cwd: '/www/wwwroot/cloud-docs/server',
    script: 'start.cjs',
    interpreter: 'node',
    env: { PORT:'3002', NODE_ENV:'production' },
    autorestart: true,
    max_restarts: 100,
    min_uptime: '10s',
    max_memory_restart: '300M',
    restart_delay: 2000,
  }]
};
EOF

# 5. 启动
pm2 delete cloud-docs 2>/dev/null || true
pm2 start $APP_DIR/ecosystem.config.js
pm2 save

echo ""
echo "=== 更新完成 ==="
echo "访问: http://156.239.236.104:3002"
