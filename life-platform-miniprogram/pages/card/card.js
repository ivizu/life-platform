const { userApi } = require('../../utils/api.js');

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
    stores: [],
    loading: true,
    showEmpty: false,
    sortIndex: 0,
    sortOptions: ['默认排序', '按余额', '按消费额'],
    totalBalance: '¥0.00',
    totalMonthly: '¥0'
  },

  onLoad() {
    if (!checkLogin()) return;
    this.loadMemberCards();
  },

  onShow() {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.navigateTo({ url: '/pages/login/login' });
      return;
    }
    this.loadMemberCards();
  },

  onPullDownRefresh() {
    this.loadMemberCards().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  // 加载用户会员卡列表
  async loadMemberCards() {
    this.setData({ loading: true });

    try {
      // 调用后端API获取用户会员卡列表
      const res = await userApi.getMemberCards();
      const memberCards = res.data?.list || [];

      // 处理会员卡数据
      const stores = memberCards.map(card => ({
        id: card.merchantId,
        displayLogo: card.merchantLogo || 'https://picsum.photos/100',
        displayName: card.merchantName || '未知门店',
        displayRating: card.merchantRating || 5,
        displayDistance: card.distance || 0,
        displayLevel: card.memberLevel || '普通会员',
        displayBalance: (card.balance || 0).toFixed(2),
        displayConsumption: card.monthlyConsumption || 0
      }));

      // 使用后端返回的统计数据
      const totalBalance = res.data?.totalBalance || 0;
      const totalMonthly = res.data?.totalMonthly || 0;

      this.setData({
        stores,
        totalBalance: '¥' + totalBalance.toFixed(2),
        totalMonthly: '¥' + totalMonthly.toLocaleString(),
        loading: false,
        showEmpty: stores.length === 0
      });
    } catch (e) {
      console.error('加载会员卡失败', e);
      this.setData({ 
        loading: false, 
        showEmpty: true,
        stores: []
      });
    }
  },

  // 排序
  sortStores(e) {
    const index = e.detail.value;
    this.setData({ sortIndex: index });

    let { stores } = this.data;
    if (index === '1') {
      // 按余额
      stores.sort((a, b) => parseFloat(b.displayBalance) - parseFloat(a.displayBalance));
    } else if (index === '2') {
      // 按消费额
      stores.sort((a, b) => b.displayConsumption - a.displayConsumption);
    }
    this.setData({ stores });
  },

  // 搜索
  searchStores(e) {
    const keyword = e.detail.value.toLowerCase();
    // 实际应该重新请求API或本地过滤
    wx.showToast({ title: '搜索: ' + keyword, icon: 'none' });
  },

  // 显示门店详情
  showStoreDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/store-detail/store-detail?id=${id}`
    });
  },

  // 显示充值页面
  showRecharge(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/recharge/recharge?storeId=${id}`
    });
  },

  // 显示记录页面
  showRecords(e) {
    const id = e.currentTarget.dataset.id;
    wx.showToast({ title: '查看记录: ' + id, icon: 'none' });
  },

  // 图片加载失败
  imageError(e) {
    const { index } = e.currentTarget.dataset;
    console.log('图片加载失败', index, e);
  },

  // 去开卡（当没有会员卡时）
  goToNearbyStores() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  }
});
