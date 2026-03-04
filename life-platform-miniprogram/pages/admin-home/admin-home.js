const { adminApi } = require('../../utils/api.js');

Page({
  data: {
    stats: {
      userCount: 0,
      merchantCount: 0,
      pendingMerchantCount: 0,
      todayOrderCount: 0
    },
    pendingMerchants: []
  },

  onLoad() {
    this.loadDashboard();
    this.loadPendingMerchants();
  },

  onShow() {
    this.loadDashboard();
    this.loadPendingMerchants();
  },

  // 加载仪表盘数据
  async loadDashboard() {
    try {
      const res = await adminApi.getDashboard();
      if (res.code === 200) {
        this.setData({
          stats: res.data
        });
      }
    } catch (e) {
      console.error('加载仪表盘数据失败', e);
    }
  },

  // 加载待审核商家
  async loadPendingMerchants() {
    console.log('【admin-home】开始加载待审核商家');
    try {
      console.log('【admin-home】调用 adminApi.getPendingMerchants');
      const res = await adminApi.getPendingMerchants({ page: 1, pageSize: 5 });
      console.log('【admin-home】API返回:', res);
      
      if (res.code === 200) {
        const list = res.data?.list || [];
        console.log('【admin-home】获取到', list.length, '条待审核商家');
        this.setData({
          pendingMerchants: list
        });
      } else {
        console.error('【admin-home】API返回错误:', res.message);
      }
    } catch (e) {
      console.error('【admin-home】加载待审核商家失败', e);
    }
  },

  // 跳转到待审核商家列表
  goToPendingMerchants() {
    wx.navigateTo({
      url: '/pages/admin-pending-merchants/admin-pending-merchants'
    });
  },

  // 跳转到商家管理
  goToMerchants() {
    wx.navigateTo({
      url: '/pages/admin-merchants/admin-merchants'
    });
  },

  // 跳转到用户管理
  goToUsers() {
    wx.navigateTo({
      url: '/pages/admin-users/admin-users'
    });
  },

  // 跳转到订单管理
  goToOrders() {
    wx.navigateTo({
      url: '/pages/admin-orders/admin-orders'
    });
  }
});
