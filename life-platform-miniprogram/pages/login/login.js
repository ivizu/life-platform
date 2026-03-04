const app = getApp();
const { userApi } = require('../../utils/api.js');

Page({
  data: {
    redirectUrl: '',
    step: 1, // 1: 微信登录, 2: 绑定手机号, 3: 设置头像昵称
    avatarUrl: '',
    nickName: '',
    phoneNumber: '',
    tempToken: '', // 临时token，用于后续完善信息
    userInfo: null
  },

  onLoad(options) {
    // 检查是否已登录
    const token = wx.getStorageSync('token');
    if (token) {
      wx.switchTab({ url: '/pages/index/index' });
      return;
    }
    
    // 保存跳转来源
    if (options.redirect) {
      this.setData({ redirectUrl: decodeURIComponent(options.redirect) });
    }
  },

  // ========== 第一步：微信一键登录 ==========
  async onWechatLogin() {
    wx.showLoading({ title: '登录中...' });
    
    try {
      // 获取微信登录code
      const loginRes = await new Promise((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject
        });
      });
      
      if (!loginRes.code) {
        throw new Error('获取登录信息失败');
      }
      
      console.log('【登录】获取到code:', loginRes.code);
      
      // 调用后端登录接口
      const res = await userApi.login(loginRes.code);
      
      console.log('【登录】后端响应:', res);
      
      if (res.code !== 200) {
        throw new Error(res.message || '登录失败');
      }
      
      const { token, userInfo, isAdmin, needPhone, needProfile } = res.data;
      
      // 保存token
      if (token) {
        app.setToken(token);
        this.setData({ tempToken: token, userInfo: userInfo || {} });
      }
      
      wx.hideLoading();
      
      // 判断是否需要完善信息
      if (needPhone) {
        // 需要绑定手机号
        console.log('【登录】需要绑定手机号');
        this.setData({ step: 2 });
      } else if (needProfile) {
        // 需要设置头像昵称
        console.log('【登录】需要设置头像昵称');
        this.setData({ step: 3 });
      } else {
        // 登录完成
        this.onLoginComplete(userInfo, isAdmin);
      }
      
    } catch (err) {
      wx.hideLoading();
      console.error('登录失败:', err);
      
      // 处理模拟器情况（code无效）
      if (err.message && err.message.includes('code')) {
        wx.showModal({
          title: '登录提示',
          content: '微信登录需要在真机调试或预览模式下使用。在模拟器中，code无效是正常的。您可以选择跳过登录继续体验。',
          showCancel: true,
          cancelText: '跳过登录',
          confirmText: '我知道了',
          success: (modalRes) => {
            if (!modalRes.confirm) {
              const mockToken = 'mock_token_for_testing';
              app.setToken(mockToken);
              app.globalData.userInfo = { nickname: '测试用户', avatar: '' };
              wx.switchTab({ url: '/pages/index/index' });
            }
          }
        });
      } else {
        wx.showToast({ title: err.message || '登录失败', icon: 'none' });
      }
    }
  },

  // ========== 第二步：绑定手机号 ==========
  onGetPhoneNumber(e) {
    console.log('手机号授权结果:', e.detail);
    if (e.detail.errMsg && e.detail.errMsg.includes('ok')) {
      // 获取到加密数据，发送到后端解密
      this.bindPhone(e.detail.encryptedData, e.detail.iv);
    } else {
      wx.showToast({ title: '请授权手机号以继续使用', icon: 'none' });
    }
  },

  // 绑定手机号
  async bindPhone(encryptedData, iv) {
    wx.showLoading({ title: '绑定中...' });
    
    try {
      const res = await userApi.bindPhone({ encryptedData, iv });
      
      console.log('【绑定手机号】后端响应:', res);
      
      if (res.code === 200) {
        wx.showToast({ title: '绑定成功', icon: 'success' });
        
        // 检查是否还需要设置头像
        if (res.data?.needProfile || !this.data.userInfo?.avatar) {
          this.setData({ step: 3, phoneNumber: res.data?.phone || '已绑定' });
        } else {
          // 登录完成
          this.onLoginComplete(res.data?.userInfo, res.data?.isAdmin);
        }
      } else {
        throw new Error(res.message || '绑定失败');
      }
    } catch (err) {
      wx.hideLoading();
      console.error('绑定手机号失败:', err);
      wx.showToast({ title: err.message || '绑定失败', icon: 'none' });
    }
  },

  // 跳过绑定手机号
  skipBindPhone() {
    wx.showModal({
      title: '提示',
      content: '不绑定手机号可能无法使用部分功能，确定跳过吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({ step: 3 });
        }
      }
    });
  },

  // ========== 第三步：设置头像和昵称 ==========
  onChooseAvatar(e) {
    const { avatarUrl } = e.detail;
    this.setData({ avatarUrl });
  },

  // 使用微信头像
  useWechatAvatar() {
    // 获取微信用户信息
    wx.getUserProfile({
      desc: '用于完善用户头像资料',
      success: (res) => {
        const { avatarUrl, nickName } = res.userInfo;
        this.setData({ 
          avatarUrl: avatarUrl,
          nickName: nickName || this.data.nickName
        });
      },
      fail: (err) => {
        console.error('获取微信用户信息失败:', err);
        wx.showToast({ title: '获取微信头像失败', icon: 'none' });
      }
    });
  },

  onInputNickName(e) {
    this.setData({ nickName: e.detail.value });
  },

  // 保存头像和昵称
  async saveProfile() {
    const { avatarUrl, nickName } = this.data;
    
    if (!avatarUrl && !nickName) {
      // 用户没有选择头像和昵称，直接完成登录
      this.onLoginComplete();
      return;
    }
    
    wx.showLoading({ title: '保存中...' });
    
    try {
      // 如果有头像，先上传
      let finalAvatarUrl = avatarUrl;
      if (avatarUrl && avatarUrl.startsWith('wxfile://')) {
        finalAvatarUrl = await this.uploadAvatar(avatarUrl);
      }
      
      // 更新用户信息
      const updateData = {};
      if (finalAvatarUrl) updateData.avatar = finalAvatarUrl;
      if (nickName) updateData.nickname = nickName;
      
      const res = await userApi.updateProfile(updateData);
      
      console.log('【更新资料】后端响应:', res);
      
      wx.hideLoading();
      
      if (res.code === 200) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        this.onLoginComplete(res.data?.userInfo, res.data?.isAdmin);
      } else {
        throw new Error(res.message || '保存失败');
      }
    } catch (err) {
      wx.hideLoading();
      console.error('保存资料失败:', err);
      wx.showToast({ title: err.message || '保存失败', icon: 'none' });
    }
  },

  // 跳过设置头像
  skipSetProfile() {
    this.onLoginComplete();
  },

  // 上传头像
  uploadAvatar(filePath) {
    return new Promise((resolve, reject) => {
      wx.uploadFile({
        url: 'https://api.ronsir.cn/api/users/upload-avatar',
        filePath: filePath,
        name: 'avatar',
        header: {
          'Authorization': `Bearer ${this.data.tempToken}`
        },
        success: (res) => {
          try {
            const data = JSON.parse(res.data);
            if (data.code === 200 && data.data?.url) {
              resolve(data.data.url);
            } else {
              reject(new Error(data.message || '上传失败'));
            }
          } catch (e) {
            reject(e);
          }
        },
        fail: reject
      });
    });
  },

  // ========== 登录完成 ==========
  onLoginComplete(userInfo, isAdmin) {
    // 更新全局数据
    app.globalData.userInfo = userInfo || this.data.userInfo || {};
    app.globalData.isAdmin = isAdmin || false;
    
    // 保存到本地存储
    wx.setStorageSync('userInfo', userInfo || this.data.userInfo || {});
    wx.setStorageSync('isAdmin', isAdmin || false);
    
    wx.showToast({ title: '登录成功', icon: 'success' });
    
    // 跳转到之前的页面或首页
    setTimeout(() => {
      const redirectUrl = this.data.redirectUrl;
      if (redirectUrl) {
        wx.navigateBack({ delta: 1 });
      } else {
        wx.switchTab({ url: '/pages/index/index' });
      }
    }, 1000);
  },

  // 显示用户协议
  showAgreement() {
    wx.showModal({
      title: '用户协议',
      content: '这里是用户协议内容...',
      showCancel: false
    });
  },

  // 显示隐私政策
  showPrivacy() {
    wx.showModal({
      title: '隐私政策',
      content: '这里是隐私政策内容...',
      showCancel: false
    });
  }
});
