const { adminApi } = require('../../utils/api.js');

Page({
  data: {
    merchantId: '',
    merchant: null,
    loading: false
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ merchantId: options.id });
      this.loadMerchantDetail();
    } else {
      wx.showToast({ title: '缺少商家ID', icon: 'none' });
    }
  },

  // 加载商家详情
  async loadMerchantDetail() {
    const { merchantId } = this.data;
    if (!merchantId) return;

    console.log('【admin-merchant-detail】加载商家详情，ID:', merchantId);
    this.setData({ loading: true });

    try {
      // 从待审核商家列表获取详情
      const res = await adminApi.getPendingMerchants({ page: 1, pageSize: 100 });
      console.log('【admin-merchant-detail】商家列表返回:', res);

      if (res.code === 200) {
        const list = res.data?.list || [];
        const merchant = list.find(m => m.id === merchantId);
        
        if (merchant) {
          console.log('【admin-merchant-detail】找到商家:', merchant);
          this.setData({ merchant });
        } else {
          console.error('【admin-merchant-detail】未找到商家');
          wx.showToast({ title: '未找到商家信息', icon: 'none' });
        }
      }
    } catch (e) {
      console.error('【admin-merchant-detail】加载失败', e);
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 审核通过
  async approve() {
    const { merchantId, merchant } = this.data;
    if (!merchantId) return;

    wx.showModal({
      title: '确认通过',
      content: `确定要审核通过 "${merchant?.name || '该商家'}" 吗？`,
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' });
          try {
            const result = await adminApi.auditMerchant(merchantId, 1);
            if (result.code === 200) {
              wx.showToast({ title: '审核通过', icon: 'success' });
              setTimeout(() => {
                wx.navigateBack();
              }, 1000);
            } else {
              throw new Error(result.message || '操作失败');
            }
          } catch (e) {
            console.error('【admin-merchant-detail】审核失败', e);
            wx.showToast({ title: e.message || '操作失败', icon: 'none' });
          } finally {
            wx.hideLoading();
          }
        }
      }
    });
  },

  // 审核驳回
  async reject() {
    const { merchantId, merchant } = this.data;
    if (!merchantId) return;

    wx.showModal({
      title: '确认驳回',
      content: `确定要驳回 "${merchant?.name || '该商家'}" 的申请吗？`,
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' });
          try {
            const result = await adminApi.auditMerchant(merchantId, 2);
            if (result.code === 200) {
              wx.showToast({ title: '已驳回', icon: 'success' });
              setTimeout(() => {
                wx.navigateBack();
              }, 1000);
            } else {
              throw new Error(result.message || '操作失败');
            }
          } catch (e) {
            console.error('【admin-merchant-detail】驳回失败', e);
            wx.showToast({ title: e.message || '操作失败', icon: 'none' });
          } finally {
            wx.hideLoading();
          }
        }
      }
    });
  },

  // 预览图片
  previewImage(e) {
    const { url } = e.currentTarget.dataset;
    wx.previewImage({
      urls: [url],
      current: url
    });
  }
});
