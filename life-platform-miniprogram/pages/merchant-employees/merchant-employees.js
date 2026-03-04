const { merchantAdminApi } = require('../../utils/api.js');

Page({
  data: {
    merchantId: '',
    employees: []
  },

  onLoad(options) {
    const { merchantId } = options;
    if (!merchantId) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ merchantId });
    this.loadEmployees();
  },

  onPullDownRefresh() {
    this.loadEmployees();
    wx.stopPullDownRefresh();
  },

  async loadEmployees() {
    try {
      wx.showLoading({ title: '加载中...' });
      const res = await merchantAdminApi.getEmployees(this.data.merchantId);
      console.log('【员工管理】加载员工列表:', res);
      if (res.code === 200) {
        this.setData({ employees: res.data || [] });
      }
      wx.hideLoading();
    } catch (e) {
      console.error('加载员工列表失败', e);
      wx.hideLoading();
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  addEmployee() {
    wx.navigateTo({
      url: `/pages/merchant-employee-add/merchant-employee-add?merchantId=${this.data.merchantId}`
    });
  },

  editEmployee(e) {
    const { id } = e.currentTarget.dataset;
    wx.showToast({ title: '编辑员工功能开发中', icon: 'none' });
  },

  deleteEmployee(e) {
    const { id } = e.currentTarget.dataset;
    wx.showModal({
      title: '确认删除',
      content: '删除后该员工将无法访问店铺后台，是否继续？',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({ title: '删除功能开发中', icon: 'none' });
        }
      }
    });
  }
});
