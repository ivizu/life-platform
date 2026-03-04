const { merchantAdminApi } = require('../../utils/api.js');

Page({
  data: {
    merchantId: '',
    finance: {
      revenue7d: 0,
      revenue30d: 0,
      totalRevenue: 0
    },
    transactions: []
  },

  onLoad(options) {
    const { merchantId } = options;
    if (!merchantId) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ merchantId });
    this.loadFinance();
  },

  onPullDownRefresh() {
    this.loadFinance();
    wx.stopPullDownRefresh();
  },

  async loadFinance() {
    try {
      wx.showLoading({ title: '加载中...' });
      const res = await merchantAdminApi.getFinance(this.data.merchantId);
      console.log('【财务管理】加载财务数据:', res);
      if (res.code === 200) {
        this.setData({ 
          finance: res.data || this.data.finance,
          transactions: res.data?.transactions || []
        });
      }
      wx.hideLoading();
    } catch (e) {
      console.error('加载财务数据失败', e);
      wx.hideLoading();
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  viewIncome() {
    wx.showToast({ title: '收入明细功能开发中', icon: 'none' });
  },

  viewWithdraw() {
    wx.showToast({ title: '提现管理功能开发中', icon: 'none' });
  },

  viewRefund() {
    wx.showToast({ title: '退款管理功能开发中', icon: 'none' });
  }
});
