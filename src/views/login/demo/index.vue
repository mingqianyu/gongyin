<template>
  <div class="demo-page">
    <div class="demo-container">
      <h1>SelectTreePanel 组件测试</h1>
      <div class="test-buttons">
        <el-button type="primary" @click="openPerson('add')">选择人员</el-button>
        <el-button type="success" @click="openOrg">选择组织</el-button>
        <el-button type="warning" @click="openPerson('edit')">编辑-可修改</el-button>
        <el-button type="danger" @click="openPerson('edit-disabled')">编辑-禁用</el-button>
      </div>

      <div class="result-area" v-if="result.length > 0">
        <h3>选中结果（{{ result.length }} 项）：</h3>
        <el-table :data="result" border size="small" style="width:100%">
          <el-table-column prop="id" label="ID" width="120" />
          <el-table-column prop="name" label="名称" width="100" />
          <el-table-column prop="type" label="类型" width="80" />
          <el-table-column prop="gyh1" label="工号" width="100" />
          <el-table-column prop="gyh2" label="排班" width="60" />
          <el-table-column prop="gyh3" label="计薪" width="60" />
          <el-table-column prop="orgFullName" label="组织" />
        </el-table>
      </div>

      <SelectTreePanel
        select-type="person"
        :visible.sync="personVisible"
        :edit-mode="personEditMode"
        :initial-data="personInitialData"
        :validate-api="mockValidate"
        @confirm="handleConfirm"
      />
      <SelectTreePanel
        select-type="org"
        title="选择组织"
        :visible.sync="orgVisible"
        edit-mode="add"
        :validate-api="mockValidate"
        @confirm="handleConfirm"
      />
    </div>
  </div>
</template>

<script>
import SelectTreePanel from '@/components/SelectTreePanel/index.vue'

export default {
  name: "Demo",
  components: { SelectTreePanel },
  data() {
    return {
      result: [],
      personVisible: false,
      orgVisible: false,
      personEditMode: 'add',
      personInitialData: []
    }
  },
  methods: {
    openPerson(mode) {
      this.personEditMode = mode
      if (mode === 'add') {
        this.personInitialData = []
      } else {
        this.personInitialData = [
          { id: 'p_00001', copId: 'p_00001', name: '张三', type: 'person', superId: 'dept_tech', gyh1: 'EMP00001', gyh2: '1', gyh3: '月薪' },
          { id: 'p_00006', copId: 'p_00006', name: '周八', type: 'person', superId: 'dept_product', gyh1: 'EMP00006', gyh2: '1', gyh3: '月薪' }
        ]
      }
      this.personVisible = true
    },
    openOrg() {
      this.orgVisible = true
    },
    handleConfirm(items) {
      this.result = items
      console.log('【保存】选中数据:', JSON.parse(JSON.stringify(items)))
    },
    // 模拟校验接口：选中超过 3 项时校验失败
    mockValidate(selectedItems) {
      return new Promise(resolve => {
        setTimeout(() => {
          resolve(selectedItems.length <= 3)
        }, 500)
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.demo-page {
  padding: 20px;
  .demo-container {
    padding: 30px;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
    h1 { margin-bottom: 20px; color: #303133; }
  }
}
.test-buttons { margin-bottom: 20px; }
.result-area { margin-top: 20px; h3 { margin-bottom: 10px; } }
</style>
