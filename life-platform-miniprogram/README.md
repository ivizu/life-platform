# 本地生活服务平台 - 微信小程序

## 项目简介

这是一个基于微信小程序开发的本地生活服务平台，对接后端API `https://api.ronsir.cn/api`。

## 功能模块

- **广场首页**：浏览商家评价、发现好店
- **会员卡**：管理各门店会员卡余额
- **订单**：查看和管理订单
- **核销**：扫码核销订单
- **个人中心**：用户信息、地址管理

## 目录结构

```
life-platform-miniprogram/
├── app.js              # 小程序入口
├── app.json            # 全局配置
├── app.wxss            # 全局样式
├── sitemap.json        # 站点地图
├── utils/
│   └── api.js          # API请求模块
├── pages/
│   ├── index/          # 广场首页
│   ├── card/           # 会员卡
│   ├── orders/         # 订单
│   ├── profile/        # 个人中心
│   ├── verify/         # 核销
│   ├── login/          # 登录
│   ├── store-detail/   # 门店详情
│   ├── service-detail/ # 服务详情
│   ├── order-detail/   # 订单详情
│   ├── recharge/       # 充值
│   ├── family/         # 家人管理
│   ├── merchant/       # 商家后台
│   └── address/        # 地址管理
└── images/             # 图片资源
```

## 使用说明

### 1. 导入项目

1. 下载本项目代码
2. 打开微信开发者工具
3. 选择"导入项目"
4. 选择本项目文件夹
5. 填写AppID（测试可使用测试号）

### 2. 配置说明

- 后端API地址：`https://api.ronsir.cn/api`
- 已在 `utils/api.js` 中配置

### 3. 登录说明

由于微信小程序登录需要真机环境获取有效的 `code`，在模拟器中登录会返回400错误（code无效）。

**解决方案**：
- 在模拟器中点击"跳过登录"可继续体验功能
- 在真机预览/调试模式下使用真实微信登录

### 4. 已知问题

1. **登录400错误**：模拟器中微信code无效，请在真机中测试
2. **图片加载失败**：部分外部图片源可能不稳定，已添加错误处理
3. **401未授权**：未登录时访问需要授权的接口会返回401，这是正常行为

## API接口文档

后端API文档地址：`https://api.ronsir.cn/api/docs`

### 主要接口

- `POST /users/login` - 微信小程序登录
- `GET /merchants/categories` - 获取商家分类
- `GET /merchants` - 获取商家列表
- `GET /orders` - 获取订单列表
- `GET /users/profile` - 获取用户信息

## 开发注意事项

### WXML限制

微信小程序WXML不支持复杂的JS表达式，如：
- ❌ `{{a || b}}`
- ❌ `{{a && b}}`
- ❌ `{{a + b}}`

**解决方案**：在JS中预处理数据，WXML只使用简单变量绑定

### Scroll-view

使用 `scroll-view` 时需要添加 `enable-flex` 属性以启用flex布局：
```xml
<scroll-view scroll-x enable-flex>...</scroll-view>
```

### 图片处理

所有图片已添加 `binderror` 事件处理加载失败情况。

## 更新日志

### 2024-03-02
- 修复登录接口错误处理
- 添加scroll-view enable-flex属性
- 添加图片错误处理
- 完善API错误提示

## 联系方式

如有问题请联系开发团队。
