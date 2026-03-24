const questionBank = {
  path: '/questionBankManage',
  name: '题库管理',
  component: null,
  meta: {
    title: '题库管理',
    icon: 'Document'
  },
  children: [
    {
      path: 'questionList',
      name: '题目列表',
      component: () => import('@/views/questionBankManage/questionList'),
      meta: {
        title: '题目列表',
        icon: 'List'
      }
    },
    {
      path: 'questionForm',
      name: '题目配置',
      hidden: true,
      component: () => import('@/views/questionBankManage/questionForm'),
      meta: {
        title: '题目配置',
        icon: 'Form'
      }
    },
    {
      path: 'quizConfig',
      name: '抽题规则配置',
      hidden: true,
      component: () => import('@/views/questionBankManage/quizConfig'),
      meta: {
        title: '抽题规则配置',
        icon: 'Setting'
      }
    }
  ]
}

export default questionBank
