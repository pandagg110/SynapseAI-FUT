# 使用官方Node.js 18镜像作为基础镜像（使用完整版本而不是alpine）
FROM node:18 as build

# 设置工作目录
WORKDIR /app

# 复制package.json和package-lock.json
COPY package*.json ./

# 安装依赖
RUN npm install

# 复制项目文件
COPY . .

# 构建生产版本
RUN npm run build:prod

# 使用Nginx作为生产服务器
FROM nginx:alpine

# 安装证书相关依赖
RUN apk add --no-cache ca-certificates

# 复制构建产物到Nginx的默认目录
COPY --from=build /app/dist /usr/share/nginx/html

# 复制Nginx配置文件
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 暴露80端口
EXPOSE 80

# 启动Nginx
CMD ["nginx", "-g", "daemon off;"]
