-- 本地生活服务平台数据库初始化脚本

-- 创建数据库
CREATE DATABASE IF NOT EXISTS meituan_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE meituan_db;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    openid VARCHAR(100) NOT NULL UNIQUE COMMENT '微信openid',
    unionid VARCHAR(100) DEFAULT NULL COMMENT '微信unionid',
    nickname VARCHAR(100) DEFAULT '' COMMENT '昵称',
    avatar VARCHAR(500) DEFAULT '' COMMENT '头像URL',
    phone VARCHAR(20) DEFAULT NULL COMMENT '手机号',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_openid (openid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- 商家分类表
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(50) NOT NULL COMMENT '分类名称',
    icon VARCHAR(50) DEFAULT '' COMMENT '分类图标',
    sort INT DEFAULT 0 COMMENT '排序',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商家分类表';

-- 商家表
CREATE TABLE IF NOT EXISTS merchants (
    id VARCHAR(36) PRIMARY KEY,
    owner_id VARCHAR(36) DEFAULT NULL COMMENT '店主用户ID',
    name VARCHAR(100) DEFAULT '' COMMENT '商家名称',
    store_name VARCHAR(100) DEFAULT '' COMMENT '门店名称',
    logo VARCHAR(500) DEFAULT '' COMMENT 'Logo',
    cover_image VARCHAR(500) DEFAULT '' COMMENT '封面图',
    category_id VARCHAR(36) DEFAULT NULL COMMENT '分类ID',
    rating DECIMAL(2,1) DEFAULT 5.0 COMMENT '评分',
    score DECIMAL(2,1) DEFAULT 5.0 COMMENT '评分',
    distance DECIMAL(10,2) DEFAULT 0 COMMENT '距离(km)',
    monthly_sales INT DEFAULT 0 COMMENT '月销量',
    address VARCHAR(500) DEFAULT '' COMMENT '地址',
    detail_address VARCHAR(500) DEFAULT '' COMMENT '详细地址',
    phone VARCHAR(20) DEFAULT '' COMMENT '电话',
    contact_phone VARCHAR(20) DEFAULT '' COMMENT '联系电话',
    business_hours VARCHAR(100) DEFAULT '09:00-22:00' COMMENT '营业时间',
    description TEXT COMMENT '商家描述',
    latitude DECIMAL(10,8) DEFAULT NULL COMMENT '纬度',
    longitude DECIMAL(11,8) DEFAULT NULL COMMENT '经度',
    status TINYINT DEFAULT 0 COMMENT '状态: 0-待审核, 1-已通过, 2-已拒绝',
    is_verified TINYINT DEFAULT 0 COMMENT '是否认证: 0-否, 1-是',
    is_famous TINYINT DEFAULT 0 COMMENT '是否名店: 0-否, 1-是',
    license_image VARCHAR(500) DEFAULT '' COMMENT '营业执照图片',
    id_card_image VARCHAR(500) DEFAULT '' COMMENT '身份证图片',
    share_status VARCHAR(20) DEFAULT '私享' COMMENT '共享状态',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_category (category_id),
    INDEX idx_owner (owner_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商家表';

-- 商家图片表
CREATE TABLE IF NOT EXISTS merchant_images (
    id VARCHAR(36) PRIMARY KEY,
    merchant_id VARCHAR(36) NOT NULL COMMENT '商家ID',
    image_url VARCHAR(500) NOT NULL COMMENT '图片URL',
    sort INT DEFAULT 0 COMMENT '排序',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_merchant (merchant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商家图片表';

-- 商品表
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(36) PRIMARY KEY,
    merchant_id VARCHAR(36) NOT NULL COMMENT '商家ID',
    name VARCHAR(200) NOT NULL COMMENT '商品名称',
    description TEXT COMMENT '商品描述',
    image VARCHAR(500) DEFAULT '' COMMENT '商品图片',
    cover_image VARCHAR(500) DEFAULT '' COMMENT '封面图',
    price DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT '价格',
    original_price DECIMAL(10,2) DEFAULT 0 COMMENT '原价',
    sales INT DEFAULT 0 COMMENT '销量',
    sold_count INT DEFAULT 0 COMMENT '已售数量',
    stock INT DEFAULT 0 COMMENT '库存',
    status TINYINT DEFAULT 1 COMMENT '状态: 0-下架, 1-上架',
    sort INT DEFAULT 0 COMMENT '排序',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_merchant (merchant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商品表';

-- 购物车表
CREATE TABLE IF NOT EXISTS cart (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL COMMENT '用户ID',
    merchant_id VARCHAR(36) NOT NULL COMMENT '商家ID',
    product_id VARCHAR(36) NOT NULL COMMENT '商品ID',
    quantity INT DEFAULT 1 COMMENT '数量',
    selected TINYINT DEFAULT 1 COMMENT '是否选中: 0-否, 1-是',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    UNIQUE KEY uk_user_product (user_id, merchant_id, product_id),
    INDEX idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='购物车表';

-- 订单表
CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(36) PRIMARY KEY,
    order_no VARCHAR(50) NOT NULL UNIQUE COMMENT '订单编号',
    user_id VARCHAR(36) NOT NULL COMMENT '用户ID',
    merchant_id VARCHAR(36) NOT NULL COMMENT '商家ID',
    product_id VARCHAR(36) NOT NULL COMMENT '商品ID',
    product_name VARCHAR(200) DEFAULT '' COMMENT '商品名称',
    product_image VARCHAR(500) DEFAULT '' COMMENT '商品图片',
    store_name VARCHAR(100) DEFAULT '' COMMENT '门店名称',
    quantity INT DEFAULT 1 COMMENT '数量',
    total_amount DECIMAL(10,2) DEFAULT 0 COMMENT '订单金额',
    status TINYINT DEFAULT 0 COMMENT '状态: 0-待付款, 1-待使用, 2-已使用, 3-已完成, 4-已评价, 5-已取消, 6-已退款',
    payment_method VARCHAR(20) DEFAULT '' COMMENT '支付方式',
    pay_time DATETIME DEFAULT NULL COMMENT '支付时间',
    use_time DATETIME DEFAULT NULL COMMENT '使用时间',
    review_time DATETIME DEFAULT NULL COMMENT '评价时间',
    reviewed TINYINT DEFAULT 0 COMMENT '是否评价: 0-否, 1-是',
    verify_code VARCHAR(20) DEFAULT '' COMMENT '核销码',
    remark VARCHAR(500) DEFAULT '' COMMENT '备注',
    cancel_reason VARCHAR(500) DEFAULT '' COMMENT '取消原因',
    cancel_time DATETIME DEFAULT NULL COMMENT '取消时间',
    from_user_id VARCHAR(36) DEFAULT NULL COMMENT '赠送来源用户ID',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_user (user_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='订单表';

-- 评价表
CREATE TABLE IF NOT EXISTS reviews (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL COMMENT '用户ID',
    order_id VARCHAR(36) DEFAULT NULL COMMENT '订单ID',
    merchant_id VARCHAR(36) NOT NULL COMMENT '商家ID',
    product_id VARCHAR(36) NOT NULL COMMENT '商品ID',
    rating TINYINT DEFAULT 5 COMMENT '评分: 1-5',
    content TEXT COMMENT '评价内容',
    images TEXT COMMENT '评价图片(JSON数组)',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_merchant (merchant_id),
    INDEX idx_product (product_id),
    INDEX idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评价表';

-- 地址表
CREATE TABLE IF NOT EXISTS addresses (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL COMMENT '用户ID',
    name VARCHAR(100) DEFAULT '' COMMENT '收货人姓名',
    phone VARCHAR(20) DEFAULT '' COMMENT '收货人电话',
    address VARCHAR(500) DEFAULT '' COMMENT '地址',
    detail VARCHAR(500) DEFAULT '' COMMENT '详细地址',
    is_default TINYINT DEFAULT 0 COMMENT '是否默认: 0-否, 1-是',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='地址表';

-- 插入默认分类数据
INSERT INTO categories (id, name, icon, sort) VALUES
('cat_001', '美食', '🍔', 1),
('cat_002', '快餐便当', '🍱', 2),
('cat_003', '特色菜系', '🥘', 3),
('cat_004', '小吃炸串', '🍢', 4),
('cat_005', '甜点饮品', '🧋', 5),
('cat_006', '超市便利', '🏪', 6),
('cat_007', '水果生鲜', '🍎', 7),
('cat_008', '送药上门', '💊', 8)
ON DUPLICATE KEY UPDATE name = VALUES(name), icon = VALUES(icon), sort = VALUES(sort);

-- 预设商家数据已删除，所有商家需通过入驻申请流程创建
-- 商家注册时会自动设置 status=0(待审核), owner_id=用户ID

-- 插入测试商品数据
INSERT INTO products (id, merchant_id, name, description, image, price, original_price, sales, stock) VALUES
('pro_001', 'mer_001', '招牌套餐A', '本店招牌，包含主菜+配菜+汤', 'https://picsum.photos/200?random=10', 68.00, 88.00, 234, 100),
('pro_002', 'mer_001', '招牌套餐B', '豪华套餐，包含主菜+配菜+汤+饮料', 'https://picsum.photos/200?random=11', 98.00, 128.00, 156, 80),
('pro_003', 'mer_002', '拿铁咖啡', '经典拿铁，香浓顺滑', 'https://picsum.photos/200?random=12', 28.00, 35.00, 567, 200),
('pro_004', 'mer_002', '美式咖啡', '纯正美式，提神醒脑', 'https://picsum.photos/200?random=13', 22.00, 28.00, 432, 200),
('pro_005', 'mer_003', '单次健身卡', '单次入场，不限时长', 'https://picsum.photos/200?random=14', 68.00, 88.00, 123, 999),
('pro_006', 'mer_003', '月卡', '30天不限次入场', 'https://picsum.photos/200?random=15', 688.00, 888.00, 45, 999)
ON DUPLICATE KEY UPDATE name = VALUES(name), price = VALUES(price);
