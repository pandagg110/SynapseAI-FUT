// pages/index/boothList.js
import { callCloudContainer } from '../../api/request'

Page({

  /**
   * 页面的初始数据
   */
  data: {
    currentBoothIndex: 0,
    dateList: [
      {
        name: '展位列表'
      },
      {
        name: '展位位置'
      }
    ],
    boothList: [],
    locationImage: '',
    loading: false,
    loadingMore: false,
    page: 1,
    pageSize: 10,
    hasMore: true
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.setData({
      type: options.type || ''
    })
    this.getBoothList()
    this.getLocationImage()
  },

  /**
   * 获取展位位置图片
   */
  getLocationImage() {
    callCloudContainer('/api/booth/location', {}, true, 'GET')
      .then((res) => {
        console.log('获取展位位置图片成功:', res)
        if (res.code === 200) {
          this.setData({
            locationImage: res.data.location_image || ''
          })
        }
      })
      .catch((err) => {
        console.error('获取展位位置图片失败:', err)
      })
  },

  /**
   * 返回上一页
   */
  goBack() {
    wx.navigateBack()
  },

  /**
   * 切换日期
   */
  switchBooth(e) {
    const index = e.currentTarget.dataset.index
    this.setData({
      currentBoothIndex: index
    })
  },

  /**
   * 图片预览
   */
  previewImg(e) {
    const img = e.target.dataset?.url
    wx.previewImage({
      urls: [img]
    })
  },

  /**
   * 展台项点击事件
   */
  onBoothClick(e) {
    const booth = e.detail.booth
    console.log('点击展台:', booth)
    wx.navigateTo({
      url: '/pages/index/boothDetail?id=' + booth.id
    })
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
   * scroll-view 滚动到底部事件
   */
  onScrollToLower() {
    console.log('scroll-view 滚动到底部事件')
    // 只在展位列表标签页触发加载更多
    if (this.data.currentBoothIndex === 0) {
      this.getBoothList(true)
    }
  },

  /**
   * 获取展台列表
   */
  getBoothList(isLoadMore = false) {
    if (isLoadMore) {
      if (this.data.loadingMore || !this.data.hasMore) return
      this.setData({ loadingMore: true })
    } else {
      this.setData({ loading: true, page: 1, hasMore: true })
    }
    
    const params = {
      type: this.data.type,
      page: isLoadMore ? this.data.page + 1 : 1,
      pageSize: this.data.pageSize
    }
    console.log('获取展台列表参数:', params)
    callCloudContainer('/api/booth/list', params, true, 'GET')
      .then((res) => {
        console.log('获取展台列表成功:', res)
        if (res.code === 200) {
          let booths = res.data.booths || []
          
          // 如果是任务类型，筛选集章点并排序
          if (this.data.type === 'task') {
            // 分离已集章和未集章的展台
            const stampedBooths = []
            const unstampedBooths = []
            
            booths.forEach(booth => {
              if (booth.stamped) {
                stampedBooths.push(booth)
              } else {
                unstampedBooths.push(booth)
              }
            })
            
            // 合并结果，未集章的在前，已集章的在后
            booths = [...unstampedBooths, ...stampedBooths]
          }
          
          let newBoothList = []
          if (isLoadMore) {
            newBoothList = [...this.data.boothList, ...booths]
          } else {
            newBoothList = booths
          }
          
          console.log('筛选后的展台列表:', booths)
          this.setData({
            boothList: newBoothList,
            page: isLoadMore ? this.data.page + 1 : 1,
            hasMore: booths.length === this.data.pageSize
          })
          console.log('筛选后的展台列表2:', this.data.boothList)
        } else {
          wx.showToast({ title: res.message || '获取展台列表失败', icon: 'none' })
        }
      })
      .catch((err) => {
        console.error('获取展台列表失败:', err)
        wx.showToast({ title: '网络错误', icon: 'none' })
      })
      .finally(() => {
        this.setData({ loading: false, loadingMore: false })
        wx.stopPullDownRefresh()
      })
  }
})