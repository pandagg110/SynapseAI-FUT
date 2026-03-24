<template>
  <div class="vip-gift-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>VIP赠票管理</span>
          <div class="header-actions">
            <el-button type="primary" @click="openGiftDialog">
              VIP赠票
            </el-button>
            <el-button @click="openStockDialog">
              <el-icon><Setting /></el-icon>
              设置
            </el-button>
          </div>
        </div>
      </template>

      <!-- 日期选择 -->
      <div class="date-selector">
        <el-radio-group v-model="selectedDate" @change="handleDateChange">
          <el-radio-button value="2026-04-08">4月8日</el-radio-button>
          <el-radio-button value="2026-04-09">4月9日</el-radio-button>
        </el-radio-group>
      </div>

      <!-- 统计信息 -->
      <div class="statistics">
        <el-row :gutter="20">
          <el-col :span="8">
            <div class="ticket-name">媒体票</div>
            <div class="stats-wrap">
              <div class="stat-item">
                <div class="stat-value">{{ seatStats.media?.available || 0 }}</div>
                <div class="stat-label">库存</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">{{ seatStats.media?.generated || 0 }}</div>
                <div class="stat-label">已生成CDK</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">{{ seatStats.media?.redeemed || 0 }}</div>
                <div class="stat-label">已兑换</div>
              </div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="ticket-name">友情票</div>
            <div class="stats-wrap">
              <div class="stat-item">
                <div class="stat-value">{{ seatStats.gift?.available || 0 }}</div>
                <div class="stat-label">库存</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">{{ seatStats.gift?.generated || 0 }}</div>
                <div class="stat-label">已生成CDK</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">{{ seatStats.gift?.redeemed || 0 }}</div>
                <div class="stat-label">已兑换</div>
              </div>  
            </div>
          </el-col>
          <el-col :span="8">
            <div class="ticket-name">机动票</div>
            <div class="stats-wrap">
              <div class="stat-item">
                <div class="stat-value">{{ seatStats.mobile?.available || 0 }}</div>
                <div class="stat-label">库存</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">{{ seatStats.mobile?.generated || 0 }}</div>
                <div class="stat-label">已生成CDK</div>
              </div>
              <div class="stat-item">
                <div class="stat-value">{{ seatStats.mobile?.redeemed || 0 }}</div>
                <div class="stat-label">已兑换</div>
              </div>
            </div>
          </el-col>
        </el-row>
      </div>

      <!-- VIP友情票列表 -->
      <div class="vip-table-wrapper">
        <el-table class="vip-table" :data="vipTickets">
          <el-table-column prop="cdk_code" label="CDK码" width="180" />
          <el-table-column prop="seat_number" label="座位号" />
          <el-table-column prop="seat_type" label="座位类型" width="100">
            <template #default="scope">
              <el-tag :type="getSeatTypeTag(scope.row.seat_type)">
                {{ getSeatTypeText(scope.row.seat_type) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="ticket_type" label="票种类型" width="100">
            <template #default="scope">
              <el-tag :type="getTicketTypeTag(scope.row.ticket_type)">
                {{ getTicketTypeText(scope.row.ticket_type) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="event_date" label="日期" width="120" />
          <el-table-column prop="name" label="被赠票人" width="120" />
          <el-table-column prop="phone" label="手机号" width="130" />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="scope">
              <el-tag :type="scope.row.status === 'redeemed' ? 'success' : 'info'">
                {{ scope.row.status === 'redeemed' ? '已兑换' : '未兑换' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="exchanged_at" label="兑换时间" width="180">
            <template #default="scope">
              {{ scope.row.status === 'redeemed' ? formatTime(scope.row.exchanged_at) : '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="created_at" label="生成时间" width="180">
            <template #default="scope">
              {{ formatTime(scope.row.created_at) }}
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.current"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[20, 50, 100, 200]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="pagination.total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>
    
    <!-- VIP赠对话框 -->
    <el-dialog
      v-model="dialogVisible"
      title="VIP赠票"
      width="500px"
    >
      <el-form :model="giftForm" :rules="rules" ref="giftFormRef">
        <!-- <el-form-item label="姓名" prop="name">
          <el-input v-model="giftForm.name" placeholder="请输入被赠与人姓名" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="giftForm.phone" placeholder="请输入被赠与人手机号" />
        </el-form-item>
        <el-form-item label="身份证号" prop="id_card">
          <el-input v-model="giftForm.id_card" placeholder="请输入被赠与人身份证号" />
        </el-form-item> -->
        <el-form-item label="票种" prop="ticketType">
          <el-select v-model="giftForm.ticketType" placeholder="请选择票种">
            <el-option label="4月8日单日票" value="single_day_04-08" />
            <el-option label="4月9日单日票" value="single_day_04-09" />
            <el-option label="两日票" value="two_day" />
          </el-select>
        </el-form-item>
        <el-form-item label="座位类型" prop="seatType">
          <el-select v-model="giftForm.seatType" placeholder="请选择座位类型">
            <el-option label="媒体票" value="media" />
            <el-option label="友情票" value="gift" />
            <el-option label="机动票" value="mobile" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitGift">确定</el-button>
        </span>
      </template>
    </el-dialog>
    
    <!-- VIP票库存设置对话框 -->
    <el-dialog
      v-model="stockDialogVisible"
      title="预留票设置"
      width="600px"
    >
      <el-form :model="stockForm" :rules="stockRules" ref="stockFormRef">
        <el-form-item label="预留票张数" prop="reservedCount">
          <el-input v-model.number="stockForm.reservedCount" placeholder="请输入预留票张数" type="number" />
        </el-form-item>
        <el-form-item label="座位类型" prop="seatType">
          <el-select v-model="stockForm.seatType" placeholder="请选择座位类型">
            <el-option label="普通座" value="normal" />
            <el-option label="媒体座" value="media" />
            <el-option label="友情座" value="gift" />
            <el-option label="机动座" value="mobile" />
          </el-select>
        </el-form-item>
        <el-form-item label="票类型" prop="ticketType">
          <el-select v-model="stockForm.ticketType" placeholder="请选择票类型">
            <el-option label="单日票" value="single_day" />
            <el-option label="两日票" value="two_day" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="stockDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="saveStock">保存设置</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Setting } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { createVipGift, saveVipTicketStock, getSeatStockStats, getVipTickets } from '@/api/ticket/vipGift'

// VIP友情票列表
const vipTickets = ref([])

// 选中的日期
const selectedDate = ref('2026-04-08')

// 对话框
const dialogVisible = ref(false)
const stockDialogVisible = ref(false)

// 友情票表单
const giftForm = ref({
  name: '',
  phone: '',
  id_card: '',
  ticketType: '',
  seatType: ''
})

const giftFormRef = ref(null)

const rules = {
  // name: [
  //   { required: true, message: '请输入姓名', trigger: 'blur' }
  // ],
  // phone: [
  //   { required: true, message: '请输入手机号', trigger: 'blur' },
  //   { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  // ],
  // id_card: [
  //   { required: true, message: '请输入身份证号', trigger: 'blur' },
  //   { pattern: /(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/, message: '请输入正确的身份证号', trigger: 'blur' }
  // ],
  ticketType: [
    { required: true, message: '请选择票种', trigger: 'change' }
  ],
  seatType: [
    { required: true, message: '请选择座位类型', trigger: 'change' }
  ]
}

// 预留票设置表单
const stockForm = ref({
  reservedCount: 10,
  seatType: 'normal',
  ticketType: 'single_day'
})

// 预留票设置信息展示
const stockInfo = ref({
  name: 'VIP票',
  dateRange: '2026年4月8日-4月9日',
  totalQuantity: 100,
  giftCoins: 200
})

// 座位库存统计
const seatStats = ref({
  media: { available: 0, reserved: 0, sold: 0 },
  mobile: { available: 0, reserved: 0, sold: 0 },
  gift: { available: 0, reserved: 0, sold: 0 }
})

const stockRules = {
  reservedCount: [
    { required: true, message: '请输入预留票张数', trigger: 'blur' },
    { type: 'number', min: 1, message: '预留票张数必须大于0', trigger: 'blur' }
  ],
  seatType: [
    { required: true, message: '请选择座位类型', trigger: 'change' }
  ],
  ticketType: [
    { required: true, message: '请选择票类型', trigger: 'change' }
  ]
}

const stockFormRef = ref(null)

// 分页信息
const pagination = reactive({
  current: 1,
  pageSize: 20,
  total: 0
})

// 打开库存设置对话框
const openStockDialog = () => {
  stockDialogVisible.value = true
}

// 获取VIP友情票列表
const fetchVipTickets = async () => {
  try {
    const res = await getVipTickets({ event_date: selectedDate.value })
    if (res.code === 200) {
      vipTickets.value = res.data.tickets
    }
  } catch (error) {
    console.error('获取VIP友情票列表失败:', error)
  }
}

// 日期切换
const handleDateChange = () => {
  fetchVipTickets()
  fetchSeatStats()
}

// 获取座位库存统计
const fetchSeatStats = async () => {
  try {
    const res = await getSeatStockStats({ event_date: selectedDate.value })
    if (res.code === 200) {
      seatStats.value = res.data.stats || {}
    }
  } catch (error) {
    console.error('获取座位库存统计失败:', error)
  }
}

// 打开友情票对话框
const openGiftDialog = () => {
  giftForm.value = {
    // name: '',
    // phone: '',
    // id_card: '',
    ticketType: '',
    seatType: ''
  }
  dialogVisible.value = true
}

// 提交友情票
const submitGift = async () => {
  if (!giftFormRef.value) return

  await giftFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const res = await createVipGift(giftForm.value)
        if (res.code === 200) {
          ElMessage.success('友情票创建成功')
          dialogVisible.value = false
          fetchVipTickets()
          fetchSeatStats()
        } else {
          ElMessage.error(res.message || '友情票创建失败')
        }
      } catch (error) {
        console.error('友情票创建失败:', error)
        ElMessage.error('友情票创建失败')
      }
    }
  })
}

// 保存预留票设置
const saveStock = async () => {
  if (!stockFormRef.value) return

  await stockFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const res = await saveVipTicketStock(stockForm.value)
        if (res.code === 200) {
          ElMessage.success('预留票设置保存成功')
          stockDialogVisible.value = false
          fetchSeatStats()
        } else {
          ElMessage.error(res.message || '保存预留票设置失败')
        }
      } catch (error) {
        console.error('保存预留票设置失败:', error)
        ElMessage.error('保存预留票设置失败')
      }
    }
  })
}

// 时间格式化
const formatTime = (timeString) => {
  if (!timeString) return '-'
  const date = new Date(timeString)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

// 分页处理
const handleSizeChange = (size) => {
  pagination.pageSize = size
}

const handleCurrentChange = (current) => {
  pagination.current = current
}

// 座位类型映射
const getSeatTypeTag = (type) => {
  const tagMap = {
    normal: 'info',
    media: 'primary',
    gift: 'warning',
    mobile: 'danger'
  }
  return tagMap[type] || ''
}

const getSeatTypeText = (type) => {
  const textMap = {
    normal: '普通票',
    media: '媒体票',
    gift: '友情票',
    mobile: '机动票'
  }
  return textMap[type] || type
}

// 票种类型映射
const getTicketTypeTag = (type) => {
  const tagMap = {
    single_day: 'primary',
    two_day: 'success',
    gift: 'warning'
  }
  return tagMap[type] || ''
}

const getTicketTypeText = (type) => {
  const textMap = {
    single_day: '单日票',
    two_day: '两日票',
    gift: '友情票'
  }
  return textMap[type] || type
}

// 页面挂载时获取数据
onMounted(() => {
  fetchVipTickets()
  fetchSeatStats()
})
</script>

<style scoped>
.vip-gift-container {
  width: 100%;
  padding: 20px;
  height: calc(100vh - 90px);
  display: flex;
  flex-direction: column;
}

.el-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.el-card__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 确保表格区域可以滚动 */
.vip-table-wrapper {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  margin-bottom: 20px;
  max-height: calc(100vh - 400px);
}

.vip-table {
  width: 100%;
  min-height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.statistics {
  background-color: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
  margin-bottom: 20px;
}

.ticket-name {
  text-align: center;
  font-size: 16px;
}

.stats-wrap {
  display: flex;
  justify-content: space-evenly;
  align-items: center;
}
.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #409eff;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 5px;
}

.stat-type {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 5px;
  font-size: 14px;
  color: #606266;
}

.stat-type .value {
  font-weight: bold;
  color: #409eff;
}

.vip-table {
  width: 100%;
  flex: 1;
  overflow: auto;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
}
</style>