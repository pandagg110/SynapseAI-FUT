const menu = {
  path: '/taskManage',
  name: '任务管理',
  component: null,
  meta: {
    title: '任务管理',
    icon: 'Task'
  },
  children: [
    {
      path: 'taskList',
      name: '任务列表',
      component: () => import('@/views/taskManage/taskList'),
      meta: {
        title: '任务列表',
        icon: 'List'
      }
    },
    {
      path: 'checkinLog',
      name: '签到日志',
      component: () => import('@/views/taskManage/checkinLog'),
      meta: {
        title: '签到日志',
        icon: 'DataAnalysis'
      }
    },
    {
      path: 'taskForm',
      name: '任务配置',
      hidden: true,
      component: () => import('@/views/taskManage/taskForm'),
      meta: {
        title: '任务配置',
        icon: 'Form'
      }
    }
  ]
}

export default menu
