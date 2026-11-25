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

    <!-- ============ PersonOrgFieldSelect 演示（三 Tab，含按字段选择）============ -->
    <h2 class="demo-title">PersonOrgFieldSelect 人员/部门/字段三选组件演示</h2>

    <div>
      <el-button
        type="primary"
        @click="openFieldAdd"
      >新增选择</el-button>
      <el-button @click="openFieldEdit">编辑（含预填）</el-button>
    </div>

    <!-- 结果展示 -->
    <div class="result">
      <p>已选部门（{{ fieldResult.filter(i => i.type === 'org').length }}）：{{ fieldResult.filter(i => i.type === 'org').map(i => i.name).join('、') || '无' }}</p>
      <p>已选人员（{{ fieldResult.filter(i => i.type === 'person').length }}）：{{ fieldResult.filter(i => i.type === 'person').map(i => i.name).join('、') || '无' }}</p>
      <p>已选字段（{{ fieldResult.filter(i => i.type === 'fieldCloumn').length }}）：
        <span v-if="fieldResult.filter(i => i.type === 'fieldCloumn').length === 0">无</span>
        <span
          v-for="(f, idx) in fieldResult.filter(i => i.type === 'fieldCloumn')"
          v-else
          :key="idx"
        >
          {{ f.label }} → {{ fieldOptionNames(f) }}<span v-if="idx < fieldResult.filter(i => i.type === 'fieldCloumn').length - 1">；</span>
        </span>
      </p>
    </div>

    <PersonOrgFieldSelect
      :visible.sync="fieldDialogVisible"
      :initial-data="fieldEditData"
      :fetch-field-api="mockFetchFieldApi"
      :max-field-count="2"
      title="选择人员/部门"
      @confirm="handleFieldConfirm"
    />
  </div>
</template>

<script>
import PersonOrgSelect from '@/components/PersonOrgSelect/index.vue'
import PersonOrgFieldSelect from '@/components/PersonOrgFieldSelect/index.vue'

// mock 字段接口数据（人员类型 + 工作性质）
function mockFetchFieldApi() {
  return Promise.resolve({
    code: 0,
    data: {
      codeList: [
        {
          id: '5001',
          label: '人员类型',
          type: 'fieldCloumn',
          selectIds: '',
          children: [
            { codeItemId: '50010001', codeSetId: '5001', superId: '-1', codeItemName: '合伙人', codeItemStatus: '1' },
            { codeItemId: '50010002', codeSetId: '5001', superId: '-1', codeItemName: '正式员工', codeItemStatus: '1' },
            { codeItemId: '50010003', codeSetId: '5001', superId: '-1', codeItemName: '实习生', codeItemStatus: '1' },
            { codeItemId: '50010004', codeSetId: '5001', superId: '-1', codeItemName: '高管', codeItemStatus: '1' }
          ]
        },
        {
          id: '6001',
          label: '工作性质',
          type: 'fieldCloumn',
          selectIds: '',
          children: [
            { codeItemId: '60010001', codeSetId: '6001', superId: '-1', codeItemName: '全职', codeItemStatus: '1' },
            { codeItemId: '60010002', codeSetId: '6001', superId: '-1', codeItemName: '兼职', codeItemStatus: '1' },
            { codeItemId: '60010003', codeSetId: '6001', superId: '-1', codeItemName: '外包', codeItemStatus: '1' }
          ]
        }
      ]
    }
  })
}

export default {
  name: 'PersonOrgSelectDemo',
  components: { PersonOrgSelect, PersonOrgFieldSelect },
  data() {
    return {
      // ——— PersonOrgSelect 演示 ———
      dialogVisible: false,
      editData: [],
      orgResult: [],
      personResult: [],

      // ——— PersonOrgFieldSelect 演示 ———
      fieldDialogVisible: false,
      // 编辑预填：扁平数组，按 type 区分（person/org/fieldCloumn）
      fieldEditData: [],
      // 确认结果：扁平数组，按 type 拆分展示
      fieldResult: [],
      mockFetchFieldApi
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
    },

    // ——— PersonOrgFieldSelect 演示方法 ———

    // 新增（空白）
    openFieldAdd() {
      this.fieldEditData = []
      this.fieldDialogVisible = true
    },

    // 编辑（含预填：1个部门 + 1名人员 + 1个字段行，扁平数组格式）
    openFieldEdit() {
      this.fieldEditData = [
        { id: 'p_001', copId: 'p_001', name: '张三', type: 'person', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_001' },
        { id: 'dept_tech', copId: 'dept_tech', name: '技术研发部', type: 'org', superId: 'root_001', orgFullName: '总公司>技术研发部' },
        {
          id: '5001',
          label: '人员类型',
          type: 'fieldCloumn',
          selectIds: '50010002,50010003',
          children: [
            { codeItemId: '50010001', codeSetId: '5001', superId: '-1', codeItemName: '合伙人', codeItemStatus: '1' },
            { codeItemId: '50010002', codeSetId: '5001', superId: '-1', codeItemName: '正式员工', codeItemStatus: '1' },
            { codeItemId: '50010003', codeSetId: '5001', superId: '-1', codeItemName: '实习生', codeItemStatus: '1' },
            { codeItemId: '50010004', codeSetId: '5001', superId: '-1', codeItemName: '高管', codeItemStatus: '1' }
          ]
        }
      ]
      this.fieldDialogVisible = true
    },

    // 确定回调：result 为扁平数组，直接存储后模板按 type 过滤展示
    handleFieldConfirm(result) {
      this.fieldResult = Array.isArray(result) ? result : []
    },

    // 展示字段已选选项名称（通过 children 映射）
    fieldOptionNames(field) {
      if (!field.selectIds) return '未选择选项'
      const ids = field.selectIds.split(',').filter(Boolean)
      const children = field.children || []
      const names = ids.map(id => {
        const item = children.find(c => c.codeItemId === id)
        return item ? item.codeItemName : id
      })
      return names.join('、') || '未选择选项'
    }
  }
}
</script>

<style lang="less" scoped>
.person-org-demo {
  padding: 24px;
  .demo-title {
    margin-top: 32px;
    margin-bottom: 16px;
    font-size: 18px;
    font-weight: 600;
  }
  .result {
    margin-top: 16px;
    padding: 12px 16px;
    background: #f5f7fa;
    border-radius: 4px;
    line-height: 1.8;
  }
}
</style>
