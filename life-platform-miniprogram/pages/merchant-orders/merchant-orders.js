const { merchantAdminApi } = require('../../utils/api.js');

const STATUS_MAP = {
  0: { text: '待支付', color: '#ff9800' },
  1: { text: '待核销', color: '#1890ff' },
  2: { text: '已完成', color: '#52c41a' },
  3: { text: '已取消', color: '#999' }
};

Page({
  data: {
    orders: [],
    loading: false,
    page: 1,
    hasMore: true,
    statusFilter: null // null全部, 0待支付, 1待核销, 2已完成, 3已取消
  },

  onLoad() {
    this.loadOrders();
  },

  onShow() {
    this.loadOrders();
  },

  onPullDownRefresh() {
    this.setData({ page: 1, hasMore: true });
    this.loadOrders().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadMore();
    }
  },

  // 加载订单列表
  async loadOrders() {
    this.setData({ loading: true, page: 1 });

    try {
      const params = { page: 1, page_size: 20 };
      if (this.data.statusFilter !== null) {
        params.status = this.data.statusFilter;
      }

      const res = await merchantAdminApi.getMerchantOrders(params);
      const orders = (res.data?.items || []).map(order => ({
        ...order,
        statusText: STATUS_MAP[order.status]?.text || '未知',
        statusColor: STATUS_MAP[order.status]?.color || '#999'
      }));

      this.setData({
        orders,
        hasMore: orders.length >= 20,
        loading: false
      });
    } catch (e) {
      console.error('加载订单失败', e);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  // 加载更多
  async loadMore() {
    const nextPage = this.data.page + 1;
    this.setData({ loading: true });

    try {
      const params = { page: nextPage, page_size: 20 };
      if (this.data.statusFilter !== null) {
        params.status = this.data.statusFilter;
      }

      const res = await merchantAdminApi.getMerchantOrders(params);
      const newOrders = (res.data?.items || []).map(order => ({
        ...order,
        statusText: STATUS_MAP[order.status]?.text || '未知',
        statusColor: STATUS_MAP[order.status]?.color || '#999'
      }));

      this.setData({
        orders: [...this.data.orders, ...newOrders],
        page: nextPage,
        hasMore: newOrders.length >= 20,
        loading: false
      });
    } catch (e) {
      console.error('加载更多失败', e);
      this.setData({ loading: false });
    }
  },

  // 筛选订单
  filterOrders(e) {
    const status = e.currentTarget.dataset.status;
    this.setData({ statusFilter: status === 'all' ? null : parseInt(status) });
    this.loadOrders();
  },

  // 核销订单
  async verifyOrder(e) {
    const order = e.currentTarget.dataset.order;

    if (order.status !== 1) {
      wx.showToast({ title: '该订单不可核销', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '确认核销',
      content: `确定要核销订单吗？\n核销码: ${order.verify_code}`,
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '核销中...' });
            await merchantAdminApi.verifyOrder(order.id, order.verify_code);
            wx.hideLoading();

            wx.showToast({ title: '核销成功', icon: 'success' });
            this.loadOrders();
          } catch (e) {
            wx.hideLoading();
            console.error('核销失败', e);
            wx.showToast({ title: e.message || '核销失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 查看订单详情
  viewOrderDetail(e) {
    const order = e.currentTarget.dataset.order;
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${order.id}`
    });
  }
});
