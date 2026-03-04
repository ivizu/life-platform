import { Router } from 'express';
import { query, queryOne, insert, update, now } from '../utils/db';

const router = Router();

router.get('/check', async (req, res) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }
    const merchants = await query<any>('SELECT * FROM merchants WHERE owner_id = ? ORDER BY created_at DESC', [userId]);
    const isMerchant = merchants && merchants.length > 0;
    const activeMerchant = isMerchant ? merchants[0] : null;
    return res.json({
      code: 200,
      message: '获取成功',
      data: {
        isMerchant,
        merchant: activeMerchant ? {
          id: activeMerchant.id,
          name: activeMerchant.name || activeMerchant.store_name,
          status: activeMerchant.status,
          isVerified: activeMerchant.is_verified === 1,
          isFamous: activeMerchant.is_famous === 1
        } : null,
        merchants: merchants.map((m: any) => ({
          id: m.id,
          name: m.name || m.store_name,
          status: m.status,
          isVerified: m.is_verified === 1,
          isFamous: m.is_famous === 1,
          createdAt: m.created_at
        }))
      }
    });
  } catch (error) {
    console.error('检查商家状态错误:', error);
    return res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }
    const { name, storeName, categoryId, address, phone, businessHours, description, latitude, longitude, logo, licenseImage, idCardImage } = req.body;
    if (!name || !storeName || !categoryId || !address || !phone) {
      return res.status(400).json({ code: 400, message: '缺少必要信息' });
    }
    const merchantId = 'mer_' + Date.now().toString(36);
    await insert('merchants', {
      id: merchantId,
      owner_id: userId,
      name, store_name: storeName, category_id: categoryId, address, phone,
      business_hours: businessHours || '09:00-22:00',
      description: description || '',
      latitude: latitude || null,
      longitude: longitude || null,
      logo: logo || '',
      license_image: licenseImage || '',
      id_card_image: idCardImage || '',
      status: 0,
      is_verified: 0,
      is_famous: 0,
      rating: 5.0,
      created_at: now(),
      updated_at: now()
    });
    return res.json({ code: 200, message: '商家申请已提交，等待审核', data: { id: merchantId } });
  } catch (error) {
    console.error('商家注册错误:', error);
    return res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

router.get('/merchants/:id', async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }
    const merchant = await queryOne<any>('SELECT * FROM merchants WHERE id = ? AND owner_id = ?', [id, userId]);
    if (!merchant) {
      return res.status(404).json({ code: 404, message: '商家不存在' });
    }
    return res.json({
      code: 200,
      message: '获取成功',
      data: {
        id: merchant.id,
        name: merchant.name,
        storeName: merchant.store_name,
        logo: merchant.logo,
        coverImage: merchant.cover_image,
        categoryId: merchant.category_id,
        address: merchant.address,
        phone: merchant.phone,
        businessHours: merchant.business_hours,
        description: merchant.description,
        latitude: merchant.latitude,
        longitude: merchant.longitude,
        status: merchant.status
      }
    });
  } catch (error) {
    console.error('获取商家详情错误:', error);
    return res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

router.put('/merchants/:id', async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }
    const merchant = await queryOne<any>('SELECT * FROM merchants WHERE id = ? AND owner_id = ?', [id, userId]);
    if (!merchant) {
      return res.status(404).json({ code: 404, message: '商家不存在或无权限' });
    }
    const updateData: any = { updated_at: now() };
    const fields = ['name', 'storeName', 'categoryId', 'address', 'phone', 'businessHours', 'description', 'latitude', 'longitude', 'logo', 'coverImage'];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        const dbField = field.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
        updateData[dbField] = req.body[field];
      }
    }
    await update('merchants', updateData, 'id = ?', [id]);
    return res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    console.error('更新商家信息错误:', error);
    return res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

router.get('/merchants/:id/services', async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }
    const services = await query<any>('SELECT * FROM products WHERE merchant_id = ? ORDER BY created_at DESC', [id]);
    return res.json({
      code: 200,
      message: '获取成功',
      data: services.map((s: any) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        price: s.price,
        originalPrice: s.original_price,
        image: s.image,
        status: s.status,
        sales: s.sales || 0,
        createdAt: s.created_at
      }))
    });
  } catch (error) {
    console.error('获取服务列表错误:', error);
    return res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

router.post('/merchants/:id/services', async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    const { name, description, price, originalPrice, image } = req.body;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }
    if (!name || !price) {
      return res.status(400).json({ code: 400, message: '缺少必要信息' });
    }
    const serviceId = 'srv_' + Date.now().toString(36);
    await insert('products', {
      id: serviceId,
      merchant_id: id,
      name,
      description: description || '',
      price,
      original_price: originalPrice || price,
      image: image || '',
      status: 1,
      sales: 0,
      created_at: now(),
      updated_at: now()
    });
    return res.json({ code: 200, message: '创建成功', data: { id: serviceId } });
  } catch (error) {
    console.error('创建服务错误:', error);
    return res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

router.post('/products/:id/toggle-status', async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }
    const product = await queryOne<any>('SELECT p.*, m.owner_id FROM products p JOIN merchants m ON p.merchant_id = m.id WHERE p.id = ?', [id]);
    if (!product) {
      return res.status(404).json({ code: 404, message: '服务不存在' });
    }
    if (product.owner_id !== userId) {
      return res.status(403).json({ code: 403, message: '无权操作' });
    }
    const newStatus = product.status === 1 ? 0 : 1;
    await update('products', { status: newStatus, updated_at: now() }, 'id = ?', [id]);
    return res.json({ code: 200, message: newStatus === 1 ? '上架成功' : '下架成功', data: { status: newStatus } });
  } catch (error) {
    console.error('切换服务状态错误:', error);
    return res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

// 获取商家统计数据
router.get('/merchants/:id/stats', async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }
    
    // 验证商家所有权
    const merchant = await queryOne<any>('SELECT id FROM merchants WHERE id = ? AND owner_id = ?', [id, userId]);
    if (!merchant) {
      return res.status(404).json({ code: 404, message: '商家不存在或无权限' });
    }
    
    // 获取统计数据
    const orderStats = await queryOne<any>(
      `SELECT 
        COUNT(*) as order_count,
        SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN total_amount ELSE 0 END) as revenue_7d,
        SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN total_amount ELSE 0 END) as revenue_30d
      FROM orders WHERE merchant_id = ?`,
      [id]
    );
    
    const memberCount = await queryOne<any>(
      'SELECT COUNT(*) as count FROM member_cards WHERE merchant_id = ?',
      [id]
    );
    
    const employeeCount = await queryOne<any>(
      'SELECT COUNT(*) as count FROM merchant_employees WHERE merchant_id = ?',
      [id]
    );
    
    return res.json({
      code: 200,
      message: '获取成功',
      data: {
        orderCount: orderStats?.order_count || 0,
        revenue7d: orderStats?.revenue_7d || 0,
        revenue30d: orderStats?.revenue_30d || 0,
        memberCount: memberCount?.count || 0,
        employeeCount: employeeCount?.count || 0
      }
    });
  } catch (error) {
    console.error('获取商家统计数据错误:', error);
    return res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

export default router;
