<template>
  <span class="table-filter-header">
    <span class="table-filter-header__label">{{ label }}</span>
    <el-popover
      ref="popover"
      placement="bottom-start"
      :width="popoverWidth"
      trigger="click"
      popper-class="table-filter-header__popover"
    >
      <!-- 触发器：仅一个下拉箭头图标，选中筛选值后高亮 -->
      <i
        slot="reference"
        class="table-filter-header__icon el-icon-caret-bottom"
        :class="{ 'is-active': hasValue }"
      ></i>
      <el-select
        :value="value"
        size="mini"
        :placeholder="placeholder"
        :clearable="clearable"
        :filterable="filterable"
        :disabled="disabled"
        :style="{ width: width }"
        :popper-append-to-body="false"
        @input="handleInput"
        @change="handleChange"
      >
        <el-option
          v-for="item in options"
          :key="item.value"
          :label="item.label"
          :value="item.value"
          :disabled="item.disabled"
        />
      </el-select>
    </el-popover>
  </span>
</template>

<script>
/**
 * 表格表头单选筛选
 * 样式：表头标题后只显示一个小图标，点击图标弹出 el-select 单选下拉
 * 用户选择后抛出 change 事件，由页面调用初始化/刷新表格的方法
 * 用法（放在 el-table-column 的 header 插槽中）：
 * <el-table-column prop="date">
 *   <template slot="header">
 *     <TableSelectFilter
 *       label="日期"
 *       v-model="filters.date"
 *       :options="dateOptions"
 *       @change="initTable"
 *     />
 *   </template>
 * </el-table-column>
 */
export default {
  name: 'TableSelectFilter',
  props: {
    // 表头标题
    label: {
      type: String,
      default: ''
    },
    // v-model 绑定的当前筛选值
    value: {
      type: [String, Number, Boolean],
      default: ''
    },
    // 下拉选项，格式 [{ label, value, disabled? }]
    options: {
      type: Array,
      default: () => []
    },
    placeholder: {
      type: String,
      default: '请选择'
    },
    // 是否支持清空（清空后筛选值变为 ''）
    clearable: {
      type: Boolean,
      default: true
    },
    // 是否可输入过滤选项
    filterable: {
      type: Boolean,
      default: false
    },
    disabled: {
      type: Boolean,
      default: false
    },
    // 下拉框宽度
    width: {
      type: String,
      default: '140px'
    },
    // 弹层宽度
    popoverWidth: {
      type: [String, Number],
      default: 180
    }
  },
  computed: {
    // 是否有已选筛选值，用于图标高亮
    hasValue() {
      return this.value !== '' && this.value !== null && this.value !== undefined
    }
  },
  methods: {
    handleInput(val) {
      // 支持 v-model
      this.$emit('input', val)
    },
    handleChange(val) {
      // 关闭弹层，并把新值抛给页面触发初始化表格
      this.$refs.popover && this.$refs.popover.doClose()
      this.$emit('change', val)
    }
  }
}
</script>

<style scoped>
.table-filter-header {
  display: inline-flex;
  align-items: center;
}
.table-filter-header__icon {
  margin-left: 4px;
  font-size: 12px;
  color: #c0c4cc;
  cursor: pointer;
  transition: color 0.2s;
}
.table-filter-header__icon:hover {
  color: #409eff;
}
.table-filter-header__icon.is-active {
  color: #409eff;
}
</style>

<style>
/* 让弹层内的下拉框去掉多余边距 */
.table-filter-header__popover {
  padding: 8px 10px;
  min-width: 0;
}
</style>
