import { Router } from 'express';

const router = Router();

router.post('/upload', async (req, res) => {
  try {
    const filename = Date.now().toString(36) + '.png';
    const fileUrl = `https://picsum.photos/400?random=${Date.now()}`;
    return res.json({
      code: 200,
      message: '上传成功',
      data: { url: fileUrl, filename: filename }
    });
  } catch (error) {
    console.error('上传失败:', error);
    return res.status(500).json({ code: 500, message: '上传失败' });
  }
});

export default router;
