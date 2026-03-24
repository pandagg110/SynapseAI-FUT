const boothTask = {
  path: '/boothTaskManage',
  name: '展台任务管理',
  component: null,
  meta: {
    title: '展台任务管理',
    icon: 'Location'
  },
  children: [
    {
      path: 'boothList',
      name: '展台列表',
      component: () => import('@/views/boothTaskManage/boothList'),
      meta: {
        title: '展台列表',
        icon: 'List'
      }
    },
    {
      path: 'taskList',
      name: '展台任务',
      component: () => import('@/views/boothTaskManage/taskList'),
      hidden: true,
      meta: {
        title: '展台任务',
        icon: 'Task'
      }
    },
    {
      path: 'agenda',
      name: '大会议程',
      component: () => import('@/views/taskManage/agenda'),
      meta: {
        title: '大会议程',
        icon: 'Calendar'
      }
    },
    {
      path: 'boothLocation',
      name: '展位位置',
      component: () => import('@/views/boothTaskManage/boothLocation'),
      meta: {
        title: '展位位置',
        icon: 'Map'
      }
    },
    {
      path: 'boothTag',
      name: '标签管理',
      component: () => import('@/views/boothTaskManage/boothTag'),
      meta: {
        title: '标签管理',
        icon: 'Tag'
      }
    },
    {
      path: 'guide',
      name: '参会指南',
      component: () => import('@/views/boothTaskManage/guide'),
      meta: {
        title: '参会指南',
        icon: 'Document'
      }
    }
  ]
}

export default boothTask
