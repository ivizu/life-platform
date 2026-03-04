const app = getApp ? getApp() : {};
const API_BASE_URL = 'https://api.ronsir.cn/api';

// 获取Token
function getToken() {
  return wx.getStorageSync('token') || '';
}

// 通用请求函数
function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    const fullUrl = url.startsWith('http') ? url : API_BASE_URL + url;

    const header = {
      'Content-Type': 'application/json',
      ...(getToken() ? { 'Authorization': `Bearer ${getToken()}` } : {}),
      ...(options.header || {})
    };

    // 获取当前页面路径
    const pages = getCurrentPages();
    const currentPage = pages[pages.length - 1];
    const pageName = currentPage ? currentPage.route : 'unknown';

    console.log(`[API][${pageName}] 请求: ${options.method || 'GET'} ${fullUrl}`);
    console.log(`[API][${pageName}] 请求头:`, JSON.stringify(header, null, 2).substring(0, 500));
    if (options.data || options.body) {
      console.log(`[API][${pageName}] 请求体:`, JSON.stringify(options.data || options.body, null, 2).substring(0, 1000));
    }

    wx.request({
      url: fullUrl,
      method: options.method || 'GET',
      header: header,
      data: options.data || options.body,
      success: (res) => {
        console.log(`[API][${pageName}] 响应状态:`, res.statusCode);
        console.log(`[API][${pageName}] 响应数据:`, JSON.stringify(res.data, null, 2).substring(0, 2000));

        if (res.statusCode === 401) {
          wx.removeStorageSync('token');
          const currentPath = currentPage ? currentPage.route : '';
          
          if (currentPath !== 'pages/login/login') {
            wx.showToast({ title: '请先登录', icon: 'none' });
            setTimeout(() => {
              wx.navigateTo({
                url: '/pages/login/login'
              });
            }, 500);
          }
          reject(res.data);
        } else if (res.statusCode >= 500) {
          wx.showToast({ title: '服务器错误', icon: 'none' });
          reject(res.data);
        } else if (res.data && res.data.code !== 200) {
          wx.showToast({ title: res.data.message || '请求失败', icon: 'none' });
          reject(res.data);
        } else {
          resolve(res.data);
        }
      },
      fail: (err) => {
        console.error(`[API][${pageName}] 请求失败:`, err);
        wx.showToast({ title: '网络错误', icon: 'none' });
        reject(err);
      }
    });
  });
}

// 用户模块
const userApi = {
  login: (code) => request('/users/login', {
    method: 'POST',
    data: { code }
  }),

  bindPhone: (phone) => request('/users/bind-phone', {
    method: 'POST',
    data: { phone }
  }),

  getProfile: () => request('/users/profile'),

  updateProfile: (data) => request('/users/profile', {
    method: 'PUT',
    data
  })
};

// 商家模块
const merchantApi = {
  getCategories: () => request('/merchants/categories'),

  getMerchants: (params = {}) => {
    const query = Object.keys(params).map(k => `${k}=${encodeURIComponent(params[k])}`).join('&');
    return request(`/merchants${query ? '?' + query : ''}`);
  },

  getMerchantDetail: (id) => request(`/merchants/${id}`)
};

// 商家管理模块
const merchantAdminApi = {
  // 检查商家状态
  checkMerchantStatus: () => request('/merchant-admin/check'),

  // 商家注册
  registerMerchant: (data) => request('/merchant-admin/register', {
    method: 'POST',
    data
  }),

  // 获取商家信息
  getMerchantInfo: () => request('/merchant-admin/info'),

  // 获取商家详情
  getMerchantDetail: (id) => request(`/merchant-admin/merchants/${id}`),

  // 更新商家信息
  updateMerchantInfo: (merchantId, data) => request(`/merchant-admin/merchants/${merchantId}`, {
    method: 'PUT',
    data
  }),

  // 获取商家统计数据
  getMerchantStats: (merchantId) => request(`/merchant-admin/merchants/${merchantId}/stats`),

  // 获取服务列表
  getServices: (merchantId) => request(`/merchant-admin/merchants/${merchantId}/services`),

  // 获取服务详情
  getServiceDetail: (merchantId, serviceId) => request(`/merchant-admin/merchants/${merchantId}/services/${serviceId}`),

  // 创建服务
  createService: (merchantId, data) => request(`/merchant-admin/merchants/${merchantId}/services`, {
    method: 'POST',
    data
  }),

  // 更新服务
  updateService: (merchantId, serviceId, data) => request(`/merchant-admin/merchants/${merchantId}/services/${serviceId}`, {
    method: 'PUT',
    data
  }),

  // 上下架服务
  toggleProductStatus: (id) => request(`/merchant-admin/products/${id}/toggle-status`, {
    method: 'POST'
  }),

  // 获取员工邀请列表
  getInvites: () => request('/merchant-admin/invites'),

  // 上传图片
  uploadImage: (filePath) => {
    return new Promise((resolve, reject) => {
      const token = wx.getStorageSync('token');
      wx.uploadFile({
        url: API_BASE_URL + '/common/upload',
        filePath: filePath,
        name: 'file',
        header: {
          'Authorization': `Bearer ${token}`
        },
        success: (res) => {
          const data = JSON.parse(res.data);
          if (data.code === 200) {
            resolve(data);
          } else {
            reject(new Error(data.message || '上传失败'));
          }
        },
        fail: reject
      });
    });
  }
};

// 订单模块
const orderApi = {
  getOrders: (params = {}) => {
    const query = Object.keys(params).map(k => `${k}=${encodeURIComponent(params[k])}`).join('&');
    return request(`/orders${query ? '?' + query : ''}`);
  },

  getOrderDetail: (id) => request(`/orders/${id}`)
};

// 购物车模块
const cartApi = {
  getCart: () => request('/cart')
};

// 评价模块
const reviewApi = {
  getSquareReviews: (params = {}) => {
    const query = Object.keys(params).map(k => `${k}=${encodeURIComponent(params[k])}`).join('&');
    return request(`/reviews/square${query ? '?' + query : ''}`);
  },

  getReviewDetail: (id) => request(`/reviews/${id}`)
};

// 管理员模块 - 完全重写
const adminApi = {
  // 获取仪表盘数据
  getDashboard: () => request('/admin/dashboard'),

  // 获取商家详情
  getMerchantDetail: (id) => request(`/admin/merchants/${id}`),

  // 获取待审核商家列表
  getPendingMerchants: (params = {}) => {
    const query = Object.keys(params)
      .filter(k => params[k] !== undefined && params[k] !== '')
      .map(k => `${k}=${encodeURIComponent(params[k])}`)
      .join('&');
    return request(`/admin/merchants/pending${query ? '?' + query : ''}`);
  },
  
  // 获取已审核商家列表
  getApprovedMerchants: (params = {}) => {
    const query = Object.keys(params)
      .filter(k => params[k] !== undefined && params[k] !== '')
      .map(k => `${k}=${encodeURIComponent(params[k])}`)
      .join('&');
    return request(`/admin/merchants/approved${query ? '?' + query : ''}`);
  },
  
  // 获取商家统计
  getMerchantStats: () => request('/admin/merchants/stats'),
  
  // 审核商家
  auditMerchant: (id, status, reason) => request(`/admin/merchants/${id}/audit`, {
    method: 'POST',
    data: { status, reason }
  }),
  
  // 更新商家状态(上线/下线)
  updateMerchantStatus: (id, status) => request(`/admin/merchants/${id}/status`, {
    method: 'PUT',
    data: { status }
  }),
  
  // 获取用户列表
  getUsers: (params = {}) => {
    const query = Object.keys(params)
      .filter(k => params[k] !== undefined && params[k] !== '')
      .map(k => `${k}=${encodeURIComponent(params[k])}`)
      .join('&');
    return request(`/admin/users${query ? '?' + query : ''}`);
  },
  
  // 获取用户统计
  getUserStats: () => request('/admin/users/stats')
};

// 通用API方法
const api = {
  get: (url, params = {}) => {
    const query = Object.keys(params).map(k => `${k}=${encodeURIComponent(params[k])}`).join('&');
    return request(`${url}${query ? '?' + query : ''}`);
  },
  post: (url, data = {}) => request(url, { method: 'POST', data }),
  put: (url, data = {}) => request(url, { method: 'PUT', data }),
  delete: (url, data = {}) => request(url, { method: 'DELETE', data })
};

module.exports = {
  request,
  api,
  userApi,
  merchantApi,
  merchantAdminApi,
  cartApi,
  orderApi,
  reviewApi,
  adminApi
};
