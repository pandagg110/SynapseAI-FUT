import { hi } from 'element-plus/es/locale/index.mjs'

const dashboard = {
  path: '/dashboard',
  name: '数据看板',
  hidden: true,
  component: null,
  meta: {
    title: '数据看板',
    icon: 'DataBoard'
  },
  children: [
    {
      path: 'index',
      name: '核心指标',
      component: () => import('@/views/dashboard/index'),
      meta: {
        title: '核心指标',
        icon: 'TrendCharts'
      }
    },
    {
      path: 'ranking',
      name: '排行榜',
      component: () => import('@/views/dashboard/ranking'),
      meta: {
        title: '排行榜',
        icon: 'Top'
      }
    },
    {
      path: 'export',
      name: '数据导出',
      component: () => import('@/views/dashboard/export'),
      meta: {
        title: '数据导出',
        icon: 'Download'
      }
    }
  ]
}

export default dashboard
