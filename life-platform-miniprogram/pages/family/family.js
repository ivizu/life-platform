const { familyApi } = require('../../utils/api.js');

const RELATION_MAP = {
  'spouse': '配偶',
  'parent': '父母',
  'child': '子女',
  'sibling': '兄弟姐妹',
  'other': '其他'
};

Page({
  data: {
    members: [],
    relations: [],
    showAddModal: false,
    showEditModal: false,
    editingMember: null,
    form: {
      name: '',
      phone: '',
      relation: '',
      remark: ''
    },
    selectedRelationLabel: ''
  },

  onLoad() {
    this.loadRelations();
    this.loadMembers();
  },

  onShow() {
    this.loadMembers();
  },

  // 加载关系类型
  async loadRelations() {
    try {
      const res = await familyApi.getRelations();
      // 后端返回格式: { code: 0, message: 'success', data: [...] }
      const relations = res.data || [];
      this.setData({ relations });
      console.log('关系列表加载成功:', relations);
    } catch (e) {
      console.error('加载关系类型失败', e);
      // 如果API失败，使用默认关系列表
      const defaultRelations = [
        { value: 'spouse', label: '配偶' },
        { value: 'parent', label: '父母' },
        { value: 'child', label: '子女' },
        { value: 'sibling', label: '兄弟姐妹' },
        { value: 'other', label: '其他' }
      ];
      this.setData({ relations: defaultRelations });
    }
  },

  // 加载家庭成员
  async loadMembers() {
    try {
      wx.showLoading({ title: '加载中...' });
      const res = await familyApi.getMembers();
      wx.hideLoading();

      // 后端返回格式: { code: 0, message: 'success', data: { items: [...], total: n } }
      const responseData = res.data || {};
      const members = (responseData.items || []).map(member => ({
        ...member,
        relationText: RELATION_MAP[member.relation] || '其他'
      }));

      this.setData({ members });
    } catch (e) {
      wx.hideLoading();
      console.error('加载家庭成员失败', e);
      // 不显示toast，避免影响用户体验
      this.setData({ members: [] });
    }
  },

  // 显示添加弹窗
  showAddModal() {
    this.setData({
      showAddModal: true,
      form: {
        name: '',
        phone: '',
        relation: '',
        remark: ''
      },
      selectedRelationLabel: ''
    });
  },

  // 隐藏添加弹窗
  hideAddModal() {
    this.setData({ showAddModal: false });
  },

  // 显示编辑弹窗
  showEditModal(e) {
    const member = e.currentTarget.dataset.member;
    const relation = this.data.relations.find(r => r.value === member.relation);
    this.setData({
      showEditModal: true,
      editingMember: member,
      form: {
        name: member.name,
        phone: member.phone || '',
        relation: member.relation,
        remark: member.remark || ''
      },
      selectedRelationLabel: relation ? relation.label : ''
    });
  },

  // 隐藏编辑弹窗
  hideEditModal() {
    this.setData({ showEditModal: false, editingMember: null });
  },

  // 输入处理
  onInputName(e) {
    this.setData({ 'form.name': e.detail.value });
  },
  onInputPhone(e) {
    this.setData({ 'form.phone': e.detail.value });
  },
  onInputRemark(e) {
    this.setData({ 'form.remark': e.detail.value });
  },

  // 选择关系
  onSelectRelation(e) {
    const index = e.detail.value;
    const relation = this.data.relations[index];
    this.setData({
      'form.relation': relation.value,
      selectedRelationLabel: relation.label
    });
  },

  // 添加成员
  async addMember() {
    const { form } = this.data;

    if (!form.name.trim()) {
      wx.showToast({ title: '请输入姓名', icon: 'none' });
      return;
    }
    if (!form.relation) {
      wx.showToast({ title: '请选择关系', icon: 'none' });
      return;
    }

    try {
      wx.showLoading({ title: '添加中...' });
      await familyApi.addMember({
        name: form.name.trim(),
        phone: form.phone.trim(),
        relation: form.relation,
        remark: form.remark.trim()
      });
      wx.hideLoading();

      wx.showToast({ title: '添加成功', icon: 'success' });
      this.hideAddModal();
      this.loadMembers();
    } catch (e) {
      wx.hideLoading();
      console.error('添加成员失败', e);
      wx.showToast({ title: e.message || '添加失败', icon: 'none' });
    }
  },

  // 更新成员
  async updateMember() {
    const { form, editingMember } = this.data;

    if (!form.name.trim()) {
      wx.showToast({ title: '请输入姓名', icon: 'none' });
      return;
    }
    if (!form.relation) {
      wx.showToast({ title: '请选择关系', icon: 'none' });
      return;
    }

    try {
      wx.showLoading({ title: '保存中...' });
      await familyApi.updateMember(editingMember.id, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        relation: form.relation,
        remark: form.remark.trim()
      });
      wx.hideLoading();

      wx.showToast({ title: '保存成功', icon: 'success' });
      this.hideEditModal();
      this.loadMembers();
    } catch (e) {
      wx.hideLoading();
      console.error('更新成员失败', e);
      wx.showToast({ title: e.message || '保存失败', icon: 'none' });
    }
  },

  // 删除成员
  deleteMember(e) {
    const member = e.currentTarget.dataset.member;

    wx.showModal({
      title: '确认删除',
      content: `确定要删除成员"${member.name}"吗？`,
      confirmColor: '#ff6b6b',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '删除中...' });
            await familyApi.deleteMember(member.id);
            wx.hideLoading();

            wx.showToast({ title: '删除成功', icon: 'success' });
            this.loadMembers();
          } catch (e) {
            wx.hideLoading();
            console.error('删除成员失败', e);
            wx.showToast({ title: e.message || '删除失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 跳转到共享管理
  goToShare() {
    wx.navigateTo({
      url: '/pages/family-share/family-share'
    });
  }
});
