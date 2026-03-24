const ticket = {
  path: '/ticket',
  name: '票务管理',
  component: null,
  meta: {
    title: '票务管理',
    icon: 'Ticket'
  },
  order: 6,
  children: [
    {
      path: 'list',
      name: '票种管理',
      component: () => import('@/views/ticketManage/ticketList'),
      meta: {
        title: '票种管理',
        icon: 'Ticket'
      }
    },
    {
      path: 'order-logs',
      name: '订单日志',
      component: () => import('@/views/ticketManage/orderLogs'),
      meta: {
        title: '订单日志',
        icon: 'Document'
      }
    },
    {
      path: 'vip-gift',
      name: 'VIP赠票',
      component: () => import('@/views/ticketManage/vipGift'),
      meta: {
        title: 'VIP赠票',
        icon: 'Gift'
      }
    },
    {
      path: 'seat-manage',
      name: '座位管理',
      component: () => import('@/views/ticketManage/seatManage'),
      meta: {
        title: '座位管理',
        icon: 'Seat'
      }
    },
    {
      path: 'sms-logs',
      name: '短信记录',
      component: () => import('@/views/ticketManage/smsLogs'),
      meta: {
        title: '短信记录',
        icon: 'Message'
      }
    }
  ]
}

export default ticket
