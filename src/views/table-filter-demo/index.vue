<template>
  <div class="table-filter-demo">
    <h2>TableSelectFilter 表头单选筛选演示</h2>

    <el-button size="mini" @click="resetFilters">重置筛选</el-button>

    <el-table :data="displayData" border style="width: 100%; margin-top: 12px">
      <el-table-column prop="date" label="日期" sortable width="200">
        <template slot="header">
          <TableSelectFilter
            label="日期"
            v-model="filters.date"
            :options="dateOptions"
            placeholder="选择日期"
            @change="initTable"
          />
        </template>
      </el-table-column>

      <el-table-column prop="name" label="姓名" width="160" />

      <el-table-column prop="address" label="地址" />

      <el-table-column prop="tag" label="标签" width="180">
        <template slot="header">
          <TableSelectFilter
            label="标签"
            v-model="filters.tag"
            :options="tagOptions"
            placeholder="选择标签"
            @change="initTable"
          />
        </template>
        <template slot-scope="scope">
          <el-tag
            :type="scope.row.tag === '家' ? 'primary' : 'success'"
            disable-transitions
          >{{ scope.row.tag }}</el-tag>
        </template>
      </el-table-column>
    </el-table>

    <p class="summary">共 {{ displayData.length }} 条</p>
  </div>
</template>

<script>
import TableSelectFilter from '@/components/TableSelectFilter/index.vue'

export default {
  name: 'TableFilterDemo',
  components: { TableSelectFilter },
  data() {
    return {
      // 当前筛选条件，空字符串表示不筛选
      filters: {
        date: '',
        tag: ''
      },
      // 日期筛选项
      dateOptions: [
        { label: '2016-05-01', value: '2016-05-01' },
        { label: '2016-05-02', value: '2016-05-02' },
        { label: '2016-05-03', value: '2016-05-03' },
        { label: '2016-05-04', value: '2016-05-04' }
      ],
      // 标签筛选项
      tagOptions: [
        { label: '家', value: '家' },
        { label: '公司', value: '公司' }
      ],
      // 表格全量数据（相当于接口返回）
      tableData: [
        { date: '2016-05-02', name: '王小虎', address: '上海市普陀区金沙江路 1518 弄', tag: '家' },
        { date: '2016-05-04', name: '王小虎', address: '上海市普陀区金沙江路 1517 弄', tag: '公司' },
        { date: '2016-05-01', name: '王小虎', address: '上海市普陀区金沙江路 1519 弄', tag: '家' },
        { date: '2016-05-03', name: '王小虎', address: '上海市普陀区金沙江路 1516 弄', tag: '公司' }
      ],
      // 表格展示数据（筛选后）
      displayData: []
    }
  },
  mounted() {
    this.initTable()
  },
  methods: {
    // 初始化（刷新）表格：按当前筛选条件加载数据
    initTable() {
      const { date, tag } = this.filters
      this.displayData = this.tableData.filter(row => {
        if (date && row.date !== date) return false
        if (tag && row.tag !== tag) return false
        return true
      })
    },
    resetFilters() {
      this.filters = { date: '', tag: '' }
      this.initTable()
    }
  }
}
</script>

<style scoped>
.summary {
  margin-top: 12px;
  color: #909399;
  font-size: 13px;
}
</style>
