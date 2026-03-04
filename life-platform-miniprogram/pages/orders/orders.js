const { orderApi } = require('../../utils/api.js');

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
    currentFilter: 'all',
    orders: [],
    loading: true,
    showEmpty: false
  },

  onLoad() {
    if (!checkLogin()) return;
    this.loadOrders();
  },

  onShow() {
    if (!checkLogin()) return;
    this.loadOrders();
  },

  onPullDownRefresh() {
    this.loadOrders().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  async loadOrders() {
    this.setData({ loading: true });

    try {
      const res = await orderApi.getOrders();
      let orders = res.data?.list || [];

      // 处理订单数据
      orders = orders.map(o => {
        let cornerTag = '';
        let cornerClass = '';
        let actionBtn = '';
        let actionTap = '';

        if (o.from) {
          cornerTag = '受赠';
          cornerClass = 'corner-tag-gift';
        } else if (o.status === 'unpaid' || o.status === 0) {
          cornerTag = '待付款';
          cornerClass = 'corner-tag-unused';
        } else if (o.status === 'unused' || o.status === 1) {
          cornerTag = '待使用';
          cornerClass = 'corner-tag-unused';
          actionBtn = '去核销';
          actionTap = 'verifyOrder';
        } else if ((o.status === 'completed' || o.status === 3) && !o.reviewed) {
          cornerTag = '待评价';
          cornerClass = 'corner-tag-gift';
          actionBtn = '去评价';
          actionTap = 'openReviewModal';
        } else if (o.status === 'completed' || o.status === 3) {
          cornerTag = '已完成';
          cornerClass = 'corner-tag-used';
        } else if (o.status === 'refunded' || o.status === 6) {
          cornerTag = '已退款';
          cornerClass = 'corner-tag-expired';
        }

        return {
          ...o,
          cornerTag,
          cornerClass,
          actionBtn,
          actionTap,
          displayImage: o.image || o.product_image || 'https://picsum.photos/100',
          displayTitle: o.service || o.product_name || '商品',
          displayStore: o.store || o.store_name || '',
          displayPrice: o.price || o.total_amount || 0,
          displayTime: o.time || o.created_at || ''
        };
      });

      this.setData({
        orders,
        loading: false,
        showEmpty: orders.length === 0
      });
    } catch (e) {
      console.error('加载订单失败', e);
      this.setData({ loading: false, showEmpty: true });
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  // 筛选订单
  filterOrders(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ currentFilter: type });
    this.loadOrders();
  },

  // 显示订单详情
  showOrderDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${id}`
    });
  },

  // 核销订单
  verifyOrder(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/verify/verify?orderId=${id}`
    });
  },

  // 打开评价弹窗
  openReviewModal(e) {
    const id = e.currentTarget.dataset.id;
    wx.showToast({ title: '评价: ' + id, icon: 'none' });
  },

  // 图片加载失败
  imageError(e) {
    const { index } = e.currentTarget.dataset;
    console.log('图片加载失败', index, e);
  }
});
