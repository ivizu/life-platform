# 本地生活服务平台后端

## 技术栈

- Node.js + TypeScript
- Express
- MySQL2

## 安装

```bash
npm install
```

## 配置

复制 `.env.example` 为 `.env` 并填写配置：

```bash
cp .env.example .env
```

## 运行

开发模式：
```bash
npm run dev
```

生产模式：
```bash
npm run build
npm start
```

## API 接口

### 用户模块
- POST /api/users/login - 微信登录
- GET /api/users/profile - 获取用户信息
- PUT /api/users/profile - 更新用户信息
- POST /api/users/bind-phone - 绑定手机号

### 商家模块
- GET /api/merchants/categories - 获取分类
- GET /api/merchants - 获取商家列表
- GET /api/merchants/:id - 获取商家详情

### 商家管理模块
- GET /api/merchant-admin/check - 检查商家状态
- POST /api/merchant-admin/register - 商家入驻
- GET /api/merchant-admin/info - 获取商家信息
- GET /api/merchant-admin/merchants/:id - 获取商家详情
- PUT /api/merchant-admin/merchants/:id - 更新商家信息
- GET /api/merchant-admin/merchants/:id/services - 获取服务列表
- POST /api/merchant-admin/merchants/:id/services - 创建服务
- PUT /api/merchant-admin/merchants/:merchantId/services/:serviceId - 更新服务
- POST /api/merchant-admin/products/:id/toggle-status - 上下架服务

### 管理员模块
- GET /api/admin/dashboard - 仪表盘数据
- GET /api/admin/merchants/pending - 待审核商家列表
- GET /api/admin/merchants/approved - 已审核商家列表
- POST /api/admin/merchants/:id/audit - 审核商家
- PUT /api/admin/merchants/:id/status - 更新商家状态
- GET /api/admin/merchants/stats - 商家统计
- GET /api/admin/users - 用户列表
- GET /api/admin/users/stats - 用户统计

### 通用模块
- POST /api/common/upload - 文件上传
