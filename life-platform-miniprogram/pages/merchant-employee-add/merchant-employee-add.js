const { merchantAdminApi } = require('../../utils/api.js');

Page({
  data: {
    merchantId: '',
    roleType: 'staff', // manager, staff, custom
    employee: {
      roleName: '',
      phone: '',
      permissions: {
        verify: true,
        manageService: false,
        manageFinance: false
      }
    }
  },

  onLoad(options) {
    const { merchantId } = options;
    this.setData({ merchantId });
  },

  // 选择角色
  selectRole(e) {
    const { type } = e.currentTarget.dataset;
    let permissions = { ...this.data.employee.permissions };
    let roleName = '';

    if (type === 'manager') {
      permissions = { verify: true, manageService: true, manageFinance: true };
      roleName = '主管';
    } else if (type === 'staff') {
      permissions = { verify: true, manageService: false, manageFinance: false };
      roleName = '店员';
    }

    this.setData({
      roleType: type,
      'employee.roleName': roleName,
      'employee.permissions': permissions
    });
  },

  // 输入角色名称
  onRoleNameInput(e) {
    this.setData({ 'employee.roleName': e.detail.value });
  },

  // 输入手机号
  onPhoneInput(e) {
    this.setData({ 'employee.phone': e.detail.value });
  },

  // 切换权限
  togglePermission(e) {
    const { key } = e.currentTarget.dataset;
    const permissions = { ...this.data.employee.permissions };
    permissions[key] = !permissions[key];
    this.setData({ 'employee.permissions': permissions });
  },

  // 发送邀请
  async sendInvite() {
    const { merchantId, employee, roleType } = this.data;

    if (roleType === 'custom' && !employee.roleName.trim()) {
      wx.showToast({ title: '请输入角色名称', icon: 'none' });
      return;
    }

    if (!employee.phone || !/^1[3-9]\d{9}$/.test(employee.phone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return;
    }

    try {
      wx.showLoading({ title: '发送中...' });

      const data = {
        phone: employee.phone,
        role: roleType === 'custom' ? employee.roleName : (roleType === 'manager' ? '主管' : '店员'),
        roleType: roleType,
        permissions: employee.permissions
      };

      const res = await merchantAdminApi.addEmployee(merchantId, data);
      wx.hideLoading();

      if (res.code === 200) {
        wx.showToast({ title: '邀请已发送', icon: 'success' });
        setTimeout(() => {
          wx.navigateBack();
        }, 1000);
      } else {
        wx.showToast({ title: res.message || '发送失败', icon: 'none' });
      }
    } catch (e) {
      console.error('发送邀请失败', e);
      wx.hideLoading();
      wx.showToast({ title: '发送失败', icon: 'none' });
    }
  },

  // 是否可以保存
  canSave() {
    const { employee, roleType } = this.data;
    const hasRoleName = roleType !== 'custom' || employee.roleName.trim();
    const hasPhone = employee.phone && /^1[3-9]\d{9}$/.test(employee.phone);
    return hasRoleName && hasPhone;
  }
});
