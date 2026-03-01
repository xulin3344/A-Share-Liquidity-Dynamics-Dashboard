# Docker 部署指南

本项目已发布到 Docker Hub，可以通过 Docker Compose 一键部署。

## 镜像信息

| 镜像名称 | 描述 | 大小 |
|----------|------|------|
| `xulin3344/a-share-frontend:latest` | React 前端 (Nginx) | ~25 MB |
| `xulin3344/a-share-backend:latest` | Node.js 后端 (Express) | ~80 MB |
| `xulin3344/a-share-python:latest` | Python 数据服务 (FastAPI) | ~650 MB |

## 快速部署

### 1. 创建环境变量文件

在项目目录创建 `.env` 文件：

```env
# Tushare Token（必填）
TUSHARE_TOKEN=your_tushare_token_here

# AI 服务（选填）
DEEPSEEK_API_KEY=your_deepseek_api_key

# 推送 Webhook（选填）
WECOM_WEBHOOK_URL=
FEISHU_WEBHOOK_URL=
```

### 2. 拉取镜像并启动

```bash
# 拉取最新镜像
docker-compose pull

# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 3. 访问应用

- **前端**: http://localhost
- **后端 API**: http://localhost:3001
- **Python 服务**: http://localhost:8080
- **API 文档**: http://localhost:8080/docs

## 服务管理

### 查看服务状态

```bash
docker-compose ps
```

### 查看日志

```bash
# 查看所有服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f python-service
docker-compose logs -f backend
docker-compose logs -f frontend
```

### 停止服务

```bash
# 停止所有服务
docker-compose stop

# 停止特定服务
docker-compose stop python-service
```

### 重启服务

```bash
# 重启所有服务
docker-compose restart

# 重启特定服务
docker-compose restart backend
```

### 删除服务

```bash
# 停止并删除容器
docker-compose down

# 停止并删除容器、网络、卷
docker-compose down -v
```

## 更新镜像

```bash
# 拉取最新镜像
docker-compose pull

# 重新创建容器
docker-compose up -d --force-recreate
```

## 端口映射

| 服务 | 容器端口 | 宿主机端口 |
|------|----------|------------|
| Python 数据服务 | 8080 | 8080 |
| Node.js 后端 | 3001 | 3001 |
| Nginx 前端 | 80 | 80 |

## 健康检查

所有服务都配置了健康检查：

```bash
# 检查 Python 服务
curl http://localhost:8080/health

# 检查后端服务
curl http://localhost:3001/health
```

## 数据持久化

当前配置下，数据存储在容器内部。如需持久化数据，可以在 `docker-compose.yml` 中添加卷挂载：

```yaml
python-service:
  volumes:
    - ./data/cache:/app/.parquet-cache
```

## 故障排除

### 端口被占用

如果端口被占用，修改 `docker-compose.yml` 中的端口映射：

```yaml
ports:
  - "8081:8080"  # 将 8080 改为 8081
```

### 权限问题

确保 `.env` 文件权限正确：

```bash
chmod 600 .env
```

### 网络问题

如果服务之间无法通信，检查网络配置：

```bash
docker network ls
docker network inspect a-share-network
```

## 生产环境部署

### 使用 Nginx 反向代理

在生产环境中，建议使用 Nginx 作为反向代理：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /api/ {
        proxy_pass http://localhost:3001/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### 使用 HTTPS

使用 Let's Encrypt 免费证书：

```bash
# 安装 certbot
sudo apt-get install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com
```

### 使用 Docker Swarm

```bash
# 初始化 Swarm
docker swarm init

# 部署 Stack
docker stack deploy -c docker-compose.yml a-share

# 查看服务
docker service ls
```

## 监控和日志

### 查看资源使用

```bash
docker stats
```

### 查看容器日志

```bash
docker logs <container_id>
```

### 导出日志

```bash
docker-compose logs > app.log
```

## 备份和恢复

### 备份

```bash
# 备份环境变量
cp .env .env.backup

# 备份数据卷（如果有）
docker run --rm -v a-share-data:/data -v $(pwd):/backup alpine tar czf /backup/data-backup.tar.gz /data
```

### 恢复

```bash
# 恢复环境变量
cp .env.backup .env

# 恢复数据卷（如果有）
docker run --rm -v a-share-data:/data -v $(pwd):/backup alpine tar xzf /backup/data-backup.tar.gz -C /
```

## 安全建议

1. **使用强密码**: 确保 Tushare Token 和 API Key 安全
2. **限制网络访问**: 使用防火墙限制端口访问
3. **定期更新镜像**: 定期拉取最新镜像更新
4. **监控日志**: 定期检查应用日志
5. **备份配置**: 定期备份 `.env` 文件和数据卷

## 技术支持

如有问题，请查看：

- 项目 README: https://github.com/yourusername/a-share-dashboard
- Docker Hub: https://hub.docker.com/u/xulin3344
