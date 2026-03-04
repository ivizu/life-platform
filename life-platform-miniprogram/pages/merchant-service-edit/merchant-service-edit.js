const { merchantAdminApi } = require('../../utils/api.js');

Page({
  data: {
    merchantId: '',
    serviceId: '',
    isEdit: false,
    form: {
      name: '',
      image: '',
      price: '',
      originalPrice: '',
      description: ''
    }
  },

  onLoad(options) {
    if (options.merchantId) {
      this.setData({ merchantId: options.merchantId });
    }
    if (options.serviceId) {
      this.setData({ 
        serviceId: options.serviceId,
        isEdit: true
      });
      this.loadServiceDetail();
    }
  },

  // 加载服务详情
  async loadServiceDetail() {
    const { merchantId, serviceId } = this.data;
    wx.showLoading({ title: '加载中...' });
    try {
      const res = await merchantAdminApi.getServiceDetail(merchantId, serviceId);
      if (res.code === 200 && res.data) {
        const data = res.data;
        this.setData({
          form: {
            name: data.name || '',
            image: data.image || '',
            price: String(data.price || ''),
            originalPrice: String(data.originalPrice || ''),
            description: data.description || ''
          }
        });
      }
    } catch (e) {
      console.error('加载服务详情失败', e);
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  // 输入名称
  onInputName(e) {
    this.setData({ 'form.name': e.detail.value });
  },

  // 输入价格
  onInputPrice(e) {
    this.setData({ 'form.price': e.detail.value });
  },

  // 输入原价
  onInputOriginalPrice(e) {
    this.setData({ 'form.originalPrice': e.detail.value });
  },

  // 输入描述
  onInputDescription(e) {
    this.setData({ 'form.description': e.detail.value });
  },

  // 选择图片
  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: (res) => {
        const tempFile = res.tempFiles[0];
        this.uploadImage(tempFile.tempFilePath);
      }
    });
  },

  // 上传图片
  async uploadImage(filePath) {
    wx.showLoading({ title: '上传中...' });
    try {
      const res = await merchantAdminApi.uploadImage(filePath);
      if (res.code === 200 && res.data?.url) {
        this.setData({ 'form.image': res.data.url });
        wx.showToast({ title: '上传成功', icon: 'success' });
      } else {
        throw new Error(res.message || '上传失败');
      }
    } catch (e) {
      console.error('上传图片失败', e);
      wx.showToast({ title: '上传失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  // 保存服务
  async saveService() {
    const { form, merchantId, serviceId, isEdit } = this.data;

    // 验证
    if (!form.name.trim()) {
      wx.showToast({ title: '请输入服务名称', icon: 'none' });
      return;
    }
    if (!form.price.trim()) {
      wx.showToast({ title: '请输入服务价格', icon: 'none' });
      return;
    }

    const price = parseFloat(form.price);
    if (isNaN(price) || price <= 0) {
      wx.showToast({ title: '请输入有效的价格', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '保存中...' });
    try {
      let res;
      const data = {
        name: form.name,
        image: form.image,
        price: price,
        originalPrice: form.originalPrice ? parseFloat(form.originalPrice) : null,
        description: form.description
      };

      if (isEdit) {
        res = await merchantAdminApi.updateService(merchantId, serviceId, data);
      } else {
        res = await merchantAdminApi.createService(merchantId, data);
      }

      if (res.code === 200) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        // 返回并刷新列表
        setTimeout(() => {
          wx.navigateBack();
        }, 1000);
      } else {
        throw new Error(res.message || '保存失败');
      }
    } catch (e) {
      console.error('保存失败', e);
      wx.showToast({ title: e.message || '保存失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  }
});
