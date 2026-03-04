const { adminApi } = require('../../utils/api.js');

Page({
  data: {
    users: [],
    loading: false,
    page: 1,
    pageSize: 20,
    hasMore: true,
    keyword: '',
    showDetailModal: false,
    currentUser: null,
    stats: {
      total: 0,
      today: 0,
      week: 0
    }
  },

  onLoad() {
    this.loadUsers();
    this.loadStats();
  },

  onPullDownRefresh() {
    this.setData({ page: 1, users: [] });
    this.loadUsers();
    this.loadStats();
    wx.stopPullDownRefresh();
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadUsers();
    }
  },

  // 加载用户统计
  loadStats() {
    adminApi.getUserStats().then(res => {
      if (res.code === 200) {
        this.setData({ stats: res.data });
      }
    }).catch(err => {
      console.error('加载统计失败:', err);
    });
  },

  // 加载用户列表
  loadUsers() {
    if (this.data.loading) return;
    
    this.setData({ loading: true });
    
    const params = {
      page: this.data.page,
      pageSize: this.data.pageSize,
      keyword: this.data.keyword
    };
    
    adminApi.getUsers(params).then(res => {
      if (res.code === 200) {
        const { list, total } = res.data;
        const users = this.data.page === 1 ? list : [...this.data.users, ...list];
        
        this.setData({
          users,
          hasMore: users.length < total,
          page: this.data.page + 1,
          loading: false
        });
      } else {
        this.setData({ loading: false });
        wx.showToast({ title: res.message || '加载失败', icon: 'none' });
      }
    }).catch(err => {
      console.error('加载用户失败:', err);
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
    this.setData({ page: 1, users: [] });
    this.loadUsers();
  },

  // 清空搜索
  clearSearch() {
    this.setData({ keyword: '', page: 1, users: [] });
    this.loadUsers();
  },

  // 查看用户详情
  viewDetail(e) {
    const { id } = e.currentTarget.dataset;
    const user = this.data.users.find(u => u.id === id);
    if (user) {
      this.setData({
        currentUser: user,
        showDetailModal: true
      });
    }
  },

  // 关闭详情弹窗
  closeDetailModal() {
    this.setData({ showDetailModal: false, currentUser: null });
  },

  // 阻止冒泡
  preventBubble() {
    return;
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

  // 复制OpenID
  copyOpenId(e) {
    const { openid } = e.currentTarget.dataset;
    if (openid) {
      wx.setClipboardData({
        data: openid,
        success: () => {
          wx.showToast({ title: '已复制', icon: 'success' });
        }
      });
    }
  },

  // 预览头像
  previewAvatar(e) {
    const { url } = e.currentTarget.dataset;
    if (url) {
      wx.previewImage({ urls: [url] });
    }
  }
});
