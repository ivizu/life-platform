import { Router } from 'express';
import { query, queryOne } from '../utils/db';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '请先登录' });
    }
    const { status, page = 1, pageSize = 20 } = req.query;
    const offset = (parseInt(page as string) - 1) * parseInt(pageSize as string);
    let sql = 'SELECT * FROM orders WHERE user_id = ?';
    const params: any[] = [userId];
    if (status !== undefined && status !== '') {
      sql += ' AND status = ?';
      params.push(status);
    }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize as string), offset);
    const orders = await query<any>(sql, params);
    res.json({
      code: 200,
      message: '获取成功',
      data: orders.map(o => ({
        id: o.id,
        orderNo: o.order_no,
        productName: o.product_name,
        productImage: o.product_image,
        storeName: o.store_name,
        totalAmount: o.total_amount,
        status: o.status,
        createdAt: o.created_at,
        payTime: o.pay_time,
        useTime: o.use_time,
        reviewed: o.reviewed === 1
      }))
    });
  } catch (error) {
    console.error('获取订单列表失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const userId = (req as any).userId;
    const { id } = req.params;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '请先登录' });
    }
    const order = await queryOne<any>('SELECT * FROM orders WHERE id = ? AND user_id = ?', [id, userId]);
    if (!order) {
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }
    res.json({
      code: 200,
      message: '获取成功',
      data: {
        id: order.id,
        orderNo: order.order_no,
        productName: order.product_name,
        productImage: order.product_image,
        storeName: order.store_name,
        quantity: order.quantity,
        totalAmount: order.total_amount,
        status: order.status,
        paymentMethod: order.payment_method,
        payTime: order.pay_time,
        useTime: order.use_time,
        verifyCode: order.verify_code,
        remark: order.remark,
        reviewed: order.reviewed === 1,
        createdAt: order.created_at
      }
    });
  } catch (error) {
    console.error('获取订单详情失败:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

export default router;
