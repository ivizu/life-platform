const { merchantAdminApi } = require('../../utils/api.js');

Page({
  data: {
    merchantId: '',
    services: [],
    loading: false
  },

  onLoad(options) {
    if (options.merchantId) {
      this.setData({ merchantId: options.merchantId });
    }
  },

  onShow() {
    this.loadServices();
  },

  onPullDownRefresh() {
    this.loadServices().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  // 加载服务列表
  async loadServices() {
    const { merchantId } = this.data;
    if (!merchantId) {
      wx.showToast({ title: '缺少商家ID', icon: 'none' });
      return;
    }

    this.setData({ loading: true });
    try {
      const res = await merchantAdminApi.getServices(merchantId);
      if (res.code === 200 && res.data) {
        this.setData({ services: res.data });
      }
    } catch (e) {
      console.error('加载服务失败', e);
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 添加服务
  addService() {
    const { merchantId } = this.data;
    wx.navigateTo({
      url: `/pages/merchant-service-edit/merchant-service-edit?merchantId=${merchantId}`
    });
  },

  // 编辑服务
  editService(e) {
    const { id } = e.currentTarget.dataset;
    const { merchantId } = this.data;
    wx.navigateTo({
      url: `/pages/merchant-service-edit/merchant-service-edit?merchantId=${merchantId}&serviceId=${id}`
    });
  },

  // 上下架服务
  async toggleStatus(e) {
    const { id, status } = e.currentTarget.dataset;
    const action = status === 1 ? '下架' : '上架';

    wx.showModal({
      title: '确认操作',
      content: `确定要${action}该服务吗？`,
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' });
          try {
            const result = await merchantAdminApi.toggleProductStatus(id);
            if (result.code === 200) {
              wx.showToast({ title: `${action}成功`, icon: 'success' });
              this.loadServices();
            } else {
              throw new Error(result.message || '操作失败');
            }
          } catch (e) {
            console.error('操作失败', e);
            wx.showToast({ title: e.message || '操作失败', icon: 'none' });
          } finally {
            wx.hideLoading();
          }
        }
      }
    });
  }
});
