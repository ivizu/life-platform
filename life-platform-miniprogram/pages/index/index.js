const { merchantApi, reviewApi } = require('../../utils/api.js');

Page({
  data: {
    currentFilter: 'all',
    reviews: [],
    stores: [],
    loading: true
  },

  onLoad() {
    this.loadData();
  },

  onPullDownRefresh() {
    this.loadData().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  async loadData() {
    this.setData({ loading: true });

    try {
      // 从后端获取广场评价列表
      const reviewRes = await reviewApi.getSquareReviews();
      const reviewsData = reviewRes.data?.list || [];

      // 预处理评价数据
      const reviews = reviewsData.map(r => {
        const imageList = r.images || [];
        // 确保头像有默认值
        let avatarUrl = r.avatar;
        if (!avatarUrl || avatarUrl === '' || avatarUrl === 'null' || avatarUrl === 'undefined') {
          avatarUrl = '/images/default-avatar.png';
        }
        return {
          id: r.id,
          user: r.user || '匿名用户',
          avatar: avatarUrl,
          rating: r.rating || 5,
          ratingStars: Array(r.rating || 5).fill('★'),
          content: r.content || '',
          hasImages: imageList.length > 0,
          imageList: imageList,
          time: r.createdAt ? r.createdAt.split(' ')[0] : '',
          likes: r.likes || 0,
          liked: false,
          store: r.store ? {
            id: r.store.id,
            logo: r.store.logo || '',
            name: r.store.name || '未知门店',
            rating: r.store.rating || 5,
            distance: r.store.distance || 0
          } : null
        };
      });

      this.setData({
        reviews,
        loading: false
      });
    } catch (e) {
      console.error('加载数据失败', e);
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  // 图片加载失败
  imageError(e) {
    console.log('图片加载失败', e);
  },

  // 筛选
  filterSquare(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ currentFilter: type });
    this.loadData();
  },

  // 显示评价详情
  showReviewDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/review-detail/review-detail?id=${id}`
    });
  },

  // 跳转到附近的店
  goToNearbyStores() {
    wx.navigateTo({
      url: '/pages/nearby-stores/nearby-stores'
    });
  },

  // 显示门店详情
  showStoreDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/store-detail/store-detail?id=${id}`
    });
  },

  // 点赞
  toggleLike(e) {
    const id = e.currentTarget.dataset.id;
    const { reviews } = this.data;
    const review = reviews.find(r => r.id === id);
    if (review) {
      review.liked = !review.liked;
      review.likes = review.liked ? (review.likes + 1) : (review.likes - 1);
      this.setData({ reviews });
    }
  },

  // 分享
  shareReview(e) {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
  },

  // 分享给朋友
  onShareAppMessage(res) {
    if (res.from === 'button') {
      const id = res.target.dataset.id;
      const review = this.data.reviews.find(r => r.id === id);
      return {
        title: review ? review.content.substring(0, 20) : '发现好店',
        path: `/pages/index/index?reviewId=${id}`
      };
    }
    return {
      title: '发现好店 - 本地生活服务平台',
      path: '/pages/index/index'
    };
  },

  // 分享到朋友圈
  onShareTimeline() {
    return {
      title: '发现好店 - 本地生活服务平台',
      query: ''
    };
  }
});
