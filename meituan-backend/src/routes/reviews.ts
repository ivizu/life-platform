import { Router } from 'express';
import { query, queryOne, insert, now } from '../utils/db';

const router = Router();

// 获取广场评价列表
router.get('/square', async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query;
    const offset = (parseInt(page as string) - 1) * parseInt(pageSize as string);

    const reviews = await query<any>(
      `SELECT r.*, u.nickname, u.avatar, m.name as merchant_name, m.logo as merchant_logo, m.rating as merchant_rating, m.distance, m.monthly_sales
       FROM reviews r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN merchants m ON r.merchant_id = m.id
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [parseInt(pageSize as string), offset]
    );

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        list: reviews.map(r => ({
          id: r.id,
          user: r.nickname || '匿名用户',
          avatar: r.avatar || '/images/default-avatar.png',
          rating: r.rating || 5,
          content: r.content || '',
          images: r.images ? JSON.parse(r.images) : [],
          likes: r.likes || 0,
          comments: r.comments || 0,
          createdAt: r.created_at,
          store: {
            id: r.merchant_id,
            name: r.merchant_name || '未知门店',
            logo: r.merchant_logo || '',
            rating: r.merchant_rating || 5,
            distance: r.distance || 0,
            monthlySales: r.monthly_sales || 0
          }
        }))
      }
    });
  } catch (error) {
    console.error('获取评价列表失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

// 获取评价详情
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const review = await queryOne<any>(
      `SELECT r.*, u.nickname, u.avatar, m.name as merchant_name, m.logo as merchant_logo
       FROM reviews r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN merchants m ON r.merchant_id = m.id
       WHERE r.id = ?`,
      [id]
    );

    if (!review) {
      return res.status(404).json({
        code: 404,
        message: '评价不存在'
      });
    }

    const comments = await query<any>(
      `SELECT c.*, u.nickname, u.avatar
       FROM review_comments c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE c.review_id = ?
       ORDER BY c.created_at ASC`,
      [id]
    );

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        id: review.id,
        user: review.nickname || '匿名用户',
        avatar: review.avatar || '/images/default-avatar.png',
        rating: review.rating || 5,
        content: review.content || '',
        images: review.images ? JSON.parse(review.images) : [],
        likes: review.likes || 0,
        comments: review.comments || 0,
        createdAt: review.created_at,
        store: {
          id: review.merchant_id,
          name: review.merchant_name || '未知门店',
          logo: review.merchant_logo || ''
        },
        commentList: comments.map(c => ({
          id: c.id,
          user: c.nickname || '匿名用户',
          avatar: c.avatar || '/images/default-avatar.png',
          content: c.content,
          createdAt: c.created_at
        }))
      }
    });
  } catch (error) {
    console.error('获取评价详情失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器内部错误'
    });
  }
});

export default router;
