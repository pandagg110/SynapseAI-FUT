// pages/index/ticket/ticketDetail.js
import userApi from '../../../api/user'
import { callCloudContainer } from '../../../api/request'

Page({

  /**
   * 页面的初始数据
   */
  data: {
    order: null,
    maskedPhone: '',
    loading: true,
    canRefund: true,
    refundAmount: 0,
    refundPercentage: 100
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    const { orderId } = options
    if (orderId) {
      this.getOrderDetail(orderId)
    }
    // 检查是否在允许退款的时间范围内
    this.setData({
      canRefund: this.checkRefundTime()
    });
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 检查是否在允许退款的时间范围内
    this.setData({
      canRefund: this.checkRefundTime()
    });
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 获取订单详情
   */
  getOrderDetail(orderId) {
    this.setData({ loading: true })
    userApi.getOrderDetail(orderId)
      .then((res) => {
        if (res.code === 200) {
          console.log('获取订单详情成功:', res)
          this.setData({
            order: res.data.order,
            maskedPhone: this.maskPhone(res.data.order.phone),
            loading: false
          })
        } else {
          wx.showToast({
            title: res.message || '获取订单详情失败',
            icon: 'none'
          })
          this.setData({ loading: false })
        }
      })
      .catch((err) => {
        console.error('获取订单详情失败:', err)
        wx.showToast({
          title: '获取订单详情失败',
          icon: 'none'
        })
        this.setData({ loading: false })
      })
  },

  /**
   * 复制订单号
   */
  copyOrderId(e) {
    const orderId = e.currentTarget.dataset.orderId
    wx.setClipboardData({
      data: orderId,
      success: function(res) {
        wx.showToast({
          title: '复制成功',
          icon: 'success'
        })
      },
      fail: function(err) {
        wx.showToast({
          title: '复制失败',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 再次购买
   */
  buyAgain() {
    wx.navigateTo({ url: '/pages/index/ticket/ticket' })
  },

  /**
   * 电话号码掩码处理
   */
  maskPhone(phone) {
    if (!phone || phone.length < 11) return phone;
    return phone.substring(0, 3) + '****' + phone.substring(7);
  },

  /**
   * 跳转到我的票页
   */
  goMyTicket() {
    wx.navigateTo({
      url: '/pages/index/ticket/myTicket'
    });
  },


  /**
   * 显示退款确认弹窗
   */
  onShowRefundModal(e) {
    // 检查是否在允许退款的时间范围内
    if (!this.checkRefundTime()) {
      wx.showToast({
        title: '退款时间已过，无法申请退款',
        icon: 'none'
      });
      return;
    }

    console.log('显示退款确认弹窗')
    const order = this.data.order;
    // 计算退款金额和比例
    const { amount, percentage } = this.calculateRefundAmount(order.total_amount);
    console.log('计算退款金额和比例:', amount, percentage)
    this.setData({
      showRefundModal: true,
      refundAmount: amount,
      refundPercentage: percentage
    });
  },

  /**
   * 关闭退款确认弹窗
   */
  closeRefundModal() {
    this.setData({
      showRefundModal: false
    });
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation() {
    // 阻止事件冒泡，防止点击弹窗内容关闭弹窗
  },

  /**
   * 显示退票规则
   */
  showRefundRule() {
    wx.navigateTo({ url: '/pages/protocal/ticketProtocal' });
  },

  /**
   * 计算退款金额和比例
   */
  calculateRefundAmount(amount) {
    const now = new Date();
    const fullRefundDeadline = new Date('2026-04-01T24:00:00');
    const halfRefundDeadline = new Date('2026-04-07T12:00:00');
    
    if (now <= fullRefundDeadline) {
      // 4月1日24:00前，全额退款
      return { amount, percentage: 100 };
    } else if (now > fullRefundDeadline && now <= halfRefundDeadline) {
      // 4月2日00:00到4月7日12:00前，退50%
      const halfAmount = Math.floor(amount * 0.5);
      return { amount: halfAmount, percentage: 50 };
    } else {
      // 4月7日12:00后，不允许退款
      return { amount: 0, percentage: 0 };
    }
  },

  /**
   * 检查是否在允许退款的时间范围内
   */
  checkRefundTime() {
    const now = new Date();
    const refundDeadline = new Date('2026-04-07T12:00:00');
    return now < refundDeadline;
  },

  /**
   * 提交退款申请
   */
  submitRefund() {
    // 检查是否在允许退款的时间范围内
    if (!this.checkRefundTime()) {
      wx.showToast({
        title: '退款时间已过，无法申请退款',
        icon: 'none'
      });
      return;
    }

    const orderId = this.data.order.id;
    if (!orderId) {
      wx.showToast({
        title: '订单信息错误',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({
      title: '处理中...'
    });

    // 调用退款接口
    callCloudContainer('/api/ticket/refund', {
      order_id: orderId,
      refund_fee: this.data.refundAmount,
      refund_desc: '用户申请退款',
      ticket_name: this.data.order.ticket_name
    }, true, 'POST')
      .then((res) => {
        console.log('退款申请返回:', res)
        wx.hideLoading();
        if (res.code === 200) {
          wx.showToast({
            title: '退款申请提交成功',
            icon: 'success'
          });
          this.closeRefundModal();
          // 刷新订单详情
          this.getOrderDetail(orderId)
        } else {
          wx.showToast({
            title: res.message || '退款申请失败',
            icon: 'none'
          });
        }
      })
      .catch((err) => {
        wx.hideLoading();
        console.error('退款申请失败:', err);
        wx.showToast({
          title: err.message || '退款申请失败',
          icon: 'none'
        });
      });
  },
})