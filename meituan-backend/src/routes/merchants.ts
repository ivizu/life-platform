import { Router } from 'express';
import { query, queryOne } from '../utils/db';

const router = Router();

router.get('/categories', async (req, res) => {
  try {
    const categories = await query<any>('SELECT * FROM categories ORDER BY sort ASC');
    res.json({
      code: 200,
      message: '获取成功',
      data: categories.map(c => ({ id: c.id, name: c.name, icon: c.icon, sort: c.sort }))
    });
  } catch (error) {
    console.error('获取分类失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

router.get('/', async (req, res) => {
  try {
    const { categoryId, page = 1, pageSize = 20 } = req.query;
    const offset = (parseInt(page as string) - 1) * parseInt(pageSize as string);
    let sql = 'SELECT * FROM merchants WHERE status = 1';
    const params: any[] = [];
    if (categoryId) {
      sql += ' AND category_id = ?';
      params.push(categoryId);
    }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize as string), offset);
    const merchants = await query<any>(sql, params);
    res.json({
      code: 200,
      message: '获取成功',
      data: merchants.map(m => ({
        id: m.id,
        name: m.name,
        storeName: m.store_name,
        logo: m.logo,
        coverImage: m.cover_image,
        categoryId: m.category_id,
        rating: m.rating,
        distance: m.distance,
        monthlySales: m.monthly_sales,
        address: m.address,
        phone: m.phone,
        businessHours: m.business_hours,
        isFamous: m.is_famous === 1
      }))
    });
  } catch (error) {
    console.error('获取商家列表失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const merchant = await queryOne<any>('SELECT * FROM merchants WHERE id = ? AND status = 1', [id]);
    if (!merchant) {
      return res.status(404).json({ code: 404, message: '商家不存在' });
    }
    const products = await query<any>('SELECT * FROM products WHERE merchant_id = ? AND status = 1 ORDER BY created_at DESC', [id]);
    res.json({
      code: 200,
      message: '获取成功',
      data: {
        id: merchant.id,
        name: merchant.name,
        storeName: merchant.store_name,
        logo: merchant.logo,
        coverImage: merchant.cover_image,
        categoryId: merchant.category_id,
        rating: merchant.rating,
        distance: merchant.distance,
        monthlySales: merchant.monthly_sales,
        address: merchant.address,
        phone: merchant.phone,
        businessHours: merchant.business_hours,
        description: merchant.description,
        latitude: merchant.latitude,
        longitude: merchant.longitude,
        isFamous: merchant.is_famous === 1,
        products: products.map(p => ({
          id: p.id,
          name: p.name,
          description: p.description,
          price: p.price,
          originalPrice: p.original_price,
          image: p.image,
          sales: p.sales
        }))
      }
    });
  } catch (error) {
    console.error('获取商家详情失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

export default router;
