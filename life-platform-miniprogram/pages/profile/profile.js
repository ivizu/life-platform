const { userApi, merchantAdminApi, adminApi } = require('../../utils/api.js');
const app = getApp();

// 管理员配置
const ADMIN_USER_IDS = ['umm8t7foo3mvt'];
const ADMIN_PHONES = ['18628986083'];
const ADMIN_OPENIDS = ['omPd61zYReLU0ZCv9X2uwAzIHLWE'];

// 检查是否是管理员
function isAdmin(userInfo) {
  if (!userInfo) return false;
  return ADMIN_USER_IDS.includes(userInfo.id) || 
         ADMIN_PHONES.includes(userInfo.phone) ||
         ADMIN_OPENIDS.includes(userInfo.openid);
}

// 检查登录状态
function checkLogin() {
  const token = wx.getStorageSync('token');
  if (!token) {
    wx.navigateTo({
      url: '/pages/login/login'
    });
    return false;
  }
  return true;
}

Page({
  data: {
    userInfo: {},
    displayAvatar: '',
    displayName: '点击登录',
    hasPhone: false,
    displayPhone: '',
    isMerchant: false,
    isAdmin: false,
    isLoggedIn: false,
    stats: {
      coupons: 0
    }
  },

  onLoad() {
    console.log('========== 我的页面 onLoad ==========');
    this.loadUserInfo();
  },

  onShow() {
    console.log('========== 我的页面 onShow ==========');
    // TabBar页面切换时重新加载用户信息
    this.loadUserInfo();
  },

  // 点击头像/用户信息区域
  onAvatarTap() {
    const token = wx.getStorageSync('token');
    if (!token) {
      // 未登录，跳转到登录页
      wx.navigateTo({
        url: '/pages/login/login'
      });
    }
    // 已登录不做处理，可以后续扩展为编辑个人信息
  },

  async loadUserInfo() {
    const token = wx.getStorageSync('token');
    if (!token) {
      this.setData({
        userInfo: {},
        displayAvatar: '',
        displayName: '点击登录',
        hasPhone: false,
        displayPhone: '',
        isMerchant: false,
        isAdmin: false,
        isLoggedIn: false
      });
      return;
    }

    try {
      // 从服务器获取最新信息
      console.log('========== 我的页面调试 ==========');
      console.log('【前端】开始获取用户信息...');
      
      const res = await userApi.getProfile();
      console.log('【前端】API原始响应:', JSON.stringify(res, null, 2));
      
      // api.js 返回的是 res.data，结构是 { code, message, data }
      const userInfo = res.data || {};
      console.log('【前端】解析的用户信息:', JSON.stringify(userInfo, null, 2));
      
      // 保存到全局和本地
      app.globalData.userInfo = userInfo;
      wx.setStorageSync('userInfo', userInfo);

      // 预处理显示数据 - 优先使用nickName，兼容nickname
      let displayName = '用户';
      if (userInfo.nickName && userInfo.nickName.trim()) {
        displayName = userInfo.nickName;
      } else if (userInfo.nickname && userInfo.nickname.trim()) {
        displayName = userInfo.nickname;
      }
      
      const displayAvatar = userInfo.avatar || '';
      const hasPhone = !!(userInfo.phone && userInfo.phone.trim());
      const displayPhone = userInfo.phone || '';
      const isAdminUser = isAdmin(userInfo);

      console.log('【前端】nickName值:', JSON.stringify(userInfo.nickName));
      console.log('【前端】nickname值:', JSON.stringify(userInfo.nickname));
      console.log('【前端】openid值:', JSON.stringify(userInfo.openid));
      console.log('【前端】phone值:', JSON.stringify(userInfo.phone));
      console.log('【前端】最终显示名称:', displayName);
      console.log('【前端】isAdmin判断结果:', isAdminUser);
      console.log('【前端】显示头像:', displayAvatar);
      console.log('==================================');

      this.setData({
        userInfo,
        displayAvatar,
        displayName,
        hasPhone,
        displayPhone,
        isMerchant: userInfo.isMerchant || false,
        isAdmin: isAdminUser,
        isLoggedIn: true,
        stats: {
          coupons: userInfo.couponCount || 0
        }
      });
    } catch (e) {
      console.error('获取用户信息失败', e);
      // 如果获取失败，使用本地存储的数据
      const localUserInfo = wx.getStorageSync('userInfo') || {};
      console.log('【前端】使用本地存储的用户信息:', localUserInfo);
      if (localUserInfo.id) {
        let displayName = '用户';
        if (localUserInfo.nickName && localUserInfo.nickName.trim()) {
          displayName = localUserInfo.nickName;
        } else if (localUserInfo.nickname && localUserInfo.nickname.trim()) {
          displayName = localUserInfo.nickname;
        }
        
        this.setData({
          userInfo: localUserInfo,
          displayAvatar: localUserInfo.avatar || '',
          displayName: displayName,
          hasPhone: !!(localUserInfo.phone && localUserInfo.phone.trim()),
          displayPhone: localUserInfo.phone || '',
          isAdmin: isAdmin(localUserInfo),
          isLoggedIn: true
        });
      }
    }
  },

  // 跳转到家人
  goToFamily() {
    wx.navigateTo({
      url: '/pages/family/family'
    });
  },

  // 跳转到地址
  goToAddress() {
    wx.navigateTo({
      url: '/pages/address/address'
    });
  },

  // 跳转到商家后台 - 所有用户都能进入
  goToMerchant() {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.navigateTo({
        url: '/pages/login/login'
      });
      return;
    }

    // 直接跳转到商家工作台，不检查入驻状态
    // 商家工作台内部会处理未入驻/未审核的情况
    wx.navigateTo({
      url: '/pages/merchant-home/merchant-home'
    });
  },

  // 跳转到管理员后台
  goToAdmin() {
    if (!this.data.isAdmin) {
      wx.showToast({ title: '无权访问', icon: 'none' });
      return;
    }
    wx.navigateTo({
      url: '/pages/admin-home/admin-home'
    });
  },

  // 联系客服
  contactService() {
    wx.openCustomerServiceChat({
      extInfo: { url: '' },
      corpId: '',
      success(res) {}
    });
  },

  // 退出登录
  logout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.clearToken();
          this.setData({
            userInfo: {},
            displayAvatar: '',
            displayName: '点击登录',
            hasPhone: false,
            displayPhone: '',
            isMerchant: false,
            isAdmin: false
          });
          wx.showToast({ title: '已退出登录', icon: 'success' });
        }
      }
    });
  },

  // 头像加载失败
  avatarError(e) {
    console.log('头像加载失败', e);
    this.setData({
      displayAvatar: ''
    });
  },

  // 修改头像
  changeAvatar() {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        this.uploadAndUpdateAvatar(tempFilePath);
      }
    });
  },

  // 上传并更新头像
  async uploadAndUpdateAvatar(filePath) {
    wx.showLoading({ title: '上传中...' });
    
    try {
      // 上传头像到服务器
      const uploadRes = await this.uploadFile(filePath, 'avatar');
      const avatarUrl = uploadRes.url;
      
      // 更新用户信息
      await this.updateUserInfo({ avatar: avatarUrl });
      
      wx.hideLoading();
      wx.showToast({ title: '头像更新成功', icon: 'success' });
      
      // 刷新用户信息
      this.loadUserInfo();
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: '更新失败', icon: 'none' });
      console.error('更新头像失败:', e);
    }
  },

  // 上传文件
  uploadFile(filePath, fieldName) {
    const app = getApp();
    const baseURL = app.globalData.baseURL || 'https://api.ronsir.cn';
    return new Promise((resolve, reject) => {
      wx.uploadFile({
        url: `${baseURL}/api/users/upload-avatar`,
        filePath: filePath,
        name: fieldName,
        header: {
          'Authorization': 'Bearer ' + wx.getStorageSync('token')
        },
        success: (res) => {
          try {
            const data = JSON.parse(res.data);
            if (data.code === 200) {
              resolve(data.data);
            } else {
              reject(new Error(data.message));
            }
          } catch (e) {
            reject(e);
          }
        },
        fail: reject
      });
    });
  },

  // 修改昵称
  editNickname() {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '修改昵称',
      editable: true,
      placeholderText: '请输入新昵称',
      success: async (res) => {
        if (res.confirm && res.content) {
          const newNickname = res.content.trim();
          if (newNickname.length > 20) {
            wx.showToast({ title: '昵称不能超过20个字符', icon: 'none' });
            return;
          }
          
          try {
            wx.showLoading({ title: '更新中...' });
            await this.updateUserInfo({ nickname: newNickname });
            wx.hideLoading();
            wx.showToast({ title: '昵称更新成功', icon: 'success' });
            this.loadUserInfo();
          } catch (e) {
            wx.hideLoading();
            wx.showToast({ title: '更新失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 更新用户信息
  async updateUserInfo(data) {
    const app = getApp();
    const baseURL = app.globalData.baseURL || 'https://api.ronsir.cn';
    return new Promise((resolve, reject) => {
      wx.request({
        url: `${baseURL}/api/users/profile`,
        method: 'PUT',
        header: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + wx.getStorageSync('token')
        },
        data: data,
        success: (res) => {
          if (res.data.code === 200) {
            resolve(res.data);
          } else {
            reject(new Error(res.data.message));
          }
        },
        fail: reject
      });
    });
  }
});
