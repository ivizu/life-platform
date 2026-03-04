const { merchantApi, reviewApi } = require('../../utils/api.js');

Page({
  data: {
    store: {},
    bannerImages: [],
    storeName: '',
    shareStatus: '私享',
    storeRating: 5,
    storeDistance: 0,
    storeSales: 0,
    storeAddress: '',
    storePhone: '',
    businessHours: '09:00-22:00',
    products: [],
    reviews: [],
    avgRating: 5.0,
    storeId: ''
  },

  onLoad(options) {
    const storeId = options.id;
    this.setData({ storeId });
    this.loadStoreDetail(storeId);
    this.loadProducts(storeId);
    this.loadReviews(storeId);
  },

  async loadStoreDetail(storeId) {
    try {
      const res = await merchantApi.getMerchantDetail(storeId);
      const store = res.data || {};

      // 预处理门店数据
      const bannerImages = store.images || store.image_urls || ['https://picsum.photos/200'];

      this.setData({
        store,
        bannerImages,
        storeName: store.name || store.store_name || '未知门店',
        shareStatus: store.shareStatus === '共享' ? '共享' : '私享',
        storeRating: store.rating || store.score || 5,
        storeDistance: store.distance || 0,
        storeSales: store.monthlySales || store.month_sales || 0,
        storeAddress: store.address || store.detail_address || '',
        storePhone: store.phone || store.contact_phone || '',
        businessHours: store.business_hours || '09:00-22:00'
      });
    } catch (e) {
      console.error('加载门店详情失败', e);
    }
  },

  async loadProducts(storeId) {
    try {
      const res = await merchantApi.getProducts(storeId);
      const products = res.data?.list || [];

      // 预处理商品数据
      const processedProducts = products.map(p => ({
        ...p,
        displayImage: p.image || p.cover_image || 'https://picsum.photos/100',
        displayDesc: p.desc || p.description || '',
        displayOriginal: p.original_price || p.original || p.price,
        displaySales: p.sales || p.sold_count || 0
      }));

      this.setData({ products: processedProducts });
    } catch (e) {
      console.error('加载商品失败', e);
    }
  },

  async loadReviews(storeId) {
    try {
      const res = await reviewApi.getMerchantReviews(storeId);
      const reviews = res.data?.list || [];

      // 预处理评价数据
      const processedReviews = reviews.map(r => ({
        ...r,
        displayAvatar: r.avatar || r.user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${r.user || 'user'}`,
        displayUser: r.user || r.user_name || '用户',
        ratingStars: Array(r.rating || 5).fill('★'),
        displayTime: r.time || r.created_at || '',
        displayContent: r.content || r.comment || ''
      }));

      const avgRating = reviews.length > 0
        ? (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1)
        : 5.0;

      this.setData({ reviews: processedReviews, avgRating });
    } catch (e) {
      console.error('加载评价失败', e);
    }
  },

  // 导航
  navigate() {
    const { storeAddress, storeName, store } = this.data;
    if (storeAddress) {
      wx.openLocation({
        latitude: store.latitude || 39.9042,
        longitude: store.longitude || 116.4074,
        name: storeName,
        address: storeAddress
      });
    }
  },

  // 拨打电话
  callPhone() {
    const { storePhone } = this.data;
    if (storePhone) {
      wx.makePhoneCall({ phoneNumber: storePhone });
    }
  },

  // 显示充值页面
  showRecharge() {
    wx.navigateTo({
      url: `/pages/recharge/recharge?storeId=${this.data.storeId}`
    });
  },

  // 显示服务详情
  showServiceDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/service-detail/service-detail?merchantId=${this.data.storeId}&productId=${id}`
    });
  },

  // 购买服务
  buyService(e) {
    const id = e.currentTarget.dataset.id;
    wx.showToast({ title: '加入购物车', icon: 'success' });
  },

  // 图片加载失败
  imageError(e) {
    const { index } = e.currentTarget.dataset;
    console.log('图片加载失败', index, e);
  }
});
