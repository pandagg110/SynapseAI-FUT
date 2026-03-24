// pages/index/task/question.js
import { callCloudContainer } from '../../../api/request'

Page({

  /**
   * 页面的初始数据
   */
  data: {
    questions: [],
    loading: false,
    currentQuestionIndex: 0,
    userAnswers: {},
    showResult: false,
    isPassed: false,
    correctCount: 0,
    totalCount: 0,
    showAnswerResult: false,
    selectedAnswer: '',
    isCorrect: false,
    canSelect: true,
    rewardAmount: 0,
    checkButtonDisabled: true,
    showCheckButton: true,
    showContinueButton: false,
    showGotItButton: false,
    correctAnswerText: '',
    correctAnswer: ''
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.getQuestions()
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
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    this.getQuestions()
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 获取题目列表
   */
  getQuestions() {
    this.setData({ 
      loading: true,
      showResult: false,
      currentQuestionIndex: 0,
      userAnswers: {},
      correctCount: 0,
      totalCount: 0,
      progress: 0
    })
    callCloudContainer('/api/task/quiz/questions', {}, true, 'GET')
      .then((res) => {
        if (res.code === 200) {
          console.log('获取题目成功:', res)
          // 解析options字段并为每个选项生成字母标识
          const questions = (res.data.questions || []).map(question => ({
            ...question,
            options: (typeof question.options === 'string' ? JSON.parse(question.options) : question.options).map((option, index) => ({
              ...option,
              letter: String.fromCharCode(65 + index)
            }))
          }))
          console.log('获取题目成功questions:', questions)
          this.setData({
            questions,
            totalCount: questions.length,
            progress: (1 / questions.length) * 100
          })
        } else {
          wx.showToast({ title: res.message || '获取题目失败', icon: 'none' })
        }
      })
      .catch((err) => {
        console.error('获取题目失败:', err)
        wx.showToast({ title: '网络错误', icon: 'none' })
      })
      .finally(() => {
        this.setData({ loading: false })
        wx.stopPullDownRefresh()
      })
  },

  /**
   * 选择答案
   */
  selectAnswer(e) {
    if (!this.data.canSelect) return
    
    const { questionId, answer } = e.currentTarget.dataset
    // 存储用户答案
    const userAnswers = { ...this.data.userAnswers }
    userAnswers[questionId] = answer
    
    this.setData({
      selectedAnswer: answer,
      userAnswers: userAnswers,
      checkButtonDisabled: false
    })
  },

  /**
   * 检查答案
   */
  checkQuestion() {
    if (this.data.checkButtonDisabled) return
    
    const currentQuestion = this.data.questions[this.data.currentQuestionIndex]
    const isCorrect = this.data.selectedAnswer === currentQuestion.correct_answer
    
    // 获取正确答案的文本
    let correctAnswerText = ''
    if (!isCorrect && currentQuestion.options) {
      const correctOption = currentQuestion.options.find(option => option.letter === currentQuestion.correct_answer)
      correctAnswerText = correctOption ? correctOption.value : ''
    }
    
    this.setData({
      isCorrect: isCorrect,
      showAnswerResult: true,
      canSelect: false,
      showCheckButton: false,
      correctAnswerText: correctAnswerText,
      correctAnswer: currentQuestion.correct_answer
    })
    
    // 计算正确题数
    if (isCorrect) {
      this.setData({
        correctCount: this.data.correctCount + 1,
        showContinueButton: true
      })
    } else {
      this.setData({
        showGotItButton: true
      })
    }
  },

  /**
   * 进入下一题
   */
  nextQuestion() {
    // 只有选择了答案才能进入下一题
    if (!this.data.selectedAnswer) return
    
    const nextIndex = this.data.currentQuestionIndex + 1
    if (nextIndex < this.data.questions.length) {
      // 还有下一题
      this.setData({
        currentQuestionIndex: nextIndex,
        showAnswerResult: false,
        selectedAnswer: '',
        isCorrect: false,
        canSelect: true,
        checkButtonDisabled: true,
        showCheckButton: true,
        showContinueButton: false,
        showGotItButton: false,
        correctAnswerText: '',
        correctAnswer: ''
      })
    } else {
      // 所有题目都答完了，显示结果
      this.showFinalResult()
    }
    this.calculateProgress()
  },

  /**
   * 知道了按钮点击事件
   */
  gotIt() {
    this.nextQuestion()
  },

  /**
   * 获取正确答案的文本
   */
  getCorrectAnswerText(question) {
    if (!question || !question.options || !question.correct_answer) return ''
    const correctOption = question.options.find(option => option.letter === question.correct_answer)
    return correctOption ? correctOption.value : ''
  },

  /**
   * 计算进度
   */
  calculateProgress() {
    const progress = ((this.data.currentQuestionIndex + 1) / this.data.questions.length) * 100
    this.setData({ progress })
  },

  /**
   * 显示最终结果
   */
  showFinalResult() {
    const isPassed = this.data.correctCount >= 3
    
    this.setData({
      showResult: true,
      isPassed: isPassed
    })
    
    // 如果通过，获取奖励
    if (isPassed) {
      this.submitAnswers()
    }
  },

  /**
   * 提交答案
   */
  submitAnswers() {
    const answers = this.data.questions.map((question, index) => ({
      question_id: question.id,
      answer: this.data.userAnswers[question.id] || ''
    }))

    callCloudContainer('/api/task/quiz/submit', { answers })
      .then((res) => {
        if (res.code === 200) {
          console.log('提交答案成功:', res)
          if (res.data.passed) {
            this.setData({
              rewardAmount: res.data.reward_amount
            })
          }
        } else {
          console.error('提交答案失败:', res.message)
        }
      })
      .catch((err) => {
        console.error('提交答案失败:', err)
      })
  },

  /**
   * 完成答题
   */
  completeQuiz() {
    wx.navigateBack()
  },

  /**
   * 阻止点击事件
   */
  stopTap() {
    // 阻止点击事件
  }
})