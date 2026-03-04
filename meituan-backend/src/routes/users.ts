import { Router } from 'express';
import axios from 'axios';
import crypto from 'crypto';
import { queryOne, insert, update, now } from '../utils/db';

const router = Router();

const WECHAT_APPID = process.env.WECHAT_APPID || '';
const WECHAT_SECRET = process.env.WECHAT_SECRET || '';

const ADMIN_USER_IDS = ['umm8t7foo3mvt'];
const ADMIN_PHONES = ['18628986083'];
const ADMIN_OPENIDS = ['omPd61zYReLU0ZCv9X2uwAzIHLWE'];

function checkIsAdmin(user: any): boolean {
  if (!user) return false;
  return ADMIN_USER_IDS.includes(user.id) || 
         ADMIN_PHONES.includes(user.phone) ||
         ADMIN_OPENIDS.includes(user.openid);
}

function decryptWechatData(sessionKey: string, encryptedData: string, iv: string): any {
  try {
    const sessionKeyBuffer = Buffer.from(sessionKey, 'base64');
    const encryptedBuffer = Buffer.from(encryptedData, 'base64');
    const ivBuffer = Buffer.from(iv, 'base64');
    const decipher = crypto.createDecipheriv('aes-128-cbc', sessionKeyBuffer, ivBuffer);
    decipher.setAutoPadding(true);
    let decoded = decipher.update(encryptedBuffer);
    decoded = Buffer.concat([decoded, decipher.final()]);
    return JSON.parse(decoded.toString('utf8'));
  } catch (err) {
    console.error('解密失败:', err);
    return null;
  }
}

router.post('/login', async (req, res) => {
  try {
    const { code, phone, avatar, nickname, encrypted_data, iv } = req.body;

    if (!code) {
      return res.status(400).json({ code: 400, message: '缺少code参数' });
    }

    const wxUrl = `https://api.weixin.qq.com/sns/jscode2session`;
    const wxResponse = await axios.get(wxUrl, {
      params: {
        appid: WECHAT_APPID,
        secret: WECHAT_SECRET,
        js_code: code,
        grant_type: 'authorization_code'
      }
    });

    const { openid, session_key, unionid, errcode, errmsg } = wxResponse.data;

    if (errcode) {
      return res.status(400).json({ code: 400, message: `微信登录失败: ${errmsg || '未知错误'}` });
    }

    if (!openid) {
      return res.status(400).json({ code: 400, message: '微信登录失败: 未能获取openid' });
    }

    let user = await queryOne<any>('SELECT * FROM users WHERE openid = ?', [openid]);

    let userPhone = phone || null;
    if (encrypted_data && iv && session_key) {
      const decryptedData = decryptWechatData(session_key, encrypted_data, iv);
      if (decryptedData && decryptedData.phoneNumber) {
        userPhone = decryptedData.phoneNumber;
      }
    }

    const currentTime = now();

    if (!user) {
      const userId = 'u' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4);
      const newUser = {
        id: userId,
        openid: openid,
        unionid: unionid || null,
        nickname: nickname || '',
        avatar: avatar || '',
        phone: userPhone,
        session_key: session_key || null,
        created_at: currentTime,
        updated_at: currentTime
      };
      await insert('users', newUser);
      user = { id: userId, openid, unionid, nickname: nickname || '', avatar: avatar || '', phone: userPhone };
    } else {
      const updateData: any = { updated_at: currentTime };
      if (userPhone) updateData.phone = userPhone;
      if (avatar) updateData.avatar = avatar;
      if (nickname) updateData.nickname = nickname;
      if (session_key) updateData.session_key = session_key;
      await update('users', updateData, 'openid = ?', [openid]);
      if (userPhone) user.phone = userPhone;
      if (avatar) user.avatar = avatar;
      if (nickname) user.nickname = nickname;
    }

    const token = Buffer.from(`${user.id}:${Date.now()}`).toString('base64');
    const isAdmin = checkIsAdmin(user);
    const needPhone = !user.phone;
    const needProfile = !user.avatar && !user.nickname;

    return res.json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        isAdmin,
        needPhone,
        needProfile,
        userInfo: {
          id: user.id,
          openid: user.openid,
          nickName: user.nickname,
          avatar: user.avatar,
          phone: user.phone
        }
      }
    });
  } catch (error) {
    console.error('登录错误:', error);
    return res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

router.get('/profile', async (req, res) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }
    const user = await queryOne<any>('SELECT id, openid, nickname, avatar, phone, created_at FROM users WHERE id = ?', [userId]);
    if (!user) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }
    return res.json({
      code: 200,
      message: '获取成功',
      data: {
        id: user.id,
        openid: user.openid,
        nickName: user.nickname,
        avatar: user.avatar,
        phone: user.phone,
        createdAt: user.created_at
      }
    });
  } catch (error) {
    console.error('获取用户信息错误:', error);
    return res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

router.put('/profile', async (req, res) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }
    const { nickname, avatar, phone } = req.body;
    const updateData: any = { updated_at: now() };
    if (nickname !== undefined) updateData.nickname = nickname;
    if (avatar !== undefined) updateData.avatar = avatar;
    if (phone !== undefined) updateData.phone = phone;
    await update('users', updateData, 'id = ?', [userId]);
    const updatedUser = await queryOne<any>('SELECT id, openid, nickname, avatar, phone FROM users WHERE id = ?', [userId]);
    const isAdmin = checkIsAdmin(updatedUser);
    return res.json({
      code: 200,
      message: '更新成功',
      data: {
        isAdmin,
        userInfo: updatedUser ? {
          id: updatedUser.id,
          openid: updatedUser.openid,
          nickName: updatedUser.nickname,
          avatar: updatedUser.avatar,
          phone: updatedUser.phone
        } : null
      }
    });
  } catch (error) {
    console.error('更新用户信息错误:', error);
    return res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

router.post('/bind-phone', async (req, res) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ code: 401, message: '未提供认证令牌' });
    }
    const { phone, encryptedData, iv } = req.body;
    let userPhone = phone;
    if (encryptedData && iv) {
      const user = await queryOne<any>('SELECT session_key FROM users WHERE id = ?', [userId]);
      if (user && user.session_key) {
        const decryptedData = decryptWechatData(user.session_key, encryptedData, iv);
        if (decryptedData && decryptedData.phoneNumber) {
          userPhone = decryptedData.phoneNumber;
        }
      }
    }
    if (!userPhone) {
      return res.status(400).json({ code: 400, message: '缺少手机号' });
    }
    await update('users', { phone: userPhone, updated_at: now() }, 'id = ?', [userId]);
    const updatedUser = await queryOne<any>('SELECT id, openid, nickname, avatar, phone FROM users WHERE id = ?', [userId]);
    const needProfile = !updatedUser?.avatar && !updatedUser?.nickname;
    return res.json({
      code: 200,
      message: '绑定成功',
      data: {
        phone: userPhone,
        needProfile,
        userInfo: updatedUser ? {
          id: updatedUser.id,
          openid: updatedUser.openid,
          nickName: updatedUser.nickname,
          avatar: updatedUser.avatar,
          phone: updatedUser.phone
        } : null
      }
    });
  } catch (error) {
    console.error('绑定手机号错误:', error);
    return res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
});

export default router;
