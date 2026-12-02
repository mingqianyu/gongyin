InitiateDisputeDialog
  :visible.sync="dialogVisible"
  :rows="selectedRows"
  :step-count="3"
  :titles="['确认信息','税局申请确认','申请结果']"
  title="发起申诉争议处理"
>
  <template #step-1="{ rows }">
    <!-- 自定义第一步内容，比如列表 -->
  </template>

  <template #footer-1="{ goNext }">
    <el-button type="danger" @click="goNext">提交处理申请</el-button>
  </template>

  <template #step-2>
    <!-- 自定义第二步内容（等待/提示） -->
  </template>

  <template #step-3="{ resultRows }">
    <!-- 自定义第三步内容，比如结果列表 -->
  </template>

  <template #footer-3="{ cancel }">
    <el-button type="danger" @click="cancel">返回</el-button>
  </template>
</InitiateDisputeDialog>