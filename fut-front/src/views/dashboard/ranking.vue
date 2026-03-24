<template>
  <div class="ranking">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>排行榜</span>
          <el-button type="primary" @click="refreshData">
            <el-icon><Refresh /></el-icon>
            刷新数据
          </el-button>
        </div>
      </template>
      
      <!-- 排行榜卡片 -->
      <div class="ranking-section">
        <!-- 展台消费排行 -->
        <el-card shadow="hover" class="ranking-card">
          <template #header>
            <div class="card-title">
              <el-icon><Money /></el-icon>
              <span>展台消费排行</span>
              <span class="rank-desc">（按收币金额排序）</span>
            </div>
          </template>
          <el-table v-loading="loading" :data="consumptionRanking" style="width: 100%">
            <el-table-column type="index" label="排名" width="80" />
            <el-table-column prop="booth_name" label="展台名称" width="180" />
            <el-table-column prop="consumption_amount" label="消费金额" width="120" />
            <el-table-column prop="transaction_count" label="交易次数" width="100" />
            <el-table-column prop="avg_consumption" label="平均消费" width="120" />
          </el-table>
        </el-card>
        
        <!-- 展台发币排行 -->
        <el-card shadow="hover" class="ranking-card">
          <template #header>
            <div class="card-title">
              <el-icon><Coin /></el-icon>
              <span>展台发币排行</span>
              <span class="rank-desc">（按发币金额排序）</span>
            </div>
          </template>
          <el-table v-loading="loading" :data="issuanceRanking" style="width: 100%">
            <el-table-column type="index" label="排名" width="80" />
            <el-table-column prop="booth_name" label="展台名称" width="180" />
            <el-table-column prop="issuance_amount" label="发币金额" width="120" />
            <el-table-column prop="task_count" label="任务数量" width="100" />
            <el-table-column prop="participation_count" label="参与人次" width="120" />
          </el-table>
        </el-card>
        
        <!-- 任务热度排行 -->
        <el-card shadow="hover" class="ranking-card">
          <template #header>
            <div class="card-title">
              <el-icon><Star /></el-icon>
              <span>任务热度排行</span>
              <span class="rank-desc">（按参与人次排序）</span>
            </div>
          </template>
          <el-table v-loading="loading" :data="taskRanking" style="width: 100%">
            <el-table-column type="index" label="排名" width="80" />
            <el-table-column prop="task_name" label="任务名称" width="180" />
            <el-table-column prop="task_type" label="任务类型" width="120" />
            <el-table-column prop="participation_count" label="参与人次" width="120" />
            <el-table-column prop="reward_amount" label="奖励金额" width="120" />
            <el-table-column prop="completion_rate" label="完成率" width="100">
              <template #default="scope">
                <span>{{ scope.row.completion_rate }}%</span>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh, Money, Coin, Star } from '@element-plus/icons-vue'
import { getRankingData } from '@/api/dashboard/ranking'

const loading = ref(false)

// 展台消费排行
const consumptionRanking = ref([])

// 展台发币排行
const issuanceRanking = ref([])

// 任务热度排行
const taskRanking = ref([])

// 获取排行榜数据
const getData = async () => {
  loading.value = true
  try {
    const response = await getRankingData()
    
    // 更新排行榜数据
    consumptionRanking.value = response.data.consumption_ranking || []
    issuanceRanking.value = response.data.issuance_ranking || []
    taskRanking.value = response.data.task_ranking || []
  } catch (error) {
    ElMessage.error('获取排行榜数据失败')
  } finally {
    loading.value = false
  }
}

// 刷新数据
const refreshData = () => {
  getData()
}

// 初始化
onMounted(() => {
  getData()
})
</script>

<style scoped>
.ranking {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.ranking-section {
  display: grid;
  gap: 20px;
}

.ranking-card {
  margin-bottom: 20px;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rank-desc {
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
}

@media (max-width: 768px) {
  .ranking-section {
    grid-template-columns: 1fr;
  }
}
</style>
