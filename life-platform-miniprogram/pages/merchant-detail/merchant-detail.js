const app = getApp();
const { merchantAdminApi } = require('../../utils/api.js');

Page({
  data: {
    merchantId: '',
    merchant: {},
    stats: {
      revenue7d: 0,
      revenue30d: 0,
      memberCount: 0,
      employeeCount: 0,
      orderCount: 0
    }
  },

  onLoad(options) {
    const { id } = options;
    if (!id) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ merchantId: id });
    this.loadMerchantDetail();
    this.loadStats();
  },

  onPullDownRefresh() {
    this.loadMerchantDetail();
    this.loadStats();
    wx.stopPullDownRefresh();
  },

  // 加载店铺详情
  async loadMerchantDetail() {
    try {
      const res = await merchantAdminApi.getMerchantDetail(this.data.merchantId);
      if (res.code === 200) {
        this.setData({ merchant: res.data });
      }
    } catch (e) {
      console.error('加载店铺详情失败', e);
    }
  },

  // 加载统计数据
  async loadStats() {
    try {
      const res = await merchantAdminApi.getMerchantStats(this.data.merchantId);
      if (res.code === 200) {
        this.setData({ stats: res.data });
      }
    } catch (e) {
      console.error('加载统计数据失败', e);
    }
  },

  // 跳转到服务管理
  goToServices() {
    wx.navigateTo({
      url: `/pages/merchant-services/merchant-services?merchantId=${this.data.merchantId}`
    });
  },

  // 跳转到员工管理
  goToEmployees() {
    wx.navigateTo({
      url: `/pages/merchant-employees/merchant-employees?merchantId=${this.data.merchantId}`
    });
  },

  // 跳转到会员管理
  goToMembers() {
    wx.navigateTo({
      url: `/pages/merchant-members/merchant-members?merchantId=${this.data.merchantId}`
    });
  },

  // 跳转到数据统计
  goToStatistics() {
    wx.navigateTo({
      url: `/pages/merchant-statistics/merchant-statistics?merchantId=${this.data.merchantId}`
    });
  },

  // 跳转到财务管理
  goToFinance() {
    wx.navigateTo({
      url: `/pages/merchant-finance/merchant-finance?merchantId=${this.data.merchantId}`
    });
  },

  // 跳转到操作日志
  goToLogs() {
    wx.navigateTo({
      url: `/pages/merchant-logs/merchant-logs?merchantId=${this.data.merchantId}`
    });
  },

  // 跳转到核销
  goToVerify() {
    wx.navigateTo({
      url: `/pages/merchant-verify/merchant-verify?merchantId=${this.data.merchantId}`
    });
  },

  // 跳转到订单管理
  goToOrders() {
    wx.navigateTo({
      url: `/pages/merchant-orders/merchant-orders?merchantId=${this.data.merchantId}`
    });
  },

  // 跳转到店铺设置
  goToSettings() {
    wx.navigateTo({
      url: `/pages/merchant-settings/merchant-settings?merchantId=${this.data.merchantId}`
    });
  }
});
