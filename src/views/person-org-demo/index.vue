<template>
  <div class="person-org-demo">
    <h2>PersonOrgSelect 人员/部门混选组件演示</h2>

    <!-- 新增：空白打开 -->
    <div>
      <el-button
        type="primary"
        @click="openAdd"
      >新增选择</el-button>
      <el-button @click="openEdit">编辑选择（含预填）</el-button>
    </div>

    <!-- 结果展示 -->
    <div class="result">
      <p>已选部门（{{ orgResult.length }}）：{{ orgResult.map(i => i.name).join('、') || '无' }}</p>
      <p>已选人员（{{ personResult.length }}）：{{ personResult.map(i => i.name).join('、') || '无' }}</p>
    </div>

    <PersonOrgSelect
      :visible.sync="dialogVisible"
      :initial-data="editData"
      title="选择人员/部门"
      @confirm="handleConfirm"
    />
  </div>
</template>

<script>
import PersonOrgSelect from '@/components/PersonOrgSelect/index.vue'

export default {
  name: 'PersonOrgSelectDemo',
  components: { PersonOrgSelect },
  data() {
    return {
      dialogVisible: false,   // 通过变量控制弹窗显隐
      editData: [],           // 编辑预填数据（部门 + 人员合并数组）
      orgResult: [],          // 确定后拆出的部门结果（仅用于演示展示）
      personResult: []        // 确定后拆出的人员结果（仅用于演示展示）
    }
  },
  methods: {
    // 新增：空白打开
    openAdd() {
      this.editData = []
      this.dialogVisible = true
    },

    // 编辑：传入合并数组，弹窗默认展示部门并复现已勾选
    openEdit() {
      this.editData = [
        { id: 'dept_tech', copId: 'dept_tech', name: '技术研发部', type: 'org', superId: 'root_001', orgFullName: '总公司>技术研发部' },
        { id: 'p_001', copId: 'p_001', name: '张三', type: 'person', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_001', gyh1: 'EMP1001', gyh2: '1', gyh3: '月薪' }
      ]
      this.dialogVisible = true
    },

    // 确定：拿到合并后的数组
    handleConfirm(items) {
      this.orgResult = items.filter(i => i.type === 'org')
      this.personResult = items.filter(i => i.type === 'person')
    }
  }
}
</script>

<style lang="less" scoped>
.person-org-demo {
  padding: 24px;
  .result {
    margin-top: 16px;
    padding: 12px 16px;
    background: #f5f7fa;
    border-radius: 4px;
    line-height: 1.8;
  }
}
</style>
