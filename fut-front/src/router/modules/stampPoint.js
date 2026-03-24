const stampPoint = {
  path: '/stampPointManage',
  name: '集章点管理',
  hidden: true,
  component: null,
  meta: {
    title: '集章点管理',
    icon: 'Collection'
  },
  children: [
    {
      path: 'stampList',
      name: '集章点列表',
      component: () => import('@/views/stampPointManage/stampList'),
      meta: {
        title: '集章点列表',
        icon: 'List'
      }
    },
    {
      path: 'stampRule',
      name: '集章规则配置',
      component: () => import('@/views/stampPointManage/stampRule'),
      meta: {
        title: '集章规则配置',
        icon: 'Setting'
      }
    }
  ]
}

export default stampPoint
