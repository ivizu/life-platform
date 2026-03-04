const { adminApi } = require('../../utils/api.js');

Page({
  data: {
    merchants: [],
    loading: false,
    page: 1,
    pageSize: 20,
    hasMore: true,
    keyword: '',
    showDetailModal: false,
    currentMerchant: null,
    stats: {
      total: 0,
      active: 0,
      inactive: 0
    }
  },

  onLoad() {
    this.loadMerchants();
    this.loadStats();
  },

  onPullDownRefresh() {
    this.setData({ page: 1, merchants: [] });
    this.loadMerchants();
    this.loadStats();
    wx.stopPullDownRefresh();
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadMerchants();
    }
  },

  // 加载商家统计
  loadStats() {
    adminApi.getMerchantStats().then(res => {
      if (res.code === 200) {
        this.setData({ stats: res.data });
      }
    }).catch(err => {
      console.error('加载统计失败:', err);
    });
  },

  // 加载已审核商家列表
  loadMerchants() {
    if (this.data.loading) return;
    
    this.setData({ loading: true });
    
    const params = {
      page: this.data.page,
      pageSize: this.data.pageSize,
      keyword: this.data.keyword
    };
    
    adminApi.getApprovedMerchants(params).then(res => {
      if (res.code === 200) {
        const { list, total } = res.data;
        const merchants = this.data.page === 1 ? list : [...this.data.merchants, ...list];
        
        this.setData({
          merchants,
          hasMore: merchants.length < total,
          page: this.data.page + 1,
          loading: false
        });
      } else {
        this.setData({ loading: false });
        wx.showToast({ title: res.message || '加载失败', icon: 'none' });
      }
    }).catch(err => {
      console.error('加载商家失败:', err);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({ keyword: e.detail.value });
  },

  // 搜索
  onSearch() {
    this.setData({ page: 1, merchants: [] });
    this.loadMerchants();
  },

  // 清空搜索
  clearSearch() {
    this.setData({ keyword: '', page: 1, merchants: [] });
    this.loadMerchants();
  },

  // 查看商家详情
  viewDetail(e) {
    const { id } = e.currentTarget.dataset;
    const merchant = this.data.merchants.find(m => m.id === id);
    if (merchant) {
      this.setData({
        currentMerchant: merchant,
        showDetailModal: true
      });
    }
  },

  // 关闭详情弹窗
  closeDetailModal() {
    this.setData({ showDetailModal: false, currentMerchant: null });
  },

  // 下线商家
  offlineMerchant(e) {
    const { id } = e.currentTarget.dataset;
    wx.showModal({
      title: '确认下线',
      content: '确定要下线该商家吗？下线后商家将无法继续经营',
      confirmColor: '#ff4d4f',
      success: (res) => {
        if (res.confirm) {
          this.updateMerchantStatus(id, 'inactive');
        }
      }
    });
  },

  // 上线商家
  onlineMerchant(e) {
    const { id } = e.currentTarget.dataset;
    wx.showModal({
      title: '确认上线',
      content: '确定要上线该商家吗？',
      success: (res) => {
        if (res.confirm) {
          this.updateMerchantStatus(id, 'active');
        }
      }
    });
  },

  // 更新商家状态
  updateMerchantStatus(id, status) {
    wx.showLoading({ title: '处理中...' });
    
    adminApi.updateMerchantStatus(id, status).then(res => {
      wx.hideLoading();
      if (res.code === 200) {
        wx.showToast({ title: '操作成功', icon: 'success' });
        // 更新本地数据
        const merchants = this.data.merchants.map(m => {
          if (m.id === id) {
            return { ...m, status };
          }
          return m;
        });
        this.setData({ merchants });
        this.loadStats();
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('更新状态失败:', err);
      wx.showToast({ title: '操作失败', icon: 'none' });
    });
  },

  // 拨打电话
  makePhoneCall(e) {
    const { phone } = e.currentTarget.dataset;
    if (phone) {
      wx.makePhoneCall({ phoneNumber: phone });
    }
  },

  // 复制ID
  copyId(e) {
    const { id } = e.currentTarget.dataset;
    wx.setClipboardData({
      data: String(id),
      success: () => {
        wx.showToast({ title: '已复制', icon: 'success' });
      }
    });
  },

  // 预览图片
  previewImage(e) {
    const { url } = e.currentTarget.dataset;
    if (url) {
      wx.previewImage({ urls: [url] });
    }
  }
});
