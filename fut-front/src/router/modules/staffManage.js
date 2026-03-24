const staffManage = {
  path: '/staffManage',
  name: '人员权限管理',
  component: null,
  meta: {
    title: '人员权限管理',
    icon: 'User'
  },
  children: [
    {
      path: 'userList',
      name: '用户列表',
      component: () => import('@/views/userManage/userList'),
      meta: {
        title: '用户列表',
        icon: 'List'
      }
    },
    {
      path: 'staffList',
      name: '工作人员列表',
      component: () => import('@/views/staffManage/staffList'),
      meta: {
        title: '工作人员列表',
        icon: 'List'
      }
    },
    {
      path: 'blacklist',
      name: '黑名单',
      component: () => import('@/views/staffManage/blacklist'),
      meta: {
        title: '黑名单',
        icon: 'List'
      }
    }
  ]
}

export default staffManage
