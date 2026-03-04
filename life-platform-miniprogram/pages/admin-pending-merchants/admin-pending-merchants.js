const { adminApi } = require('../../utils/api.js');

Page({
  data: {
    merchants: [],
    loading: false,
    page: 1,
    pageSize: 20,
    hasMore: true
  },

  onLoad() {
    this.setData({ merchants: [], page: 1, hasMore: true });
    this.loadMerchants();
  },

  onPullDownRefresh() {
    this.setData({ merchants: [], page: 1, hasMore: true });
    this.loadMerchants().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadMerchants();
    }
  },

  // 加载待审核商家列表
  async loadMerchants() {
    if (this.data.loading) return;
    
    console.log('【admin-pending-merchants】开始加载，页码:', this.data.page);
    this.setData({ loading: true });
    
    try {
      const res = await adminApi.getPendingMerchants({
        page: this.data.page,
        pageSize: this.data.pageSize
      });
      
      console.log('【admin-pending-merchants】API返回:', res);
      
      if (res.code === 200) {
        const list = res.data?.list || [];
        const total = res.data?.total || 0;
        
        console.log('【admin-pending-merchants】获取到', list.length, '条记录，总计:', total);
        
        if (list.length === 0 && this.data.page === 1) {
          console.warn('【admin-pending-merchants】没有待审核商家');
        }
        
        this.setData({
          merchants: [...this.data.merchants, ...list],
          page: this.data.page + 1,
          hasMore: list.length === this.data.pageSize,
          loading: false
        });
      } else {
        console.error('【admin-pending-merchants】API错误:', res.message);
        this.setData({ loading: false });
      }
    } catch (e) {
      console.error('【admin-pending-merchants】加载失败', e);
      this.setData({ loading: false });
    }
  },

  // 审核通过
  async approveMerchant(e) {
    const { id } = e.currentTarget.dataset;
    
    wx.showModal({
      title: '确认通过',
      content: '确定要审核通过该商家吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' });
          try {
            const result = await adminApi.auditMerchant(id, 1);
            if (result.code === 200) {
              wx.showToast({ title: '审核通过', icon: 'success' });
              this.setData({ merchants: [], page: 1, hasMore: true });
              this.loadMerchants();
            } else {
              throw new Error(result.message || '操作失败');
            }
          } catch (e) {
            console.error('审核失败', e);
            wx.showToast({ title: e.message || '操作失败', icon: 'none' });
          } finally {
            wx.hideLoading();
          }
        }
      }
    });
  },

  // 审核驳回
  async rejectMerchant(e) {
    const { id } = e.currentTarget.dataset;
    
    wx.showModal({
      title: '确认驳回',
      content: '确定要驳回该商家的申请吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' });
          try {
            const result = await adminApi.auditMerchant(id, 2);
            if (result.code === 200) {
              wx.showToast({ title: '已驳回', icon: 'success' });
              this.setData({ merchants: [], page: 1, hasMore: true });
              this.loadMerchants();
            } else {
              throw new Error(result.message || '操作失败');
            }
          } catch (e) {
            console.error('驳回失败', e);
            wx.showToast({ title: e.message || '操作失败', icon: 'none' });
          } finally {
            wx.hideLoading();
          }
        }
      }
    });
  },

  // 查看详情
  viewDetail(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/admin-merchant-detail/admin-merchant-detail?id=${id}`
    });
  }
});
