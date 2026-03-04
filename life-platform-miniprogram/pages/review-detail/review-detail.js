const { reviewApi, merchantApi } = require('../../utils/api.js');

Page({
  data: {
    reviewId: '',
    review: null,
    comments: [],
    loading: true,
    commentText: '',
    isLiked: false
  },

  onLoad(options) {
    const reviewId = options.id;
    if (!reviewId) {
      wx.showToast({ title: '评价ID无效', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ reviewId });
    this.loadReviewDetail();
    this.loadComments();
  },

  // 加载评价详情
  async loadReviewDetail() {
    this.setData({ loading: true });
    
    try {
      // 调用后端API获取评价详情
      const res = await reviewApi.getReviewDetail(this.data.reviewId);
      const data = res.data;

      const review = {
        id: data.id,
        user: data.user,
        avatar: data.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + data.id,
        rating: data.rating,
        content: data.content,
        images: data.images || [],
        time: data.createdAt ? data.createdAt.split(' ')[0] : '',
        likes: data.likes || 0,
        store: data.store ? {
          id: data.store.id,
          name: data.store.name,
          logo: data.store.logo,
          rating: data.store.rating,
          distance: data.store.distance
        } : null
      };

      this.setData({
        review,
        isLiked: data.isLiked || false,
        loading: false
      });
    } catch (e) {
      console.error('加载评价详情失败', e);
      this.setData({ loading: false });
    }
  },

  // 加载评论列表
  async loadComments() {
    try {
      const res = await reviewApi.getReviewComments(this.data.reviewId);
      const commentsData = res.data?.list || [];
      
      const comments = commentsData.map(c => ({
        id: c.id,
        user: c.user,
        avatar: c.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + c.id,
        content: c.content,
        time: c.createdAt ? c.createdAt.split(' ')[0] : '刚刚'
      }));

      this.setData({ comments });
    } catch (e) {
      console.error('加载评论失败', e);
    }
  },

  // 预览图片
  previewImage(e) {
    const { url, urls } = e.currentTarget.dataset;
    wx.previewImage({
      current: url,
      urls: urls || [url]
    });
  },

  // 点赞
  async toggleLike() {
    const { review, isLiked } = this.data;
    if (!review) return;

    // 检查登录
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.navigateTo({ url: '/pages/login/login' });
      return;
    }

    try {
      const res = await reviewApi.likeReview(this.data.reviewId);
      const newLiked = res.data?.liked;
      const newLikes = newLiked ? review.likes + 1 : review.likes - 1;

      this.setData({
        isLiked: newLiked,
        'review.likes': newLikes
      });

      wx.showToast({
        title: newLiked ? '点赞成功' : '取消点赞',
        icon: 'none'
      });
    } catch (e) {
      console.error('点赞失败', e);
    }
  },

  // 输入评论
  onCommentInput(e) {
    this.setData({ commentText: e.detail.value });
  },

  // 提交评论
  async submitComment() {
    const { commentText } = this.data;
    if (!commentText.trim()) {
      wx.showToast({ title: '请输入评论内容', icon: 'none' });
      return;
    }

    // 检查登录
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.navigateTo({ url: '/pages/login/login' });
      return;
    }

    try {
      await reviewApi.submitComment(this.data.reviewId, commentText.trim());
      
      // 重新加载评论列表
      this.loadComments();
      this.setData({ commentText: '' });
      wx.showToast({ title: '评论成功', icon: 'success' });
    } catch (e) {
      console.error('评论失败', e);
    }
  },

  // 跳转到门店详情
  goToStore() {
    const { review } = this.data;
    if (review && review.store) {
      wx.navigateTo({
        url: `/pages/store-detail/store-detail?id=${review.store.id}`
      });
    }
  },

  // 分享
  onShareAppMessage() {
    const { review } = this.data;
    return {
      title: review ? review.content.substring(0, 20) : '评价详情',
      path: `/pages/review-detail/review-detail?id=${this.data.reviewId}`
    };
  }
});
