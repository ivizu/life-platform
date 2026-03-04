const { merchantAdminApi } = require('../../utils/api.js');

Page({
  data: {
    merchantList: [], // 所有商家列表
    currentMerchant: null, // 当前选中的商家
    isMerchant: false,
    merchantStatus: -1, // -1: 未查询, 0: 待审核, 1: 已通过, 2: 已拒绝, -2: 未入驻
    stats: {
      todayOrders: 0,
      todaySales: 0,
      totalOrders: 0,
      pendingOrders: 0,
      productCount: 0
    },
    loading: true
  },

  onLoad() {
    this.checkMerchantStatus();
  },

  onShow() {
    // 每次显示页面都刷新商家列表
    this.checkMerchantStatus();
    // 检查是否有员工邀请
    this.checkEmployeeInvites();
  },

  // 检查员工邀请
  async checkEmployeeInvites() {
    try {
      const res = await merchantAdminApi.getInvites();
      console.log('【商家工作台】检查员工邀请:', res);
      if (res.code === 200 && res.data && res.data.length > 0) {
        // 有邀请，跳转到邀请页面
        wx.navigateTo({
          url: '/pages/employee-invite/employee-invite'
        });
      }
    } catch (e) {
      console.log('检查员工邀请失败', e);
    }
  },

  onPullDownRefresh() {
    this.checkMerchantStatus().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  // 检查商家状态
  async checkMerchantStatus() {
    this.setData({ loading: true });
    
    try {
      const res = await merchantAdminApi.checkMerchantStatus();
      console.log('========== 商家工作台调试 ==========');
      console.log('【前端】API原始响应:', JSON.stringify(res, null, 2));
      console.log('【前端】res类型:', typeof res);
      console.log('【前端】res.code:', res.code);
      console.log('【前端】res.data:', JSON.stringify(res.data, null, 2));
      
      // API返回的是 { code: 200, message: "...", data: {...} }
      // request函数直接返回服务器响应的JSON
      const responseData = res.data || {};
      const { isMerchant, merchant, merchants } = responseData;
      
      console.log('【前端】解析后的responseData:', JSON.stringify(responseData, null, 2));
      console.log('【前端】isMerchant值:', isMerchant, '类型:', typeof isMerchant);
      console.log('【前端】responseData.keys:', Object.keys(responseData));
      
      console.log('【前端】isMerchant:', isMerchant);
      console.log('【前端】merchants数组:', merchants);
      console.log('【前端】merchants长度:', merchants?.length);

      if (!isMerchant || !merchants || merchants.length === 0) {
        console.log('【前端】未找到商家，显示未入驻状态');
        // 未入驻商家
        this.setData({
          merchantList: [],
          currentMerchant: null,
          isMerchant: false,
          merchantStatus: -2,
          loading: false
        });
        return;
      }

      console.log('【前端】找到', merchants.length, '个商家');
      merchants.forEach((m, i) => {
        console.log(`【前端】商家${i+1}:`, m.id, m.name, '状态:', m.status);
      });

      // 按距离排序（距离近的在前）
      const sortedMerchants = merchants.sort((a, b) => (a.distance || 9999) - (b.distance || 9999));
      
      // 已入驻 - 使用第一个商家作为当前商家
      const currentMerchant = merchant || sortedMerchants[0];
      
      this.setData({
        merchantList: sortedMerchants,
        currentMerchant: currentMerchant,
        isMerchant: true,
        merchantStatus: currentMerchant.status,
        loading: false
      });

      this.loadStats();
    } catch (e) {
      console.error('检查商家状态失败', e);
      // 出错时默认显示未入驻状态
      this.setData({
        merchantList: [],
        currentMerchant: null,
        isMerchant: false,
        merchantStatus: -2,
        loading: false
      });
    }
  },

  // 加载统计数据
  async loadStats() {
    if (!this.data.isMerchant || !this.data.currentMerchant) return;
    
    const merchantId = this.data.currentMerchant.id;
    if (!merchantId) {
      console.error('【商家工作台】没有商家ID，无法加载统计数据');
      return;
    }
    
    console.log('【商家工作台】加载统计数据，商家ID:', merchantId);
    
    try {
      const res = await merchantAdminApi.getMerchantStats(merchantId);
      console.log('【商家工作台】统计数据返回:', res);
      this.setData({
        stats: res.data || this.data.stats
      });
    } catch (e) {
      console.error('【商家工作台】加载统计数据失败', e);
    }
  },

  // 切换商家
  switchMerchant(e) {
    const index = e.currentTarget.dataset.index;
    const merchant = this.data.merchantList[index];
    
    this.setData({
      currentMerchant: merchant,
      merchantStatus: merchant.status
    });
    
    this.loadStats();
  },

  // 跳转到商家注册
  goToRegister() {
    wx.navigateTo({
      url: '/pages/merchant-register/merchant-register'
    });
  },

  // 跳转到店铺详情
  goToStoreDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/merchant-detail/merchant-detail?id=${id}`
    });
  },

  // 跳转到服务管理
  goToServices(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/merchant-products/merchant-products?merchantId=${id}`
    });
  },

  // 跳转到订单管理
  goToOrders(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/merchant-orders/merchant-orders?merchantId=${id}`
    });
  },

  // 跳转到核销
  goToVerify(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/merchant-verify/merchant-verify?merchantId=${id}`
    });
  },

  // 跳转到会员管理
  goToMembers(e) {
    const id = e.currentTarget.dataset.id;
    wx.showToast({ title: '会员管理功能开发中', icon: 'none' });
  },

  // 跳转到店铺设置
  goToSettings() {
    const merchantId = this.data.currentMerchant?.id;
    wx.navigateTo({
      url: `/pages/merchant-settings/merchant-settings${merchantId ? '?merchantId=' + merchantId : ''}`
    });
  },

  // 申请名店
  async applyFamous() {
    const { currentMerchant, isMerchant, merchantStatus } = this.data;

    if (!isMerchant) {
      wx.showToast({ title: '请先入驻商家', icon: 'none' });
      return;
    }

    if (merchantStatus === 0) {
      wx.showToast({ title: '审核中，请等待', icon: 'none' });
      return;
    }

    if (currentMerchant?.isFamous) {
      wx.showToast({ title: '您已经是名店', icon: 'none' });
      return;
    }

    wx.navigateTo({
      url: '/pages/merchant-apply-famous/merchant-apply-famous'
    });
  },

  // 分享
  onShareAppMessage() {
    const { currentMerchant, isMerchant } = this.data;
    
    // 未入驻或未审核通过，不允许分享
    if (!isMerchant || this.data.merchantStatus !== 1) {
      return {
        title: '商家工作台',
        path: '/pages/index/index'
      };
    }
    
    return {
      title: currentMerchant ? currentMerchant.name : '商家后台',
      path: '/pages/store-detail/store-detail?id=' + (currentMerchant ? currentMerchant.id : '')
    };
  }
});
