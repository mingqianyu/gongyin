<template>
  <div class="test-page">
    <h2>SelectTreePanel 组件测试</h2>
    <div class="test-buttons">
      <el-button type="primary" @click="openPersonSelect">选择人员</el-button>
      <el-button type="success" @click="openOrgSelect">选择组织</el-button>
      <el-button type="warning" @click="openPersonEdit">编辑模式（选人员）</el-button>
    </div>

    <div class="result-area" v-if="result.length > 0">
      <h3>选中结果（{{ result.length }} 项）：</h3>
      <el-table :data="result" border size="small" style="width:100%">
        <el-table-column prop="id" label="ID" width="120" />
        <el-table-column prop="name" label="名称" width="100" />
        <el-table-column prop="type" label="类型" width="80" />
        <el-table-column prop="jobNo" label="工号" width="100" />
        <el-table-column prop="classManagerId" label="排班状态" width="90" />
        <el-table-column prop="payStructure" label="计薪方式" width="90" />
        <el-table-column prop="orgFullName" label="组织全名" />
        <el-table-column prop="disabled" label="禁用" width="60" />
      </el-table>
    </div>

    <SelectTreePanel
      ref="personPanel"
      select-type="person"
      @confirm="handleConfirm"
    />

    <SelectTreePanel
      ref="orgPanel"
      select-type="org"
      title="选择组织"
      @confirm="handleConfirm"
    />
  </div>
</template>

<script>
import SelectTreePanel from '@/components/SelectTreePanel/index.vue'

export default {
  name: 'TestSelectTreePanel',
  components: { SelectTreePanel },
  data() {
    return { result: [] }
  },
  methods: {
    openPersonSelect() {
      this.$refs.personPanel.open()
    },
    openOrgSelect() {
      this.$refs.orgPanel.open()
    },
    openPersonEdit() {
      // 模拟编辑模式：预设 2 个禁用人员
      const existing = [
        { id: 'p_001', copId: 'p_001', name: '张三', type: 'person', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_001', jobNo: 'EMP1001', classManagerId: '1', payStructure: '60010002' },
        { id: 'p_006', copId: 'p_006', name: '周八', type: 'person', superId: 'dept_product', superIdAndUserId: 'root_001dept_productp_006', jobNo: 'EMP2001', classManagerId: '1', payStructure: '60010002' }
      ]
      this.$refs.personPanel.open(existing)
    },
    handleConfirm(items) {
      this.result = items
      console.log('选中结果:', items)
    }
  }
}
</script>

<style scoped>
.test-page {
  padding: 30px;
  max-width: 1000px;
  margin: 0 auto;
}
.test-buttons {
  margin: 20px 0;
}
.result-area {
  margin-top: 30px;
}
.result-area h3 {
  margin-bottom: 10px;
}
</style>
