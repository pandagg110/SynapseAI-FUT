<template>
  <div class="ticket-list">
    <el-card class="box-card">
      <template #header>
        <div class="card-header">
          <span>票务管理</span>
        </div>
        <!-- <div class="time-settings">
          <div class="time-setting-item">
            <span>售票时间: {{ saleStartTime }} 至 {{ saleEndTime }}</span>
            <el-button type="primary" size="small" @click="openSaleTimeModal">设置</el-button>
          </div>
          <div class="time-setting-item">
            <span>退票时间: {{ refundStartTime }} 至 {{ refundEndTime }}</span>
            <el-button type="primary" size="small" @click="openRefundTimeModal">设置</el-button>
          </div>
        </div> -->
      </template>
      <div class="ticket-table">
        <el-table :data="ticketList" style="width: 100%">
          <el-table-column prop="id" label="票ID" width="80" />
          <el-table-column prop="sort" label="排序" width="100">
            <template #default="scope">
              {{ scope.row.sort || 0 }}
            </template>
          </el-table-column>
          <el-table-column prop="name" label="票种名称" width="180" />
          <el-table-column prop="dateRange" label="使用日期" width="200" />
          <el-table-column prop="price" label="票价" width="100">
            <template #default="scope">
              {{ parseFloat(scope.row.price).toFixed(2) }} 元
            </template>
          </el-table-column>
          <el-table-column prop="normalTotal" label="总票数" width="100">
            <template #default="scope">
              {{ scope.row.normalTotal || 0 }}
            </template>
          </el-table-column>
          <el-table-column prop="normalStock" label="剩余票数" width="150">
            <template #default="scope">
              {{ scope.row.normalStock || 0 }}
            </template>
          </el-table-column>
          <el-table-column prop="giftCoins" label="赠送FUT币" width="120" />
          <el-table-column label="权益" width="200">
            <template #default="scope">
              <div v-for="(benefit, index) in scope.row.benefits" :key="index" class="benefit-item">
                {{ benefit }}
              </div>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150">
            <template #default="scope">
              <el-button type="primary" size="small" @click="editTicket(scope.row)">
                编辑
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>

    <!-- 编辑票弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      title="编辑票务信息"
      width="500px"
    >
      <el-form :model="form" label-width="80px">
        <el-form-item label="票种名称">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="票价">
          <el-input-number v-model="form.price" :min="0.01" :step="0.01" :precision="2" />
        </el-form-item>
        <el-form-item label="赠送FUT币">
          <el-input-number v-model="form.giftCoins" :min="0" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :step="1" />
          <span style="margin-left: 10px; color: #999">数值越小排序越靠前</span>
        </el-form-item>
        <el-form-item label="权益">
          <div v-if="form.benefits && form.benefits.length > 0">
            <div v-for="(benefit, index) in form.benefits" :key="index" class="benefit-edit-item">
              <el-input v-model="form.benefits[index]" style="width: 80%; margin-right: 10px" />
              <el-button type="danger" size="small" @click="removeBenefit(index)">
                删除
              </el-button>
            </div>
          </div>
          <div v-else class="empty-benefits">
            暂无权益，点击下方按钮添加
          </div>
          <el-button type="primary" size="small" @click="addBenefit" style="margin-top: 10px">
            添加权益
          </el-button>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="saveTicket">保存</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 售票时间设置弹窗 -->
    <el-dialog
      v-model="saleTimeModalVisible"
      title="设置售票时间"
      width="500px"
    >
      <el-form :model="saleTimeForm" label-width="100px">
        <el-form-item label="开始时间">
          <el-date-picker
            v-model="saleTimeForm.startTime"
            type="datetime"
            placeholder="选择开始时间"
            style="width: 100%"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="结束时间">
          <el-date-picker
            v-model="saleTimeForm.endTime"
            type="datetime"
            placeholder="选择结束时间"
            style="width: 100%"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="saleTimeModalVisible = false">取消</el-button>
          <el-button type="primary" @click="saveSaleTime">保存</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 退票时间设置弹窗 -->
    <el-dialog
      v-model="refundTimeModalVisible"
      title="设置退票时间"
      width="500px"
    >
      <el-form :model="refundTimeForm" label-width="100px">
        <el-form-item label="开始时间">
          <el-date-picker
            v-model="refundTimeForm.startTime"
            type="datetime"
            placeholder="选择开始时间"
            style="width: 100%"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="结束时间">
          <el-date-picker
            v-model="refundTimeForm.endTime"
            type="datetime"
            placeholder="选择结束时间"
            style="width: 100%"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="折扣开始时间">
          <el-date-picker
            v-model="refundTimeForm.discountStartTime"
            type="datetime"
            placeholder="选择折扣开始时间"
            style="width: 100%"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="折扣比例">
          <el-input-number v-model="refundTimeForm.discountPercentage" :min="0" :max="100" :step="5" />
          <span style="margin-left: 10px">%</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="refundTimeModalVisible = false">取消</el-button>
          <el-button type="primary" @click="saveRefundTime">保存</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ticketApi } from '@/api/ticket/ticketList'

const ticketList = ref([])
const dialogVisible = ref(false)
const form = ref({})

// 时间设置相关
const saleStartTime = ref('2026-03-23 00:00:00')
const saleEndTime = ref('2026-04-09 18:00:00')
const refundStartTime = ref('2026-03-23 00:00:00')
const refundEndTime = ref('2026-04-07 12:00:00')

// 弹窗控制
const saleTimeModalVisible = ref(false)
const refundTimeModalVisible = ref(false)

// 时间表单
const saleTimeForm = ref({
  startTime: '2026-03-23 00:00:00',
  endTime: '2026-04-09 18:00:00'
})

const refundTimeForm = ref({
  startTime: '2026-03-23 00:00:00',
  endTime: '2026-04-07 12:00:00',
  discountStartTime: '2026-04-02 00:00:00',
  discountPercentage: 50
})

// 获取票务列表
const getTicketList = async () => {
  try {
    const response = await ticketApi.getTicketList()
    // 将后端返回的票价（分）转换为元
    ticketList.value = response.data.map(ticket => ({
      ...ticket,
      price: ticket.price / 100
    }))
  } catch (error) {
    console.error('获取票务列表失败:', error)
  }
}

// 编辑票
const editTicket = (ticket) => {
  form.value = { ...ticket }
  dialogVisible.value = true
}

// 保存票信息
const saveTicket = async () => {
  try {
    // 将票价（元）转换为分
    const ticketData = {
      ...form.value,
      price: form.value.price * 100,
      sort: form.value.sort || 0
    }
    await ticketApi.updateTicket(ticketData.id, ticketData)
    dialogVisible.value = false
    getTicketList()
  } catch (error) {
    console.error('保存票务信息失败:', error)
  }
}

// 添加权益
const addBenefit = () => {
  if (!form.value.benefits) {
    form.value.benefits = []
  }
  form.value.benefits.push('')
}

// 删除权益
const removeBenefit = (index) => {
  if (form.value.benefits && form.value.benefits.length > 0) {
    form.value.benefits.splice(index, 1)
  }
}

// 打开售票时间设置弹窗
const openSaleTimeModal = () => {
  saleTimeForm.value = {
    startTime: saleStartTime.value,
    endTime: saleEndTime.value
  }
  saleTimeModalVisible.value = true
}

// 保存售票时间
const saveSaleTime = async () => {
  try {
    // 调用API保存售票时间设置
    const settingData = {
      sale_start_time: saleTimeForm.value.startTime,
      sale_end_time: saleTimeForm.value.endTime
    }
    await ticketApi.saveSaleTime(settingData)
    // 更新显示
    saleStartTime.value = saleTimeForm.value.startTime
    saleEndTime.value = saleTimeForm.value.endTime
    saleTimeModalVisible.value = false
  } catch (error) {
    console.error('保存售票时间失败:', error)
  }
}

// 打开退票时间设置弹窗
const openRefundTimeModal = () => {
  refundTimeForm.value = {
    startTime: refundStartTime.value,
    endTime: refundEndTime.value,
    discountStartTime: '2026-04-02 00:00:00',
    discountPercentage: 50
  }
  refundTimeModalVisible.value = true
}

// 保存退票时间
const saveRefundTime = async () => {
  try {
    // 调用API保存退票时间设置
    const settingData = {
      refund_start_time: refundTimeForm.value.startTime,
      refund_end_time: refundTimeForm.value.endTime,
      refund_discount_start_time: refundTimeForm.value.discountStartTime,
      refund_discount_percentage: refundTimeForm.value.discountPercentage
    }
    await ticketApi.saveRefundTime(settingData)
    // 更新显示
    refundStartTime.value = refundTimeForm.value.startTime
    refundEndTime.value = refundTimeForm.value.endTime
    refundTimeModalVisible.value = false
  } catch (error) {
    console.error('保存退票时间失败:', error)
  }
}

// 获取票务时间设置
const getTimeSetting = async () => {
  try {
    const response = await ticketApi.getTimeSetting()
    if (response.data) {
      saleStartTime.value = response.data.sale_start_time
      saleEndTime.value = response.data.sale_end_time
      refundStartTime.value = response.data.refund_start_time
      refundEndTime.value = response.data.refund_end_time
      refundTimeForm.value.discountStartTime = response.data.refund_discount_start_time || '2026-04-02 00:00:00'
      refundTimeForm.value.discountPercentage = response.data.refund_discount_percentage || 50
    }
  } catch (error) {
    console.error('获取票务时间设置失败:', error)
  }
}

// 初始化
onMounted(() => {
  getTicketList()
  getTimeSetting()
})
</script>

<style scoped>
.ticket-list {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.time-settings {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}

.time-setting-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ticket-table {
  margin-top: 20px;
}

.benefit-item {
  margin-bottom: 4px;
}

.benefit-edit-item {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.empty-benefits {
  color: #999;
  margin-bottom: 10px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
}
</style>