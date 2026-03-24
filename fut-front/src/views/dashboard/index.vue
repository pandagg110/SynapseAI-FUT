<template>
  <div class="dashboard">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>核心指标</span>
          <el-button type="primary" @click="refreshData">
            <el-icon><Refresh /></el-icon>
            刷新数据
          </el-button>
        </div>
      </template>
      
      <!-- 实时刷新提示 -->
      <div class="refresh-tip">
        <el-icon><Clock /></el-icon>
        <span>数据每30秒自动刷新</span>
        <span class="last-refresh">最后刷新时间：{{ lastRefreshTime }}</span>
      </div>
      
      <!-- 核心指标卡片 -->
      <div class="stats-section">
        <!-- 票务区 -->
        <el-card shadow="hover" class="stats-card">
          <template #header>
            <div class="card-title">
              <el-icon><Tickets /></el-icon>
              <span>票务区</span>
            </div>
          </template>
          <div class="stats-grid">
            <el-statistic title="今日销售额" :value="ticketStats.todaySales" suffix="元" />
            <el-statistic title="总销售额" :value="ticketStats.totalSales" suffix="元" />
            <el-statistic title="入场人数" :value="ticketStats.entryCount" />
            <el-statistic title="入场率" :value="ticketStats.entryRate" suffix="%" />
          </div>
          <div class="ticket-type-stats">
            <h4>各票种销量</h4>
            <el-table :data="ticketStats.ticketTypeStats" style="width: 100%">
              <el-table-column prop="ticketType" label="票种" width="120" />
              <el-table-column prop="count" label="销量" width="100" />
              <el-table-column prop="sales" label="销售额" width="120" />
            </el-table>
          </div>
        </el-card>
        
        <!-- FUT币区 -->
        <el-card shadow="hover" class="stats-card">
          <template #header>
            <div class="card-title">
              <el-icon><Coin /></el-icon>
              <span>FUT币区</span>
            </div>
          </template>
          <div class="stats-grid">
            <el-statistic title="总发行量" :value="futCoinStats.totalIssued" suffix="FUT" />
            <el-statistic title="总消耗量" :value="futCoinStats.totalConsumed" suffix="FUT" />
            <el-statistic title="沉淀余额" :value="futCoinStats.balance" suffix="FUT" />
            <el-statistic title="通胀率" :value="futCoinStats.inflationRate" suffix="%" />
          </div>
          <div class="fut-coin-source-stats">
            <h4>发行量分布</h4>
            <el-table :data="futCoinStats.sourceStats" style="width: 100%">
              <el-table-column prop="source" label="来源" width="120" />
              <el-table-column prop="amount" label="数量" width="100" />
              <el-table-column prop="percentage" label="占比" width="100" />
            </el-table>
          </div>
        </el-card>
        
        <!-- 互动区 -->
        <el-card shadow="hover" class="stats-card">
          <template #header>
            <div class="card-title">
              <el-icon><ChatLineSquare /></el-icon>
              <span>互动区</span>
            </div>
          </template>
          <div class="stats-grid">
            <el-statistic title="任务参与率" :value="interactionStats.taskParticipationRate" suffix="%" />
            <el-statistic title="集章完成率" :value="interactionStats.stampCompletionRate" suffix="%" />
            <el-statistic title="问答通过率" :value="interactionStats.quizPassRate" suffix="%" />
            <el-statistic title="活跃用户数" :value="interactionStats.activeUserCount" />
          </div>
        </el-card>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh, Clock, Tickets, Coin, ChatLineSquare } from '@element-plus/icons-vue'
import { getDashboardData } from '@/api/dashboard/dashboard'

const loading = ref(false)
const lastRefreshTime = ref('')
const refreshTimer = ref(null)

// 票务数据
const ticketStats = ref({
  todaySales: 0,
  totalSales: 0,
  entryCount: 0,
  entryRate: 0,
  ticketTypeStats: []
})

// FUT币数据
const futCoinStats = ref({
  totalIssued: 0,
  totalConsumed: 0,
  balance: 0,
  inflationRate: 0,
  sourceStats: []
})

// 互动数据
const interactionStats = ref({
  taskParticipationRate: 0,
  stampCompletionRate: 0,
  quizPassRate: 0,
  activeUserCount: 0
})

// 获取数据
const getData = async () => {
  loading.value = true
  try {
    const response = await getDashboardData()
    const data = response.data
    
    // 更新票务数据
    ticketStats.value = {
      todaySales: data.ticket_stats?.today_sales || 0,
      totalSales: data.ticket_stats?.total_sales || 0,
      entryCount: data.ticket_stats?.entry_count || 0,
      entryRate: data.ticket_stats?.entry_rate || 0,
      ticketTypeStats: data.ticket_stats?.ticket_type_stats || []
    }
    
    // 更新FUT币数据
    futCoinStats.value = {
      totalIssued: data.fut_coin_stats?.total_issued || 0,
      totalConsumed: data.fut_coin_stats?.total_consumed || 0,
      balance: data.fut_coin_stats?.balance || 0,
      inflationRate: data.fut_coin_stats?.inflation_rate || 0,
      sourceStats: data.fut_coin_stats?.source_stats || []
    }
    
    // 更新互动数据
    interactionStats.value = {
      taskParticipationRate: data.interaction_stats?.task_participation_rate || 0,
      stampCompletionRate: data.interaction_stats?.stamp_completion_rate || 0,
      quizPassRate: data.interaction_stats?.quiz_pass_rate || 0,
      activeUserCount: data.interaction_stats?.active_user_count || 0
    }
    
    // 更新最后刷新时间
    lastRefreshTime.value = new Date().toLocaleString()
  } catch (error) {
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

// 刷新数据
const refreshData = () => {
  getData()
}

// 自动刷新
const startAutoRefresh = () => {
  refreshTimer.value = setInterval(() => {
    getData()
  }, 30000) // 30秒
}

// 清理定时器
const clearAutoRefresh = () => {
  if (refreshTimer.value) {
    clearInterval(refreshTimer.value)
    refreshTimer.value = null
  }
}

// 初始化
onMounted(() => {
  getData()
  startAutoRefresh()
})

// 组件销毁时清理定时器
onUnmounted(() => {
  clearAutoRefresh()
})
</script>

<style scoped>
.dashboard {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.refresh-tip {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  padding: 10px;
  background-color: #f0f9ff;
  border-radius: 4px;
  color: #3370ff;
}

.last-refresh {
  margin-left: auto;
  font-size: 12px;
  color: #909399;
}

.stats-section {
  display: grid;
  gap: 20px;
}

.stats-card {
  margin-bottom: 20px;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 20px;
}

.ticket-type-stats,
.fut-coin-source-stats {
  margin-top: 20px;
}

.ticket-type-stats h4,
.fut-coin-source-stats h4 {
  margin-bottom: 10px;
  font-size: 14px;
  font-weight: bold;
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
}
</style>
