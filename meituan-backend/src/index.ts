import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { authMiddleware } from './middleware/auth';
import { pool, query, insert, now } from './utils/db';

dotenv.config();

import usersRouter from './routes/users';
import merchantsRouter from './routes/merchants';
import ordersRouter from './routes/orders';
import cartRouter from './routes/cart';
import reviewsRouter from './routes/reviews';
import merchantAdminRouter from './routes/merchant-admin';
import adminRouter from './routes/admin';
import commonRouter from './routes/common';

const app = express();
const PORT = process.env.PORT || 3001;

export async function initDatabase(): Promise<void> {
  try {
    // 创建表
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(36) PRIMARY KEY,
        openid VARCHAR(100) NOT NULL UNIQUE,
        unionid VARCHAR(100) DEFAULT NULL,
        nickname VARCHAR(100) DEFAULT '',
        avatar VARCHAR(500) DEFAULT '',
        phone VARCHAR(20) DEFAULT NULL,
        session_key VARCHAR(100) DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_openid (openid)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS categories (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(50) NOT NULL,
        icon VARCHAR(50) DEFAULT '',
        sort INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS merchants (
        id VARCHAR(36) PRIMARY KEY,
        owner_id VARCHAR(36) DEFAULT NULL,
        name VARCHAR(100) DEFAULT '',
        store_name VARCHAR(100) DEFAULT '',
        logo VARCHAR(500) DEFAULT '',
        cover_image VARCHAR(500) DEFAULT '',
        category_id VARCHAR(36) DEFAULT NULL,
        rating DECIMAL(2,1) DEFAULT 5.0,
        distance DECIMAL(10,2) DEFAULT 0,
        monthly_sales INT DEFAULT 0,
        address VARCHAR(500) DEFAULT '',
        phone VARCHAR(20) DEFAULT '',
        business_hours VARCHAR(100) DEFAULT '09:00-22:00',
        description TEXT,
        latitude DECIMAL(10,8) DEFAULT NULL,
        longitude DECIMAL(11,8) DEFAULT NULL,
        status TINYINT DEFAULT 0,
        is_verified TINYINT DEFAULT 0,
        is_famous TINYINT DEFAULT 0,
        license_image VARCHAR(500) DEFAULT '',
        id_card_image VARCHAR(500) DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS products (
        id VARCHAR(36) PRIMARY KEY,
        merchant_id VARCHAR(36) NOT NULL,
        name VARCHAR(200) NOT NULL,
        description TEXT,
        image VARCHAR(500) DEFAULT '',
        price DECIMAL(10,2) NOT NULL DEFAULT 0,
        original_price DECIMAL(10,2) DEFAULT 0,
        sales INT DEFAULT 0,
        status TINYINT DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS orders (
        id VARCHAR(36) PRIMARY KEY,
        order_no VARCHAR(50) NOT NULL UNIQUE,
        user_id VARCHAR(36) NOT NULL,
        merchant_id VARCHAR(36) NOT NULL,
        product_id VARCHAR(36) NOT NULL,
        product_name VARCHAR(200) DEFAULT '',
        product_image VARCHAR(500) DEFAULT '',
        store_name VARCHAR(100) DEFAULT '',
        quantity INT DEFAULT 1,
        total_amount DECIMAL(10,2) DEFAULT 0,
        status TINYINT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        order_id VARCHAR(36) DEFAULT NULL,
        merchant_id VARCHAR(36) NOT NULL,
        product_id VARCHAR(36) NOT NULL,
        rating TINYINT DEFAULT 5,
        content TEXT,
        images TEXT,
        likes INT DEFAULT 0,
        comments INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS review_comments (
        id VARCHAR(36) PRIMARY KEY,
        review_id VARCHAR(36) NOT NULL,
        user_id VARCHAR(36) NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS member_cards (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        merchant_id VARCHAR(36) NOT NULL,
        balance DECIMAL(10,2) DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    console.log('数据库初始化完成');
  } catch (error) {
    console.error('数据库初始化失败:', error);
    throw error;
  }
}

export async function startServer(): Promise<void> {
  // 添加启动时间戳
  const formatTime = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const ms = String(now.getMilliseconds()).padStart(3, '0');
    return `[${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${ms}]`;
  };

  // 重写console.log添加时间戳
  const originalLog = console.log;
  const originalError = console.error;
  console.log = (...args: any[]) => {
    originalLog(formatTime(), ...args);
  };
  console.error = (...args: any[]) => {
    originalError(formatTime(), ...args);
  };

  await initDatabase();

  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use(authMiddleware);

  app.use('/api/users', usersRouter);
  app.use('/api/merchants', merchantsRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/cart', cartRouter);
  app.use('/api/reviews', reviewsRouter);
  app.use('/api/merchant-admin', merchantAdminRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/common', commonRouter);

  app.get('/api/health', (req, res) => {
    res.json({ code: 200, message: '服务正常运行', data: { status: 'ok' } });
  });

  app.use((req, res) => {
    res.status(404).json({ code: 404, message: `未找到路由: ${req.path}` });
  });

  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('服务器错误:', err);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  });

  app.listen(PORT, () => {
    console.log(`服务器运行在端口 ${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch(console.error);
}

export default app;
