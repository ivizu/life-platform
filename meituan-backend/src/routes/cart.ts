import { Router } from 'express';
import { query } from '../utils/db';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '请先登录' });
    }
    const cartItems = await query<any>(
      `SELECT c.*, p.name as product_name, p.image as product_image, p.price, m.name as merchant_name
       FROM cart c
       JOIN products p ON c.product_id = p.id
       JOIN merchants m ON c.merchant_id = m.id
       WHERE c.user_id = ?
       ORDER BY c.created_at DESC`,
      [userId]
    );
    res.json({
      code: 200,
      message: '获取成功',
      data: cartItems.map(item => ({
        id: item.id,
        productId: item.product_id,
        productName: item.product_name,
        productImage: item.product_image,
        price: item.price,
        quantity: item.quantity,
        selected: item.selected === 1,
        merchantId: item.merchant_id,
        merchantName: item.merchant_name
      }))
    });
  } catch (error) {
    console.error('获取购物车失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

export default router;
