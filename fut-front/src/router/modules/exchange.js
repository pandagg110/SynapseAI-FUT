const exchange = {
  path: '/exchangeManage',
  name: '兑换管理',
  component: null,
  meta: {
    title: '兑换管理',
    icon: 'Gift'
  },
  children: [
    {
      path: 'giftList',
      name: '礼物管理',
      component: () => import('@/views/exchangeManage/giftList'),
      meta: {
        title: '礼物管理',
        icon: 'Goods'
      }
    },
    {
      path: 'exchangeRecord',
      name: '兑换记录',
      component: () => import('@/views/exchangeManage/exchangeRecord'),
      meta: {
        title: '兑换记录',
        icon: 'List'
      }
    },
    {
      path: 'cdkList',
      name: '兑换CDK',
      component: () => import('@/views/exchangeManage/cdkList'),
      meta: {
        title: '兑换CDK',
        icon: 'Key'
      }
    },
    {
      path: 'sendFutCoin',
      name: '发FUT币',
      component: () => import('@/views/exchangeManage/sendFutCoin'),
      meta: {
        title: '发FUT币',
        icon: 'Coin'
      }
    }
  ]
}

export default exchange