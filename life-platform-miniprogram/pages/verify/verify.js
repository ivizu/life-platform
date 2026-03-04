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
    verifyCode: '',
    verifyList: [],
    loading: true,
    showEmpty: false
  },

  onLoad(options) {
    if (!checkLogin()) return;
    this.loadVerifyList();
  },

  onShow() {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.navigateTo({ url: '/pages/login/login' });
      return;
    }
    this.loadVerifyList();
  },

  // 加载待核销列表
  async loadVerifyList() {
    this.setData({ loading: true });
    
    try {
      // 获取待使用的订单
      const res = await orderApi.getOrders({ status: 1 }); // status 1 = 待使用
      const orders = res.data?.list || [];
      
      // 处理订单数据
      const verifyList = orders.map(o => ({
        id: o.id,
        service: o.productName || '商品',
        store: o.storeName || '',
        code: o.verifyCode || '',
        expire: o.payTime ? this.formatExpireDate(o.payTime) : '',
        image: o.productImage || '',
        status: 'unused',
        statusText: '未使用'
      }));

      this.setData({
        verifyList,
        loading: false,
        showEmpty: verifyList.length === 0
      });
    } catch (e) {
      console.error('加载核销列表失败', e);
      this.setData({ 
        loading: false, 
        showEmpty: true,
        verifyList: []
      });
    }
  },

  // 格式化过期日期（默认30天有效期）
  formatExpireDate(payTime) {
    const date = new Date(payTime);
    date.setDate(date.getDate() + 30);
    return date.toISOString().split('T')[0];
  },

  // 显示核销码
  showVerifyCode(e) {
    const code = e.currentTarget.dataset.code;
    this.setData({ verifyCode: code });
  },

  // 扫码核销
  scanVerify() {
    wx.scanCode({
      success: (res) => {
        console.log('扫码结果:', res.result);
        wx.showToast({ title: '核销成功', icon: 'success' });
        this.loadVerifyList();
      }
    });
  },

  // 手动输入核销码
  inputVerifyCode() {
    wx.showModal({
      title: '输入核销码',
      editable: true,
      placeholderText: '请输入6位核销码',
      success: (res) => {
        if (res.confirm && res.content) {
          this.verifyByCode(res.content);
        }
      }
    });
  },

  // 根据核销码核销
  async verifyByCode(code) {
    try {
      // 找到对应的订单
      const order = this.data.verifyList.find(v => v.code === code);
      if (!order) {
        wx.showToast({ title: '无效的核销码', icon: 'none' });
        return;
      }
      
      // 调用核销接口
      const res = await orderApi.confirmOrder(order.id);
      if (res.code === 200) {
        wx.showToast({ title: '核销成功', icon: 'success' });
        this.loadVerifyList();
      }
    } catch (e) {
      console.error('核销失败', e);
      wx.showToast({ title: '核销失败', icon: 'none' });
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadVerifyList().then(() => {
      wx.stopPullDownRefresh();
    });
  }
});
