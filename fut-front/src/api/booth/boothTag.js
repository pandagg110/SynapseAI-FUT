import request from '../request';

const boothTagApi = {
  // 获取标签列表
  getTagList: () => {
    return request({
      url: '/admin/boothTag/list',
      method: 'get'
    });
  },
  
  // 创建标签
  createTag: (data) => {
    return request({
      url: '/admin/boothTag/create',
      method: 'post',
      data
    });
  },
  
  // 更新标签
  updateTag: (id, data) => {
    return request({
      url: `/admin/boothTag/${id}`,
      method: 'put',
      data
    });
  },
  
  // 删除标签
  deleteTag: (id) => {
    return request({
      url: `/admin/boothTag/${id}`,
      method: 'delete'
    });
  }
};

export default boothTagApi;