const { merchantAdminApi } = require('../../utils/api.js');

Page({
  data: {
    merchantId: '',
    logs: [],
    page: 1,
    pageSize: 20,
    hasMore: true
  },

  onLoad(options) {
    const { merchantId } = options;
    if (!merchantId) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ merchantId });
    this.loadLogs();
  },

  onPullDownRefresh() {
    this.setData({ page: 1, logs: [] });
    this.loadLogs();
    wx.stopPullDownRefresh();
  },

  async loadLogs() {
    try {
      wx.showLoading({ title: '加载中...' });
      const res = await merchantAdminApi.getLogs(this.data.merchantId);
      console.log('【操作日志】加载日志:', res);
      if (res.code === 200) {
        const newLogs = res.data || [];
        this.setData({ 
          logs: this.data.page === 1 ? newLogs : [...this.data.logs, ...newLogs],
          hasMore: newLogs.length >= this.data.pageSize
        });
      }
      wx.hideLoading();
    } catch (e) {
      console.error('加载日志失败', e);
      wx.hideLoading();
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  loadMore() {
    if (!this.data.hasMore) return;
    this.setData({ page: this.data.page + 1 });
    this.loadLogs();
  }
});
