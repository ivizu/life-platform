const { familyApi } = require('../../utils/api.js');

const SHARE_TYPE_MAP = {
  'membership': '会员卡',
  'balance': '余额'
};

Page({
  data: {
    members: [],
    resources: {
      memberships: [],
      balances: []
    },
    shares: [],
    showAddModal: false,
    form: {
      memberId: '',
      resourceType: '',
      shopId: ''
    },
    selectedMemberName: '',
    selectedShopName: ''
  },

  onLoad() {
    this.loadData();
  },

  onShow() {
    this.loadData();
  },

  // 加载数据
  async loadData() {
    try {
      wx.showLoading({ title: '加载中...' });

      const [membersRes, resourcesRes, sharesRes] = await Promise.all([
        familyApi.getMembers(),
        familyApi.getSharableResources(),
        familyApi.getShares()
      ]);

      wx.hideLoading();

      this.setData({
        members: membersRes.data?.items || [],
        resources: resourcesRes.data || { memberships: [], balances: [] },
        shares: sharesRes.data?.items || []
      });
    } catch (e) {
      wx.hideLoading();
      console.error('加载数据失败', e);
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  // 显示添加弹窗
  showAddModal() {
    this.setData({
      showAddModal: true,
      form: {
        memberId: '',
        resourceType: '',
        shopId: ''
      },
      selectedMemberName: '',
      selectedShopName: ''
    });
  },

  // 隐藏弹窗
  hideModal() {
    this.setData({ showAddModal: false });
  },

  // 选择成员
  onSelectMember(e) {
    const index = e.detail.value;
    const member = this.data.members[index];
    this.setData({
      'form.memberId': member.id,
      selectedMemberName: member.name
    });
  },

  // 选择资源类型
  onSelectResourceType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      'form.resourceType': type,
      'form.shopId': '',
      selectedShopName: ''
    });
  },

  // 选择资源
  onSelectResource(e) {
    const index = e.detail.value;
    const resources = this.data.form.resourceType === 'membership'
      ? this.data.resources.memberships
      : this.data.resources.balances;
    const resource = resources[index];
    this.setData({
      'form.shopId': resource.shop_id,
      selectedShopName: resource.shop_name
    });
  },

  // 创建共享
  async createShare() {
    const { form } = this.data;

    if (!form.memberId) {
      wx.showToast({ title: '请选择家庭成员', icon: 'none' });
      return;
    }
    if (!form.resourceType) {
      wx.showToast({ title: '请选择共享类型', icon: 'none' });
      return;
    }
    if (!form.shopId) {
      wx.showToast({ title: '请选择要共享的门店', icon: 'none' });
      return;
    }

    try {
      wx.showLoading({ title: '创建中...' });
      await familyApi.createShare({
        family_member_id: form.memberId,
        shop_id: form.shopId,
        share_type: form.resourceType
      });
      wx.hideLoading();

      wx.showToast({ title: '共享成功', icon: 'success' });
      this.hideModal();
      this.loadData();
    } catch (e) {
      wx.hideLoading();
      console.error('创建共享失败', e);
      wx.showToast({ title: e.message || '创建失败', icon: 'none' });
    }
  },

  // 取消共享
  cancelShare(e) {
    const share = e.currentTarget.dataset.share;

    wx.showModal({
      title: '确认取消',
      content: `确定要取消与"${share.member_name}"的共享吗？`,
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '取消中...' });
            await familyApi.deleteShare(share.id);
            wx.hideLoading();

            wx.showToast({ title: '已取消', icon: 'success' });
            this.loadData();
          } catch (e) {
            wx.hideLoading();
            console.error('取消失败', e);
            wx.showToast({ title: '取消失败', icon: 'none' });
          }
        }
      }
    });
  }
});
