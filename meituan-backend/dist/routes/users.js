"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const axios_1 = __importDefault(require("axios"));
const uuid_1 = require("uuid");
const crypto_1 = __importDefault(require("crypto"));
const db_1 = require("../utils/db");
const router = (0, express_1.Router)();
// 微信配置
const WECHAT_APPID = process.env.WECHAT_APPID || '';
const WECHAT_SECRET = process.env.WECHAT_SECRET || '';
console.log('【后端】微信配置:', { WECHAT_APPID: WECHAT_APPID ? '已配置' : '未配置', WECHAT_SECRET: WECHAT_SECRET ? '已配置' : '未配置' });
// 管理员配置
const ADMIN_USER_IDS = ['umm8t7foo3mvt'];
const ADMIN_PHONES = ['18628986083'];
const ADMIN_OPENIDS = ['omPd61zYReLU0ZCv9X2uwAzIHLWE'];
/**
 * 检查是否是管理员
 */
function checkIsAdmin(user) {
    if (!user)
        return false;
    const isAdmin = ADMIN_USER_IDS.includes(user.id) ||
        ADMIN_PHONES.includes(user.phone) ||
        ADMIN_OPENIDS.includes(user.openid);
    console.log('【后端管理员检查】用户ID:', user.id, '手机号:', user.phone, 'openid:', user.openid, '是否管理员:', isAdmin);
    return isAdmin;
}
/**
 * 解密微信加密数据
 * @param sessionKey 微信session_key
 * @param encryptedData 加密数据
 * @param iv 加密算法的初始向量
 */
function decryptWechatData(sessionKey, encryptedData, iv) {
    try {
        // base64 decode
        const sessionKeyBuffer = Buffer.from(sessionKey, 'base64');
        const encryptedBuffer = Buffer.from(encryptedData, 'base64');
        const ivBuffer = Buffer.from(iv, 'base64');
        // 解密
        const decipher = crypto_1.default.createDecipheriv('aes-128-cbc', sessionKeyBuffer, ivBuffer);
        decipher.setAutoPadding(true);
        let decoded = decipher.update(encryptedBuffer);
        decoded = Buffer.concat([decoded, decipher.final()]);
        // 解析JSON
        const data = JSON.parse(decoded.toString('utf8'));
        return data;
    }
    catch (err) {
        console.error('解密失败:', err);
        return null;
    }
}
/**
 * 微信小程序登录
 * POST /api/users/login
 */
router.post('/login', async (req, res) => {
    try {
        const { code, phone, avatar, nickname, encrypted_data, iv } = req.body;
        // ===== 后端调试输出 =====
        console.log('========== 后端登录调试信息 ==========');
        console.log('【后端接收】昵称:', nickname);
        console.log('【后端接收】头像URL:', avatar);
        console.log('【后端接收】code:', code);
        console.log('【后端接收】phone:', phone);
        console.log('【后端接收】encrypted_data:', encrypted_data ? '有数据' : '无数据');
        console.log('======================================');
        if (!code) {
            return res.status(400).json({
                code: 400,
                message: '缺少code参数'
            });
        }
        // 调用微信接口获取 openid 和 session_key
        const wxUrl = `https://api.weixin.qq.com/sns/jscode2session`;
        const wxResponse = await axios_1.default.get(wxUrl, {
            params: {
                appid: WECHAT_APPID,
                secret: WECHAT_SECRET,
                js_code: code,
                grant_type: 'authorization_code'
            }
        });
        const { openid, session_key, unionid, errcode, errmsg } = wxResponse.data;
        // 检查微信返回的错误
        if (errcode) {
            console.error('微信登录失败:', errcode, errmsg);
            return res.status(400).json({
                code: 400,
                message: `微信登录失败: ${errmsg || '未知错误'}`
            });
        }
        if (!openid) {
            return res.status(400).json({
                code: 400,
                message: '微信登录失败: 未能获取openid'
            });
        }
        // 查找用户是否存在
        let user = await (0, db_1.queryOne)('SELECT * FROM users WHERE openid = ?', [openid]);
        console.log('【后端】微信返回:', { openid: openid ? '有' : '无', session_key: session_key ? '有' : '无', unionid: unionid ? '有' : '无' });
        console.log('【后端】查询到的用户:', user);
        const currentTime = (0, db_1.now)();
        // 解密手机号
        let userPhone = phone || null;
        // 如果有加密数据，尝试解密手机号
        if (encrypted_data && iv && session_key) {
            console.log('【后端】开始解密手机号...');
            const decryptedData = decryptWechatData(session_key, encrypted_data, iv);
            console.log('【后端】解密结果:', decryptedData);
            if (decryptedData && decryptedData.phoneNumber) {
                userPhone = decryptedData.phoneNumber;
                console.log('【后端】解密成功，手机号:', userPhone);
            }
            else {
                console.log('【后端】解密失败或没有手机号');
            }
        }
        else {
            console.log('【后端】缺少解密参数:', { encrypted_data: !!encrypted_data, iv: !!iv, session_key: !!session_key });
        }
        if (!user) {
            // 创建新用户 - 使用较短的ID（16位）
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
            console.log('【后端】创建新用户:', newUser);
            await (0, db_1.insert)('users', newUser);
            user = {
                id: userId,
                openid,
                unionid,
                nickname: nickname || '',
                avatar: avatar || '',
                phone: userPhone
            };
        }
        else {
            // 更新用户信息（如果有新数据，每次都更新）
            const updateData = { updated_at: currentTime };
            if (userPhone)
                updateData.phone = userPhone;
            if (avatar)
                updateData.avatar = avatar;
            if (nickname)
                updateData.nickname = nickname;
            if (session_key)
                updateData.session_key = session_key;
            console.log('【后端】更新用户数据:', updateData);
            await (0, db_1.update)('users', updateData, 'openid = ?', [openid]);
            // 更新本地user对象
            if (userPhone)
                user.phone = userPhone;
            if (avatar)
                user.avatar = avatar;
            if (nickname)
                user.nickname = nickname;
        }
        // 生成 token (简化版，实际应该使用 JWT)
        const token = Buffer.from(`${user.id}:${Date.now()}`).toString('base64');
        // 检查是否是管理员
        const isAdmin = checkIsAdmin(user);
        console.log('【后端登录】用户ID:', user.id, '昵称:', user.nickname, '是否管理员:', isAdmin);
        // 判断是否需要绑定手机号和设置头像
        const needPhone = !user.phone;
        const needProfile = !user.avatar && !user.nickname;
        // 返回用户信息
        return res.json({
            code: 200,
            message: '登录成功',
            data: {
                token,
                isAdmin: isAdmin,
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
    }
    catch (error) {
        console.error('登录错误:', error);
        return res.status(500).json({
            code: 500,
            message: '服务器内部错误'
        });
    }
});
/**
 * 获取用户信息
 * GET /api/users/profile
 */
router.get('/profile', async (req, res) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({
                code: 401,
                message: '未提供认证令牌'
            });
        }
        const user = await (0, db_1.queryOne)('SELECT id, openid, nickname, avatar, phone, created_at FROM users WHERE id = ?', [userId]);
        if (!user) {
            return res.status(404).json({
                code: 404,
                message: '用户不存在'
            });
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
    }
    catch (error) {
        console.error('获取用户信息错误:', error);
        return res.status(500).json({
            code: 500,
            message: '服务器内部错误'
        });
    }
});
/**
 * 更新用户信息
 * PUT /api/users/profile
 */
router.put('/profile', async (req, res) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({
                code: 401,
                message: '未提供认证令牌'
            });
        }
        const { nickname, avatar, phone } = req.body;
        const updateData = {
            updated_at: (0, db_1.now)()
        };
        if (nickname !== undefined)
            updateData.nickname = nickname;
        if (avatar !== undefined)
            updateData.avatar = avatar;
        if (phone !== undefined)
            updateData.phone = phone;
        await (0, db_1.update)('users', updateData, 'id = ?', [userId]);
        // 获取更新后的用户信息
        const updatedUser = await (0, db_1.queryOne)('SELECT id, openid, nickname, avatar, phone FROM users WHERE id = ?', [userId]);
        // 检查是否是管理员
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
    }
    catch (error) {
        console.error('更新用户信息错误:', error);
        return res.status(500).json({
            code: 500,
            message: '服务器内部错误'
        });
    }
});
/**
 * 上传头像
 * POST /api/users/upload-avatar
 */
router.post('/upload-avatar', async (req, res) => {
    try {
        // 简化处理：接收base64图片数据或返回固定URL
        // 实际生产环境应该使用云存储或本地存储
        // 这里我们直接返回一个模拟的成功响应
        // 实际项目中应该使用 multer 等中间件处理文件上传
        return res.json({
            code: 200,
            message: '上传成功',
            data: {
                url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + Date.now()
            }
        });
    }
    catch (error) {
        console.error('上传头像错误:', error);
        return res.status(500).json({
            code: 500,
            message: '上传失败'
        });
    }
});
/**
 * 绑定手机号
 * POST /api/users/bind-phone
 */
router.post('/bind-phone', async (req, res) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({
                code: 401,
                message: '未提供认证令牌'
            });
        }
        const { phone, encryptedData, iv } = req.body;
        let userPhone = phone;
        // 如果有加密数据，尝试解密手机号
        if (encryptedData && iv) {
            // 获取用户的session_key
            const user = await (0, db_1.queryOne)('SELECT session_key FROM users WHERE id = ?', [userId]);
            if (user && user.session_key) {
                console.log('【后端】开始解密手机号...');
                const decryptedData = decryptWechatData(user.session_key, encryptedData, iv);
                console.log('【后端】解密结果:', decryptedData);
                if (decryptedData && decryptedData.phoneNumber) {
                    userPhone = decryptedData.phoneNumber;
                    console.log('【后端】解密成功，手机号:', userPhone);
                }
            }
        }
        if (!userPhone) {
            return res.status(400).json({
                code: 400,
                message: '缺少手机号'
            });
        }
        await (0, db_1.update)('users', { phone: userPhone, updated_at: (0, db_1.now)() }, 'id = ?', [userId]);
        // 获取更新后的用户信息
        const updatedUser = await (0, db_1.queryOne)('SELECT id, openid, nickname, avatar, phone FROM users WHERE id = ?', [userId]);
        // 检查是否还需要设置头像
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
    }
    catch (error) {
        console.error('绑定手机号错误:', error);
        return res.status(500).json({
            code: 500,
            message: '服务器内部错误'
        });
    }
});
/**
 * 获取地址列表
 * GET /api/users/addresses
 */
router.get('/addresses', async (req, res) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({
                code: 401,
                message: '未提供认证令牌'
            });
        }
        const addresses = await (0, db_1.query)('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC', [userId]);
        return res.json({
            code: 200,
            message: '获取成功',
            data: {
                list: addresses.map(addr => ({
                    id: addr.id,
                    name: addr.name,
                    phone: addr.phone,
                    address: addr.address,
                    detail: addr.detail,
                    isDefault: addr.is_default === 1
                }))
            }
        });
    }
    catch (error) {
        console.error('获取地址列表错误:', error);
        return res.status(500).json({
            code: 500,
            message: '服务器内部错误'
        });
    }
});
/**
 * 添加地址
 * POST /api/users/addresses
 */
router.post('/addresses', async (req, res) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({
                code: 401,
                message: '未提供认证令牌'
            });
        }
        const { name, phone, address, detail, isDefault } = req.body;
        const currentTime = (0, db_1.now)();
        // 如果设置为默认地址，先将其他地址设为非默认
        if (isDefault) {
            await (0, db_1.update)('addresses', { is_default: 0 }, 'user_id = ?', [userId]);
        }
        const addressId = (0, uuid_1.v4)();
        await (0, db_1.insert)('addresses', {
            id: addressId,
            user_id: userId,
            name,
            phone,
            address,
            detail,
            is_default: isDefault ? 1 : 0,
            created_at: currentTime,
            updated_at: currentTime
        });
        return res.json({
            code: 200,
            message: '添加成功',
            data: { id: addressId }
        });
    }
    catch (error) {
        console.error('添加地址错误:', error);
        return res.status(500).json({
            code: 500,
            message: '服务器内部错误'
        });
    }
});
/**
 * 更新地址
 * PUT /api/users/addresses/:id
 */
router.put('/addresses/:id', async (req, res) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({
                code: 401,
                message: '未提供认证令牌'
            });
        }
        const { id } = req.params;
        const { name, phone, address, detail, isDefault } = req.body;
        // 如果设置为默认地址，先将其他地址设为非默认
        if (isDefault) {
            await (0, db_1.update)('addresses', { is_default: 0 }, 'user_id = ?', [userId]);
        }
        const updateData = {
            updated_at: (0, db_1.now)()
        };
        if (name !== undefined)
            updateData.name = name;
        if (phone !== undefined)
            updateData.phone = phone;
        if (address !== undefined)
            updateData.address = address;
        if (detail !== undefined)
            updateData.detail = detail;
        if (isDefault !== undefined)
            updateData.is_default = isDefault ? 1 : 0;
        await (0, db_1.update)('addresses', updateData, 'id = ? AND user_id = ?', [id, userId]);
        return res.json({
            code: 200,
            message: '更新成功'
        });
    }
    catch (error) {
        console.error('更新地址错误:', error);
        return res.status(500).json({
            code: 500,
            message: '服务器内部错误'
        });
    }
});
/**
 * 删除地址
 * DELETE /api/users/addresses/:id
 */
router.delete('/addresses/:id', async (req, res) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({
                code: 401,
                message: '未提供认证令牌'
            });
        }
        const { id } = req.params;
        const { remove } = await Promise.resolve().then(() => __importStar(require('../utils/db')));
        await remove('addresses', 'id = ? AND user_id = ?', [id, userId]);
        return res.json({
            code: 200,
            message: '删除成功'
        });
    }
    catch (error) {
        console.error('删除地址错误:', error);
        return res.status(500).json({
            code: 500,
            message: '服务器内部错误'
        });
    }
});
/**
 * 设置默认地址
 * PUT /api/users/addresses/:id/default
 */
router.put('/addresses/:id/default', async (req, res) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({
                code: 401,
                message: '未提供认证令牌'
            });
        }
        const { id } = req.params;
        // 先将所有地址设为非默认
        await (0, db_1.update)('addresses', { is_default: 0 }, 'user_id = ?', [userId]);
        // 设置指定地址为默认
        await (0, db_1.update)('addresses', { is_default: 1, updated_at: (0, db_1.now)() }, 'id = ? AND user_id = ?', [id, userId]);
        return res.json({
            code: 200,
            message: '设置成功'
        });
    }
    catch (error) {
        console.error('设置默认地址错误:', error);
        return res.status(500).json({
            code: 500,
            message: '服务器内部错误'
        });
    }
});
/**
 * 获取用户会员卡列表
 * GET /api/users/member-cards
 */
router.get('/member-cards', async (req, res) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({
                code: 401,
                message: '未提供认证令牌'
            });
        }
        const memberCards = await (0, db_1.query)(`SELECT mc.*, m.name as merchant_name, m.store_name, m.logo as merchant_logo, 
              m.rating as merchant_rating, m.distance
       FROM member_cards mc 
       LEFT JOIN merchants m ON mc.merchant_id = m.id 
       WHERE mc.user_id = ? 
       ORDER BY mc.created_at DESC`, [userId]);
        return res.json({
            code: 200,
            message: '获取成功',
            data: {
                list: memberCards.map(card => ({
                    id: card.id,
                    merchantId: card.merchant_id,
                    merchantName: card.merchant_name || card.store_name,
                    merchantLogo: card.merchant_logo,
                    merchantRating: card.merchant_rating,
                    distance: card.distance,
                    balance: card.balance || 0,
                    totalRecharge: card.total_recharge || 0,
                    totalConsumption: card.total_consumption || 0,
                    memberLevel: card.member_level || '普通会员',
                    createdAt: card.created_at
                })),
                totalBalance: memberCards.reduce((sum, c) => sum + (c.balance || 0), 0),
                totalMonthly: memberCards.reduce((sum, c) => sum + (c.monthly_consumption || 0), 0)
            }
        });
    }
    catch (error) {
        console.error('获取会员卡列表错误:', error);
        return res.status(500).json({
            code: 500,
            message: '服务器内部错误'
        });
    }
});
/**
 * 开通会员卡
 * POST /api/users/member-cards
 */
router.post('/member-cards', async (req, res) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({
                code: 401,
                message: '未提供认证令牌'
            });
        }
        const { merchantId, initialAmount = 0 } = req.body;
        if (!merchantId) {
            return res.status(400).json({
                code: 400,
                message: '缺少商家ID'
            });
        }
        // 检查是否已开通
        const existingCard = await (0, db_1.queryOne)('SELECT * FROM member_cards WHERE user_id = ? AND merchant_id = ?', [userId, merchantId]);
        if (existingCard) {
            return res.status(400).json({
                code: 400,
                message: '已开通该商家的会员卡'
            });
        }
        const cardId = (0, uuid_1.v4)();
        const currentTime = (0, db_1.now)();
        await (0, db_1.insert)('member_cards', {
            id: cardId,
            user_id: userId,
            merchant_id: merchantId,
            balance: initialAmount,
            total_recharge: initialAmount,
            total_consumption: 0,
            monthly_consumption: 0,
            member_level: '普通会员',
            created_at: currentTime,
            updated_at: currentTime
        });
        return res.json({
            code: 200,
            message: '开卡成功',
            data: { id: cardId }
        });
    }
    catch (error) {
        console.error('开通会员卡错误:', error);
        return res.status(500).json({
            code: 500,
            message: '服务器内部错误'
        });
    }
});
/**
 * 会员卡充值
 * POST /api/users/member-cards/:id/recharge
 */
router.post('/member-cards/:id/recharge', async (req, res) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({
                code: 401,
                message: '未提供认证令牌'
            });
        }
        const { id } = req.params;
        const { amount } = req.body;
        if (!amount || amount <= 0) {
            return res.status(400).json({
                code: 400,
                message: '充值金额无效'
            });
        }
        const card = await (0, db_1.queryOne)('SELECT * FROM member_cards WHERE id = ? AND user_id = ?', [id, userId]);
        if (!card) {
            return res.status(404).json({
                code: 404,
                message: '会员卡不存在'
            });
        }
        const newBalance = (card.balance || 0) + amount;
        const newTotalRecharge = (card.total_recharge || 0) + amount;
        await (0, db_1.update)('member_cards', {
            balance: newBalance,
            total_recharge: newTotalRecharge,
            updated_at: (0, db_1.now)()
        }, 'id = ?', [id]);
        // 记录充值流水
        await (0, db_1.insert)('member_card_records', {
            id: (0, uuid_1.v4)(),
            card_id: id,
            user_id: userId,
            merchant_id: card.merchant_id,
            type: 'recharge',
            amount,
            balance_after: newBalance,
            created_at: (0, db_1.now)()
        });
        return res.json({
            code: 200,
            message: '充值成功',
            data: {
                balance: newBalance
            }
        });
    }
    catch (error) {
        console.error('充值错误:', error);
        return res.status(500).json({
            code: 500,
            message: '服务器内部错误'
        });
    }
});
exports.default = router;
//# sourceMappingURL=users.js.map