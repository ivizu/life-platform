const { merchantAdminApi } = require('../../utils/api.js');

Page({
  data: {
    merchantId: '',
    members: [],
    stats: {
      total: 0,
      today: 0,
      week: 0
    }
  },

  onLoad(options) {
    const { merchantId } = options;
    if (!merchantId) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ merchantId });
    this.loadMembers();
  },

  onPullDownRefresh() {
    this.loadMembers();
    wx.stopPullDownRefresh();
  },

  async loadMembers() {
    try {
      wx.showLoading({ title: '加载中...' });
      const res = await merchantAdminApi.getMembers(this.data.merchantId);
      console.log('【会员管理】加载会员列表:', res);
      if (res.code === 200) {
        this.setData({ 
          members: res.data || [],
          stats: {
            total: (res.data || []).length,
            today: 0,
            week: 0
          }
        });
      }
      wx.hideLoading();
    } catch (e) {
      console.error('加载会员列表失败', e);
      wx.hideLoading();
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  recharge(e) {
    const { id } = e.currentTarget.dataset;
    wx.showToast({ title: '充值功能开发中', icon: 'none' });
  },

  viewDetail(e) {
    const { id } = e.currentTarget.dataset;
    wx.showToast({ title: '会员详情功能开发中', icon: 'none' });
  }
});
