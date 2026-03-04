const { merchantAdminApi } = require('../../utils/api.js');

Page({
  data: {
    products: [],
    loading: false,
    page: 1,
    hasMore: true,
    statusFilter: null, // null全部, 1上架, 0下架
    showAddModal: false,
    editingProduct: null,
    form: {
      name: '',
      description: '',
      price: '',
      originalPrice: '',
      stock: '',
      image: ''
    }
  },

  onLoad() {
    this.loadProducts();
  },

  onShow() {
    this.loadProducts();
  },

  onPullDownRefresh() {
    this.setData({ page: 1, hasMore: true });
    this.loadProducts().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadMore();
    }
  },

  // 加载商品列表
  async loadProducts() {
    this.setData({ loading: true, page: 1 });

    try {
      const params = { page: 1, page_size: 20 };
      if (this.data.statusFilter !== null) {
        params.status = this.data.statusFilter;
      }

      const res = await merchantAdminApi.getMerchantProducts(params);
      const products = res.data?.items || [];

      this.setData({
        products,
        hasMore: products.length >= 20,
        loading: false
      });
    } catch (e) {
      console.error('加载商品失败', e);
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

      const res = await merchantAdminApi.getMerchantProducts(params);
      const newProducts = res.data?.items || [];

      this.setData({
        products: [...this.data.products, ...newProducts],
        page: nextPage,
        hasMore: newProducts.length >= 20,
        loading: false
      });
    } catch (e) {
      console.error('加载更多失败', e);
      this.setData({ loading: false });
    }
  },

  // 筛选商品
  filterProducts(e) {
    const status = e.currentTarget.dataset.status;
    this.setData({ statusFilter: status === 'all' ? null : parseInt(status) });
    this.loadProducts();
  },

  // 显示添加弹窗
  showAddModal() {
    this.setData({
      showAddModal: true,
      editingProduct: null,
      form: {
        name: '',
        description: '',
        price: '',
        originalPrice: '',
        stock: '',
        image: ''
      }
    });
  },

  // 显示编辑弹窗
  showEditModal(e) {
    const product = e.currentTarget.dataset.product;
    this.setData({
      showAddModal: true,
      editingProduct: product,
      form: {
        name: product.name,
        description: product.description || '',
        price: String(product.price || ''),
        originalPrice: String(product.original_price || ''),
        stock: String(product.stock || ''),
        image: product.image || ''
      }
    });
  },

  // 隐藏弹窗
  hideModal() {
    this.setData({ showAddModal: false });
  },

  // 输入处理
  onInputName(e) {
    this.setData({ 'form.name': e.detail.value });
  },
  onInputDescription(e) {
    this.setData({ 'form.description': e.detail.value });
  },
  onInputPrice(e) {
    this.setData({ 'form.price': e.detail.value });
  },
  onInputOriginalPrice(e) {
    this.setData({ 'form.originalPrice': e.detail.value });
  },
  onInputStock(e) {
    this.setData({ 'form.stock': e.detail.value });
  },

  // 选择图片
  async chooseImage() {
    try {
      const res = await wx.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      });
      this.setData({ 'form.image': res.tempFilePaths[0] });
    } catch (e) {
      console.error('选择图片失败', e);
    }
  },

  // 保存商品
  async saveProduct() {
    const { form, editingProduct } = this.data;

    if (!form.name.trim()) {
      wx.showToast({ title: '请输入商品名称', icon: 'none' });
      return;
    }
    if (!form.price || parseFloat(form.price) <= 0) {
      wx.showToast({ title: '请输入正确的价格', icon: 'none' });
      return;
    }

    try {
      wx.showLoading({ title: '保存中...' });

      const data = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: parseFloat(form.price),
        original_price: form.originalPrice ? parseFloat(form.originalPrice) : null,
        stock: form.stock ? parseInt(form.stock) : 0,
        image: form.image,
        status: 1
      };

      if (editingProduct) {
        await merchantAdminApi.updateMerchantProduct(editingProduct.id, data);
      } else {
        await merchantAdminApi.createMerchantProduct(data);
      }

      wx.hideLoading();
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.hideModal();
      this.loadProducts();
    } catch (e) {
      wx.hideLoading();
      console.error('保存商品失败', e);
      wx.showToast({ title: e.message || '保存失败', icon: 'none' });
    }
  },

  // 上下架商品
  async toggleStatus(e) {
    const product = e.currentTarget.dataset.product;

    try {
      wx.showLoading({ title: '处理中...' });
      await merchantAdminApi.toggleProductStatus(product.id);
      wx.hideLoading();

      wx.showToast({
        title: product.status === 1 ? '已下架' : '已上架',
        icon: 'success'
      });
      this.loadProducts();
    } catch (e) {
      wx.hideLoading();
      console.error('操作失败', e);
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  // 删除商品
  deleteProduct(e) {
    const product = e.currentTarget.dataset.product;

    wx.showModal({
      title: '确认删除',
      content: `确定要删除商品"${product.name}"吗？`,
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '删除中...' });
            await merchantAdminApi.deleteMerchantProduct(product.id);
            wx.hideLoading();

            wx.showToast({ title: '删除成功', icon: 'success' });
            this.loadProducts();
          } catch (e) {
            wx.hideLoading();
            console.error('删除失败', e);
            wx.showToast({ title: '删除失败', icon: 'none' });
          }
        }
      }
    });
  }
});
