// components/boothItem/boothItem.js
Component({

  /**
   * 组件的属性列表
   */
  properties: {
    booth: {
      type: Object,
      value: {}
    }
  },

  /**
   * 组件的初始数据
   */
  data: {

  },

  /**
   * 组件的方法列表
   */
  methods: {
    onBoothClick: function() {
      this.triggerEvent('boothClick', { booth: this.properties.booth });
    }
  }
})