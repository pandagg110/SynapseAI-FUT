<template>
  <div class="order-logs">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>订单日志</span>
        </div>
      </template>
      
      <el-form :inline="true" :model="searchForm" class="mb-4">
        <el-form-item label="订单号">
          <el-input v-model="searchForm.order_no" placeholder="请输入订单号" style="width: 200px" />
        </el-form-item>
        <el-form-item label="用户ID">
          <el-input v-model="searchForm.user_id" placeholder="请输入用户ID" style="width: 150px" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="searchForm.phone" placeholder="请输入手机号" style="width: 150px" />
        </el-form-item>
        <el-form-item label="订单状态">
          <el-select v-model="searchForm.status" placeholder="请选择状态" style="width: 150px">
            <el-option label="待支付" value="pending" />
            <el-option label="已支付" value="paid" />
            <el-option label="已核销" value="verified" />
            <el-option label="退款成功" value="refunded" />
            <el-option label="已取消" value="cancelled" />
            <el-option label="超时未支付" value="timeout" />
          </el-select>
        </el-form-item>
        <el-form-item label="开始日期">
          <el-date-picker
            v-model="searchForm.start_date"
            type="date"
            placeholder="选择开始日期"
            style="width: 180px"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item label="结束日期">
          <el-date-picker
            v-model="searchForm.end_date"
            type="date"
            placeholder="选择结束日期"
            style="width: 180px"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
      
      <div class="table-container">
        <el-table :data="orderLogs" style="width: 100%">
        <el-table-column prop="order_no" label="订单号" width="200" />
        <el-table-column label="用户信息">
          <template #default="scope">
            <div>
              <div>昵称: {{ scope.row.user_name }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="user_phone" label="手机号" width="150" />
        <el-table-column prop="real_name" label="用户姓名" width="150" />
        <el-table-column prop="ticket_name" label="票种" width="150" />
        <el-table-column prop="seat_number" label="座位号" width="100" />
        <el-table-column prop="ticket_code" label="票号" width="120" />
        <el-table-column prop="amount" label="金额(元)" width="100">
          <template #default="scope">
            {{ scope.row.amount / 100 }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">
              {{ getStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="pay_type" label="支付方式" width="100">
          <template #default="scope">
            {{ scope.row.pay_type === 'wechat' ? '微信支付' : scope.row.pay_type === 'alipay' ? '支付宝' : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="scope">
            {{ formatTime(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template #default="scope">
            <el-button size="small" @click="viewDetails(scope.row)">查看详情</el-button>
          </template>
        </el-table-column>
        </el-table>
      </div>
      
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.current"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="pagination.total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
      
      <!-- 详情对话框 -->
      <el-dialog
        v-model="dialogVisible"
        title="订单详情"
        width="600px"
      >
        <div v-if="currentOrder" class="order-details">
          <el-descriptions :column="1" border>
            <el-descriptions-item label="订单号">{{ currentOrder.order_no }}</el-descriptions-item>
            <el-descriptions-item label="用户信息">
              <div>ID: {{ currentOrder.user_id }}</div>
              <div>昵称: {{ currentOrder.user_name }}</div>
              <div>姓名: {{ currentOrder.real_name || '-' }}</div>
              <div>手机号: {{ currentOrder.user_phone }}</div>
            </el-descriptions-item>
            <el-descriptions-item label="票种信息">
              <div>ID: {{ currentOrder.ticket_id }}</div>
              <div>名称: {{ currentOrder.ticket_name }}</div>
            </el-descriptions-item>
            <el-descriptions-item label="订单信息">
              <div>金额: {{ currentOrder.amount / 100 }} 元</div>
              <div>状态: {{ getStatusText(currentOrder.status) }}</div>
              <div>支付方式: {{ currentOrder.pay_type === 'wechat' ? '微信支付' : currentOrder.pay_type === 'alipay' ? '支付宝' : '-' }}</div>
              <div>座位号: {{ currentOrder.seat_number || '-' }}</div>
              <div>票号: {{ currentOrder.ticket_code || '-' }}</div>
              <div>交易ID: {{ currentOrder.transaction_id || '-' }}</div>
              <div>创建时间: {{ formatTime(currentOrder.created_at) }}</div>
              <div>更新时间: {{ formatTime(currentOrder.updated_at) }}</div>
            </el-descriptions-item>
            <el-descriptions-item label="购票人信息">
              <pre>{{ JSON.stringify(currentOrder.ticket_info, null, 2) }}</pre>
            </el-descriptions-item>
          </el-descriptions>
        </div>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="dialogVisible = false">关闭</el-button>
          </span>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue';
import { ElMessage } from 'element-plus';
import orderLogApi from '@/api/ticket/orderLogs';

// 搜索表单
const searchForm = reactive({
  order_no: '',
  user_id: '',
  phone: '',
  status: '',
  start_date: '',
  end_date: ''
});

// 分页信息
const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0
});

// 订单日志数据
const orderLogs = ref([]);

// 详情对话框
const dialogVisible = ref(false);
const currentOrder = ref(null);

// 状态类型映射
const getStatusType = (status) => {
  const typeMap = {
    pending: 'warning',
    paid: 'success',
    verified: 'success',
    refunded: 'info',
    cancelled: 'danger',
    timeout: 'danger'
  };
  return typeMap[status] || '';
};

// 状态文本映射
const getStatusText = (status) => {
  const textMap = {
    pending: '待支付',
    paid: '已支付',
    verified: '已核销',
    refunded: '退款成功',
    cancelled: '已取消',
    timeout: '超时未支付'
  };
  return textMap[status] || status;
};

// 时间格式化函数
const formatTime = (timeString) => {
  if (!timeString) return '-';
  const date = new Date(timeString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

// 获取订单日志
const getOrderLogs = async () => {
  try {
    // 处理日期参数，确保使用正确的本地时间范围
    const params = {
      page: pagination.current,
      pageSize: pagination.pageSize,
      order_no: searchForm.order_no,
      user_id: searchForm.user_id,
      phone: searchForm.phone,
      status: searchForm.status,
      start_date: searchForm.start_date || '',
      end_date: searchForm.end_date || ''
    };
    
    const response = await orderLogApi.getOrderLogs(params);
    if (response.code === 200) {
      orderLogs.value = response.data.logs;
      pagination.total = response.data.total;
    } else {
      ElMessage.error(response.message || '获取订单日志失败');
    }
  } catch (error) {
    ElMessage.error('获取订单日志失败');
    console.error('获取订单日志失败:', error);
  }
};

// 搜索
const search = () => {
  pagination.current = 1;
  getOrderLogs();
};

// 重置
const reset = () => {
  Object.keys(searchForm).forEach(key => {
    searchForm[key] = '';
  });
  pagination.current = 1;
  getOrderLogs();
};

// 分页处理
const handleSizeChange = (size) => {
  pagination.pageSize = size;
  getOrderLogs();
};

const handleCurrentChange = (current) => {
  pagination.current = current;
  getOrderLogs();
};

// 查看详情
const viewDetails = (order) => {
  currentOrder.value = order;
  dialogVisible.value = true;
};

// 初始化
onMounted(() => {
  getOrderLogs();
});
</script>

<style scoped>
.order-logs {
  padding: 20px;
  height: calc(100vh - 90px);
  display: flex;
  flex-direction: column;
  width: 100%;
  overflow-x: hidden;
}

.el-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  width: 100%;
}

.el-card__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  width: 100%;
}

.table-container {
  flex: 1;
  overflow: auto;
  max-height: calc(100vh - 340px);
  height: calc(100vh - 340px);
}

.el-table {
  min-width: 100%;
  max-height: 100%;
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.order-details pre {
  white-space: pre-wrap;
  font-family: monospace;
  background-color: #f5f7fa;
  padding: 10px;
  border-radius: 4px;
  margin: 0;
}
</style>