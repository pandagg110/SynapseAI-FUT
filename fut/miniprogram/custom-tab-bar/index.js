// 自定义tabBar组件
Component({
  data: {
    selected: 0,
    list: [
      {
        pagePath: "/pages/index/index",
        text: "首页"
      },
      {
        pagePath: "/pages/fut/fut",
        text: "FUT币"
      },
      {
        pagePath: "/pages/my/index",
        text: "个人"
      }
    ]
  },
  attached() {
    // 组件生命周期函数
  },
  methods: {
    switchTab(e) {
      const index = e.currentTarget.dataset.index;
      const url = this.data.list[index].pagePath;
      wx.switchTab({ url });
      this.setData({
        selected: index
      });
    }
  }
});