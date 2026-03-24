// pages/admin/staff.js
import { callCloudContainer } from '../../api/request'

Page({

  /**
   * 页面的初始数据
   */
  data: {
    inputShowModal: false,
    resultShowModal: false,
    boothInfo: null,
    staffInfo: null, // 工作人员信息
    staffType: 'booth', // 工作人员类型：booth=展台工作人员，gift_exchange=礼品兑换工作人员
    stats: {
      today_income: 0,
      today_expense: 0,
      total_transactions: 0
    },
    transactions: [],
    inputValue: '',
    scanType: '', // 'receive' 或 'send'
    scannedUserId: '', // 扫码得到的用户ID
    transactionResult: null, // 交易结果
    taskInfo: null, // 任务信息
    isTaskTransaction: false, // 是否为任务交易码
    giftVerifyResult: null // 礼品核销结果
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.getStaffInfo();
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
    if (this.data.staffType === 'booth') {
      this.getBoothInfo();
      this.getBoothStats();
      this.getBoothTransactions();
    } else {
      this.getGiftStats();
      this.getGiftRecords();
    }
  },

  /**
   * 获取工作人员信息
   */
  getStaffInfo() {
    callCloudContainer('/api/staff/staff-info', {}, true, 'GET')
      .then((res) => {
        console.log('获取工作人员信息成功:', res)
        if (res.code === 200) {
          const staffType = res.data.staff_type || 'booth';
          this.setData({
            staffInfo: res.data,
            staffType: staffType,
            boothInfo: res.data.booth || null
          });
          
          // 根据工作人员类型加载不同数据
          if (staffType === 'booth') {
            this.getBoothStats();
            this.getBoothTransactions();
          } else {
            this.getGiftStats();
            this.getGiftRecords();
          }
        }
      })
      .catch((err) => {
        console.error('获取工作人员信息失败:', err);
      });
  },

  /**
   * 获取工作人员所属展台信息
   */
  getBoothInfo() {
    callCloudContainer('/api/staff/booth-info', {}, true, 'GET')
      .then((res) => {
        console.log('获取展台信息成功:', res)
        if (res.code === 200) {
          this.setData({
            boothInfo: res.data
          });
        }
      })
      .catch((err) => {
        console.error('获取展台信息失败:', err);
      });
  },

  /**
   * 获取展台FUT币交易统计
   */
  getBoothStats() {
    callCloudContainer('/api/staff/booth-stats', {}, true, 'GET')
      .then((res) => {
        if (res.code === 200) {
          console.log('获取交易统计成功:', res)
          this.setData({
            stats: res.data
          });
        }
      })
      .catch((err) => {
        console.error('获取交易统计失败:', err);
      });
  },

  /**
   * 获取展台FUT币交易记录
   */
  getBoothTransactions() {
    callCloudContainer('/api/staff/booth-transactions', {}, true, 'GET')
      .then((res) => {
        if (res.code === 200) {
          console.log('获取交易记录成功:', res)
          this.setData({
            transactions: res.data.transactions || []
          });
        }
      })
      .catch((err) => {
        console.error('获取交易记录失败:', err);
      });
  },

  /**
   * 获取礼品核销统计
   */
  getGiftStats() {
    callCloudContainer('/api/staff/gift-stats', {}, true, 'GET')
      .then((res) => {
        if (res.code === 200) {
          console.log('获取礼品核销统计成功:', res)
          this.setData({
            stats: res.data
          });
        }
      })
      .catch((err) => {
        console.error('获取礼品核销统计失败:', err);
      });
  },

  /**
   * 获取礼品核销记录
   */
  getGiftRecords() {
    callCloudContainer('/api/staff/gift-records', {}, true, 'GET')
      .then((res) => {
        if (res.code === 200) {
          console.log('获取礼品核销记录成功:', res)
          this.setData({
            transactions: res.data.records || []
          });
        }
      })
      .catch((err) => {
        console.error('获取礼品核销记录失败:', err);
      });
  },

  /**
   * 扫码核销礼品
   */
  scanGift() {
    wx.scanCode({
      success: (res) => {
        console.log('扫码结果:', res);
        const qrData = res.result;
        
        callCloudContainer('/api/staff/verify-gift', { exchange_code: qrData }, true, 'POST')
          .then((res) => {
            console.log('核销结果:', res);
            if (res.code === 200) {
              this.setData({
                giftVerifyResult: res.data,
                resultShowModal: true
              });
              // 刷新数据
              this.getGiftStats();
              this.getGiftRecords();
            } else {
              wx.showToast({
                title: res.message || '核销失败',
                icon: 'none'
              });
            }
          })
          .catch((err) => {
            console.error('核销失败:', err);
            wx.showToast({
              title: '核销失败',
              icon: 'none'
            });
          });
      },
      fail: (err) => {
        console.error('扫码失败:', err);
        wx.showToast({
          title: '扫码失败',
          icon: 'none'
        });
      }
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
   * 切换用户身份
   */
  toggleRole() {
    wx.switchTab({ url: '/pages/my/index' })
  },

  /**
   * 关闭输入弹窗
   */
  closeInputModal() {
    this.setData({
      inputShowModal: false,
      isTaskTransaction: false,
      inputValue: '',
      taskInfo: null
    })
  },

  /**
   * 关闭结果弹窗
   */
  closeResultModal() {
    this.setData({
      resultShowModal: false,
      isTaskTransaction: false,
      inputValue: '',
      taskInfo: null,
      giftVerifyResult: null
    })
  },

  /**
   * 关闭所有弹窗
   */
  returnModal() {
    this.setData({
      inputShowModal: false,
      resultShowModal: false,
      isTaskTransaction: false,
      inputValue: '',
      taskInfo: null
    })
  },

  /**
   * 处理键盘按钮点击
   */
  handleKeyboardClick(e) {
    const value = e.currentTarget.dataset.value;
    if (!value) return;
    
    // 限制输入长度不超过5位
    if (this.data.inputValue.length >= 4) return;
    
    // 不支持小数点输入
    if (value === '.') return;
    
    // 输入的第一位不能是0
    if (this.data.inputValue === '' && value === '0') return;
    
    // 处理数字输入
    this.setData({
      inputValue: this.data.inputValue + value
    });
  },

  /**
   * 处理退格键点击
   */
  handleBackspace() {
    if (this.data.inputValue.length > 0) {
      this.setData({
        inputValue: this.data.inputValue.slice(0, -1)
      });
    }
  },

  /**
   * 扫码收币
   */
  scanReceiveCoin() {
    wx.scanCode({
      success: (res) => {
        console.log('扫码结果:', res);
        try {
          // 解析二维码数据（JSON格式）
          const qrData = JSON.parse(res.result);
          if (qrData.user_id && qrData.type === 'fut_coin_transaction') {
            // 检查二维码是否过期（60秒）
            const now = Date.now();
            if (now - qrData.timestamp > 60000) {
              wx.showToast({
                title: '交易码已过期',
                icon: 'none'
              });
              return;
            }
            
            // 处理任务信息
            // 检查是否为消费码（收币不能使用奖励任务码，需要根据任务类型判断）
            if (qrData.coin_type && qrData.coin_type !== 'consume') {
              wx.showToast({
                title: '这不是正确的消费码',
                icon: 'none',
                duration: 3000
              });
              return;
            }
            
            // 处理消费任务信息
            const taskInfo = qrData.task_id ? {
              task_id: qrData.task_id,
              task_name: qrData.task_name,
              task_amount: qrData.task_amount,
              booth_id: qrData.booth_id
            } : null;
            
            // 检查任务所属展台权限
            if (taskInfo && taskInfo.booth_id) {
              // 直接通过二维码中的booth_id与工作人员所属的展台进行比较
              const { boothInfo } = this.data;
              if (boothInfo && boothInfo.id) {
                if (taskInfo.booth_id !== boothInfo.id.toString()) {
                  wx.showToast({
                    title: '无权限操作该任务',
                    icon: 'none'
                  });
                  return;
                }
              }
            }
            
            // 如果是消费任务码，设置金额不可编辑
            const isTaskReceive = taskInfo && taskInfo.task_amount > 0;
            
            this.setData({
              scanType: 'receive',
              scannedUserId: qrData.user_id,
              taskInfo: taskInfo,
              isTaskTransaction: isTaskReceive,
              inputShowModal: true,
              inputValue: taskInfo?.task_amount ? taskInfo.task_amount.toString() : ''
            });
          } else {
            wx.showToast({
              title: '无效的交易码',
              icon: 'none'
            });
          }
        } catch (error) {
          console.error('解析交易码失败:', error);
          wx.showToast({
            title: '无效的交易码',
            icon: 'none'
          });
        }
      },
      fail: (err) => {
        console.error('扫码失败:', err);
        wx.showToast({
          title: '扫码失败',
          icon: 'none'
        });
      }
    });
  },

  /**
   * 扫码发币
   */
  scanSendCoin() {
    wx.scanCode({
      success: (res) => {
        console.log('扫码结果:', res);
        try {
          // 解析二维码数据（JSON格式）
          const qrData = JSON.parse(res.result);
          if (qrData.user_id && qrData.type === 'fut_coin_transaction') {
            // 检查二维码是否过期（60秒）
            const now = Date.now();
            if (now - qrData.timestamp > 60000) {
              wx.showToast({
                title: '交易码已过期',
                icon: 'none'
              });
              return;
            }
            
            // 检查是否为参与任务的交易码
            if (!qrData.task_id) {
              wx.showToast({
                title: '不是任务奖励码，不能发币',
                icon: 'none',
                duration: 3000
              });
              return;
            }
            
            // 检查是否为奖励任务码（发币只能使用奖励任务码）
            if (qrData.coin_type !== 'reward') {
              wx.showToast({
                title: '这不是正确的奖励码',
                icon: 'none',
                duration: 3000
              });
              return;
            }
            
            // 处理任务信息
            const taskInfo = {
              task_id: qrData.task_id,
              task_name: qrData.task_name,
              task_amount: qrData.task_amount,
              booth_id: qrData.booth_id
            };
            
            // 检查任务所属展台权限
            if (taskInfo && taskInfo.booth_id) {
              // 直接通过二维码中的booth_id与工作人员所属的展台进行比较
              const { boothInfo } = this.data;
              if (boothInfo && boothInfo.id) {
                if (taskInfo.booth_id !== boothInfo.id.toString()) {
                  wx.showToast({
                    title: '无权限操作该任务',
                    icon: 'none'
                  });
                  return;
                }
              }
            }
            
            this.setData({
              scanType: 'send',
              scannedUserId: qrData.user_id,
              taskInfo: taskInfo,
              isTaskTransaction: true,
              inputShowModal: true,
              inputValue: taskInfo?.task_amount ? taskInfo.task_amount.toString() : ''
            });
          } else {
            wx.showToast({
              title: '无效的交易码',
              icon: 'none'
            });
          }
        } catch (error) {
          console.error('解析交易码失败:', error);
          wx.showToast({
            title: '无效的交易码',
            icon: 'none'
          });
        }
      },
      fail: (err) => {
        console.error('扫码失败:', err);
        wx.showToast({
          title: '扫码失败',
          icon: 'none'
        });
      }
    });
  },

  /**
   * 处理确认按钮点击
   */
  handleConfirm() {
    const amount = parseInt(this.data.inputValue);
    if (!amount || amount <= 0) {
      wx.showToast({
        title: '请输入有效的金额',
        icon: 'none'
      });
      return;
    }

    // 检查任务信息
    if (this.data.taskInfo) {
      if (amount !== this.data.taskInfo.task_amount) {
        wx.showToast({
          title: '金额与任务设置不一致',
          icon: 'none'
        });
        return;
      }
    }

    const url = this.data.scanType === 'receive' ? '/api/staff/receive-coin' : '/api/staff/send-coin';
    const data = {
      user_id: this.data.scannedUserId,
      amount: amount,
      task_id: this.data.taskInfo?.task_id,
      task_name: this.data.taskInfo?.task_name
    };

    callCloudContainer(url, data, true, 'POST')
      .then((res) => {
        console.log('交易结果:', res);
        if (res.code === 200) {
          this.setData({
            transactionResult: res.data,
            inputShowModal: false,
            resultShowModal: true
          });
          // 刷新数据
          this.getBoothStats();
          this.getBoothTransactions();
        } else {
          wx.showToast({
            title: res.message || '交易失败',
            icon: 'none'
          });
        }
      })
      .catch((err) => {
        console.error('交易失败:', err);
        wx.showToast({
          title: '交易失败',
          icon: 'none'
        });
      });
  }
})