import { Router } from 'express';
import { query, queryOne, update, now } from '../utils/db';

const router = Router();

// 管理员配置
const ADMIN_USER_IDS = ['umm8t7foo3mvt'];
const ADMIN_PHONES = ['18628986083'];
const ADMIN_OPENIDS = ['omPd61zYReLU0ZCv9X2uwAzIHLWE'];

/**
 * 检查是否是管理员
 */
function checkIsAdmin(user: any): boolean {
  if (!user) return false;
  return ADMIN_USER_IDS.includes(user.id) || 
         ADMIN_PHONES.includes(user.phone) ||
         ADMIN_OPENIDS.includes(user.openid);
}

/**
 * 管理员权限中间件
 */
async function requireAdmin(req: any, res: any, next: any) {
  const userId = req.userId;
  
  if (!userId) {
    return res.status(401).json({
      code: 401,
      message: '请先登录'
    });
  }

  const user = await queryOne<any>(
    'SELECT id, phone, openid FROM users WHERE id = ?',
    [userId]
  );

  if (!user || !checkIsAdmin(user)) {
    return res.status(403).json({
      code: 403,
      message: '无权访问'
    });
  }

  next();
}

/**
 * 获取仪表盘数据
 * GET /api/admin/dashboard
 */
router.get('/dashboard', requireAdmin, async (req, res) => {
  try {
    console.log('【后端-dashboard】开始查询仪表盘数据');
    
    // 用户总数
    const userCount = await queryOne<any>('SELECT COUNT(*) as count FROM users');
    
    // 商家总数
    const merchantCount = await queryOne<any>('SELECT COUNT(*) as count FROM merchants');
    
    // 待审核商家
    const pendingMerchantCount = await queryOne<any>(
      'SELECT COUNT(*) as count FROM merchants WHERE status = 0'
    );
    
    // 今日订单
    const todayOrderCount = await queryOne<any>(
      `SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) = CURDATE()`
    );

    console.log('【后端-dashboard】查询结果:', {
      userCount: userCount?.count || 0,
      merchantCount: merchantCount?.count || 0,
      pendingMerchantCount: pendingMerchantCount?.count || 0,
      todayOrderCount: todayOrderCount?.count || 0
    });

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        userCount: userCount?.count || 0,
        merchantCount: merchantCount?.count || 0,
        pendingMerchantCount: pendingMerchantCount?.count || 0,
        todayOrderCount: todayOrderCount?.count || 0
      }
    });
  } catch (error) {
    console.error('【后端-dashboard】获取失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * 获取商家详情
 * GET /api/admin/merchants/:id
 */
router.get('/merchants/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    console.log('【后端-商家详情】查询商家ID:', id);

    const merchant = await queryOne<any>(`
      SELECT m.*, c.name as category_name, u.nickname as owner_name, u.phone as owner_phone
      FROM merchants m
      LEFT JOIN categories c ON m.category_id = c.id
      LEFT JOIN users u ON m.owner_id = u.id
      WHERE m.id = ?
    `, [id]);

    if (!merchant) {
      return res.status(404).json({
        code: 404,
        message: '商家不存在'
      });
    }

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        id: merchant.id,
        name: merchant.name,
        storeName: merchant.store_name,
        logo: merchant.logo,
        categoryName: merchant.category_name,
        address: merchant.address,
        phone: merchant.phone,
        status: merchant.status,
        ownerName: merchant.owner_name,
        ownerPhone: merchant.owner_phone,
        licenseImage: merchant.license_image,
        idCardImage: merchant.id_card_image,
        createdAt: merchant.created_at
      }
    });
  } catch (error) {
    console.error('【后端-商家详情】获取失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * 获取待审核商家列表
 * GET /api/admin/merchants/pending
 */
router.get('/merchants/pending', requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const keyword = (req.query.keyword as string) || '';
    const offset = (page - 1) * pageSize;

    console.log('【后端-待审核商家】查询参数:', { page, pageSize, keyword });

    // 先查询所有商家的状态分布
    const statusDist = await query<any>(`SELECT status, COUNT(*) as count FROM merchants GROUP BY status`);
    console.log('【后端-待审核商家】商家状态分布:', statusDist);

    let sql = `
      SELECT m.*, c.name as category_name, u.nickname as owner_name, u.phone as owner_phone
      FROM merchants m
      LEFT JOIN categories c ON m.category_id = c.id
      LEFT JOIN users u ON m.owner_id = u.id
      WHERE m.status = 0
    `;
    const params: any[] = [];

    if (keyword) {
      sql += ` AND (m.name LIKE ? OR m.store_name LIKE ? OR m.address LIKE ?)`;
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    sql += ` ORDER BY m.created_at DESC LIMIT ? OFFSET ?`;
    params.push(pageSize, offset);

    console.log('【后端-待审核商家】SQL:', sql);
    console.log('【后端-待审核商家】参数:', params);

    const merchants = await query<any>(sql, params);
    console.log('【后端-待审核商家】查询结果数量:', merchants.length);

    // 获取总数
    let countSql = 'SELECT COUNT(*) as total FROM merchants WHERE status = 0';
    const countParams: any[] = [];
    if (keyword) {
      countSql += ` AND (name LIKE ? OR store_name LIKE ? OR address LIKE ?)`;
      countParams.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    const countResult = await queryOne<any>(countSql, countParams);
    console.log('【后端-待审核商家】总计:', countResult?.total);

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        list: merchants.map(m => ({
          id: m.id,
          name: m.name,
          storeName: m.store_name,
          logo: m.logo,
          categoryName: m.category_name,
          address: m.address,
          phone: m.phone,
          status: m.status,
          ownerName: m.owner_name,
          ownerPhone: m.owner_phone,
          licenseImage: m.license_image,
          idCardImage: m.id_card_image,
          createdAt: m.created_at
        })),
        total: countResult?.total || 0,
        page,
        pageSize
      }
    });
  } catch (error) {
    console.error('【后端-待审核商家】获取失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * 获取已审核商家列表
 * GET /api/admin/merchants/approved
 */
router.get('/merchants/approved', requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const keyword = (req.query.keyword as string) || '';
    const offset = (page - 1) * pageSize;

    console.log('【后端-已审核商家】查询参数:', { page, pageSize, keyword });

    let sql = `
      SELECT m.*, c.name as category_name, u.nickname as owner_name, u.phone as owner_phone,
             (SELECT COUNT(*) FROM member_cards WHERE merchant_id = m.id) as member_count,
             (SELECT COUNT(*) FROM orders WHERE merchant_id = m.id) as order_count
      FROM merchants m
      LEFT JOIN categories c ON m.category_id = c.id
      LEFT JOIN users u ON m.owner_id = u.id
      WHERE m.status IN (1, 2)
    `;
    const params: any[] = [];

    if (keyword) {
      sql += ` AND (m.name LIKE ? OR m.store_name LIKE ? OR m.address LIKE ?)`;
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    sql += ` ORDER BY m.created_at DESC LIMIT ? OFFSET ?`;
    params.push(pageSize, offset);

    const merchants = await query<any>(sql, params);

    // 获取总数
    let countSql = 'SELECT COUNT(*) as total FROM merchants WHERE status IN (1, 2)';
    const countParams: any[] = [];
    if (keyword) {
      countSql += ` AND (name LIKE ? OR store_name LIKE ? OR address LIKE ?)`;
      countParams.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    const countResult = await queryOne<any>(countSql, countParams);

    console.log('【后端-已审核商家】查询结果:', merchants.length, '条，总计:', countResult?.total);

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        list: merchants.map(m => ({
          id: m.id,
          name: m.name,
          storeName: m.store_name,
          logo: m.logo,
          categoryName: m.category_name,
          address: m.address,
          phone: m.phone,
          status: m.status,
          ownerName: m.owner_name,
          ownerPhone: m.owner_phone,
          memberCount: m.member_count || 0,
          orderCount: m.order_count || 0,
          createdAt: m.created_at
        })),
        total: countResult?.total || 0,
        page,
        pageSize
      }
    });
  } catch (error) {
    console.error('【后端-已审核商家】获取失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * 审核商家
 * POST /api/admin/merchants/:id/audit
 */
router.post('/merchants/:id/audit', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    console.log('【后端-审核商家】商家ID:', id, '状态:', status);

    if (status === undefined || ![1, 2].includes(parseInt(status))) {
      return res.status(400).json({
        code: 400,
        message: '无效的审核状态'
      });
    }

    await update(
      'merchants',
      {
        status: parseInt(status),
        updated_at: now()
      },
      'id = ?',
      [id]
    );

    res.json({
      code: 200,
      message: parseInt(status) === 1 ? '审核通过' : '审核驳回',
      data: { id, status: parseInt(status) }
    });
  } catch (error) {
    console.error('【后端-审核商家】失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * 更新商家状态（上线/下线）
 * PUT /api/admin/merchants/:id/status
 */
router.put('/merchants/:id/status', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({
        code: 400,
        message: '无效的状态'
      });
    }

    const dbStatus = status === 'active' ? 1 : 2;

    await update(
      'merchants',
      {
        status: dbStatus,
        updated_at: now()
      },
      'id = ?',
      [id]
    );

    res.json({
      code: 200,
      message: '更新成功',
      data: { id, status }
    });
  } catch (error) {
    console.error('【后端-更新商家状态】失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * 获取商家统计
 * GET /api/admin/merchants/stats
 */
router.get('/merchants/stats', requireAdmin, async (req, res) => {
  try {
    const total = await queryOne<any>('SELECT COUNT(*) as count FROM merchants');
    const active = await queryOne<any>('SELECT COUNT(*) as count FROM merchants WHERE status = 1');
    const inactive = await queryOne<any>('SELECT COUNT(*) as count FROM merchants WHERE status = 2');
    const pending = await queryOne<any>('SELECT COUNT(*) as count FROM merchants WHERE status = 0');

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        total: total?.count || 0,
        active: active?.count || 0,
        inactive: inactive?.count || 0,
        pending: pending?.count || 0
      }
    });
  } catch (error) {
    console.error('【后端-商家统计】失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * 获取用户列表
 * GET /api/admin/users
 */
router.get('/users', requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const keyword = (req.query.keyword as string) || '';
    const offset = (page - 1) * pageSize;

    let sql = `
      SELECT u.*, 
             (SELECT COUNT(*) FROM member_cards WHERE user_id = u.id) as card_count,
             (SELECT COUNT(*) FROM orders WHERE user_id = u.id) as order_count
      FROM users u
      WHERE 1=1
    `;
    const params: any[] = [];

    if (keyword) {
      sql += ` AND (u.nickname LIKE ? OR u.phone LIKE ?)`;
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    sql += ` ORDER BY u.created_at DESC LIMIT ? OFFSET ?`;
    params.push(pageSize, offset);

    const users = await query<any>(sql, params);

    // 获取总数
    let countSql = 'SELECT COUNT(*) as total FROM users';
    const countParams: any[] = [];
    if (keyword) {
      countSql += ` WHERE (nickname LIKE ? OR phone LIKE ?)`;
      countParams.push(`%${keyword}%`, `%${keyword}%`);
    }
    const countResult = await queryOne<any>(countSql, countParams);

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        list: users.map(u => ({
          id: u.id,
          nickname: u.nickname,
          avatar: u.avatar,
          phone: u.phone,
          cardCount: u.card_count || 0,
          orderCount: u.order_count || 0,
          createdAt: u.created_at
        })),
        total: countResult?.total || 0,
        page,
        pageSize
      }
    });
  } catch (error) {
    console.error('【后端-用户列表】失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

/**
 * 获取用户统计
 * GET /api/admin/users/stats
 */
router.get('/users/stats', requireAdmin, async (req, res) => {
  try {
    const total = await queryOne<any>('SELECT COUNT(*) as count FROM users');
    const today = await queryOne<any>(
      `SELECT COUNT(*) as count FROM users WHERE DATE(created_at) = CURDATE()`
    );
    const week = await queryOne<any>(
      `SELECT COUNT(*) as count FROM users WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`
    );

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        total: total?.count || 0,
        today: today?.count || 0,
        week: week?.count || 0
      }
    });
  } catch (error) {
    console.error('【后端-用户统计】失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

export default router;
