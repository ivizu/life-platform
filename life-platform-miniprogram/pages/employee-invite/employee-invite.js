const { merchantAdminApi } = require('../../utils/api.js');

Page({
  data: {
    invites: [],
    invite: null,
    currentIndex: 0
  },

  onLoad() {
    this.loadInvites();
  },

  onShow() {
    this.loadInvites();
  },

  async loadInvites() {
    try {
      wx.showLoading({ title: '加载中...' });
      const res = await merchantAdminApi.getInvites();
      console.log('【员工邀请】加载邀请列表:', res);
      
      if (res.code === 200) {
        const invites = res.data || [];
        this.setData({
          invites: invites,
          invite: invites.length > 0 ? invites[0] : null
        });
      }
      wx.hideLoading();
    } catch (e) {
      console.error('加载邀请列表失败', e);
      wx.hideLoading();
    }
  },

  // 接受邀请
  async acceptInvite() {
    const { invite } = this.data;
    if (!invite) return;

    try {
      wx.showLoading({ title: '处理中...' });
      const res = await merchantAdminApi.respondInvite(invite.id, true);
      wx.hideLoading();

      if (res.code === 200) {
        wx.showToast({ title: '已接受邀请', icon: 'success' });
        setTimeout(() => {
          wx.switchTab({ url: '/pages/merchant-home/merchant-home' });
        }, 1000);
      } else {
        wx.showToast({ title: res.message || '操作失败', icon: 'none' });
      }
    } catch (e) {
      console.error('接受邀请失败', e);
      wx.hideLoading();
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  // 拒绝邀请
  async rejectInvite() {
    const { invite } = this.data;
    if (!invite) return;

    wx.showModal({
      title: '确认拒绝',
      content: '拒绝后将无法加入该店铺，是否继续？',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '处理中...' });
            const result = await merchantAdminApi.respondInvite(invite.id, false);
            wx.hideLoading();

            if (result.code === 200) {
              wx.showToast({ title: '已拒绝邀请', icon: 'success' });
              this.loadInvites();
            }
          } catch (e) {
            console.error('拒绝邀请失败', e);
            wx.hideLoading();
          }
        }
      }
    });
  }
});
