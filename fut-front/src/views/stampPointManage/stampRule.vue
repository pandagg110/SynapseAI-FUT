<template>
  <div class="stamp-rule">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>集章规则配置</span>
          <el-button type="primary" @click="saveRule">
            <el-icon><Check /></el-icon>
            保存配置
          </el-button>
        </div>
      </template>
      
      <el-form :model="form" :rules="rules" ref="ruleFormRef" label-width="150px">
        <el-form-item label="集章目标数" prop="stampTarget">
          <el-input-number v-model="form.stampTarget" :min="1" :max="20" placeholder="请输入集章目标数" />
          <span class="form-tip">（用户需集齐多少个章才算完成）</span>
        </el-form-item>
        
        <el-form-item label="完成奖励" prop="stampReward">
          <el-input-number v-model="form.stampReward" :min="1" :max="1000" placeholder="请输入完成奖励" />
          <span class="form-tip">（集齐后获得的FUT币数量）</span>
        </el-form-item>
        
        <el-form-item label="奖励类型" prop="rewardType">
          <el-select v-model="form.rewardType" placeholder="请选择奖励类型">
            <el-option label="仅FUT币" value="only_coin" />
            <el-option label="FUT币+实物兑换资格" value="coin_and_physical" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="集章有效期" required>
          <el-date-picker
            v-model="form.timeRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 100%"
            @change="handleTimeRangeChange"
          />
          <span class="form-tip">（集章任务的生效时间段）</span>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Check } from '@element-plus/icons-vue'
import { saveStampRule, getStampRule } from '@/api/stampPoint/stampRule'

const ruleFormRef = ref()

const form = ref({
  stampTarget: 5,
  stampReward: 30,
  rewardType: 'only_coin',
  start_time: '',
  end_time: '',
  timeRange: []
})

const rules = {
  stampTarget: [
    { required: true, message: '请输入集章目标数', trigger: 'blur' }
  ],
  stampReward: [
    { required: true, message: '请输入完成奖励', trigger: 'blur' }
  ],
  rewardType: [
    { required: true, message: '请选择奖励类型', trigger: 'change' }
  ]
}

// 处理时间范围变化
const handleTimeRangeChange = (val) => {
  if (val && val.length === 2) {
    form.value.start_time = val[0]
    form.value.end_time = val[1]
  }
}

// 获取现有规则
const getRule = async () => {
  try {
    const response = await getStampRule()
    if (response.data.rule) {
      const rule = response.data.rule
      form.value = {
        ...form.value,
        ...rule,
        timeRange: [rule.start_time, rule.end_time]
      }
    }
  } catch (error) {
    ElMessage.error('获取规则失败')
  }
}

// 保存规则
const saveRule = async () => {
  if (!ruleFormRef.value) return
  
  await ruleFormRef.value.validate(async (valid) => {
    if (valid) {
      // 验证时间范围
      if (!form.value.start_time || !form.value.end_time) {
        ElMessage.warning('请选择集章有效期')
        return
      }
      
      if (new Date(form.value.start_time) >= new Date(form.value.end_time)) {
        ElMessage.warning('开始日期必须早于结束日期')
        return
      }
      
      try {
        await saveStampRule(form.value)
        ElMessage.success('保存成功')
      } catch (error) {
        ElMessage.error('保存失败')
      }
    } else {
      return false
    }
  })
}

// 初始化
onMounted(() => {
  getRule()
})
</script>

<style scoped>
.stamp-rule {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.el-form {
  max-width: 600px;
}

.el-form-item {
  margin-bottom: 20px;
}

.form-tip {
  margin-left: 10px;
  color: #909399;
}
</style>
