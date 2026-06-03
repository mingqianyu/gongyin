<template>
  <div>
    <!-- Dialog 模式 -->
    <el-dialog v-if="useDialog" :visible="visible" :title="dialogTitle" :width="dialogWidth"
      :close-on-click-modal="false" @close="handleCancel">
      <div class="select-tree-panel" v-loading="loading">
        <div class="panel-left">
          <div class="panel-header">
            <span class="panel-title">{{ leftTitle }}</span>
            <span class="panel-count" v-if="selectType === 'person'">共 <em>{{ totalPersonCount }}</em> 名人员</span>
            <el-button v-if="selectType === 'person'" type="text" size="small" class="btn-select-all" @click="handleSelectAll">全选</el-button>
          </div>
          <div class="filter-area" v-if="selectType === 'person'">
            <el-input v-model="searchText" prefix-icon="el-icon-search" placeholder="请输入人员名称,工号搜索"
              clearable size="small" class="filter-input" @input="handleSearch" @clear="handleSearch" />
            <div class="filter-selects">
              <el-select v-model="filterGyh2" placeholder="排班状态" clearable size="small" @change="handleFilterChange">
                <el-option label="已排班" value="1" /><el-option label="未排班" value="0" />
              </el-select>
              <el-select v-model="filterGyh3" placeholder="计薪方式" clearable size="small" @change="handleFilterChange">
                <el-option label="时薪" value="时薪" /><el-option label="月薪" value="月薪" />
              </el-select>
            </div>
          </div>
          <div class="filter-area" v-else>
            <el-input v-model="searchText" prefix-icon="el-icon-search" placeholder="搜索组织名称"
              clearable size="small" class="filter-input" @input="handleOrgSearch" @clear="handleOrgSearch" />
          </div>
          <div class="tree-wrap">
            <vue-easy-tree ref="tree" :data="displayTreeData" show-checkbox node-key="id"
              :check-strictly="selectType === 'org'" :default-expanded-keys="expandedKeys"
              :props="treeProps" :filter-node-method="filterNode" :virtual-scroll="true"
              height="280px" @check="handleCheck" />
          </div>
        </div>
        <div class="panel-middle"><i class="el-icon-sort" style="transform: rotate(90deg);" /></div>
        <div class="panel-right">
          <div class="panel-header">
            <span class="panel-title">{{ rightTitle }}</span>
            <span class="panel-count">已选 <em>{{ selectedItems.length }}</em> {{ selectType === 'person' ? '个人员' : '个组织' }}</span>
            <el-button type="text" size="small" class="btn-clear" @click="handleClear"><i class="el-icon-delete" /> 清空</el-button>
          </div>
          <div class="selected-list">
            <template v-for="item in selectedItems">
              <div class="selected-item" :key="item.id">
                <div class="avatar" v-if="selectType === 'person'">{{ item.name.substring(0, 1) }}</div>
                <span class="item-name">{{ item.name }}</span>
                <i v-if="!item.disabled" class="el-icon-close" @click="handleRemove(item)" />
              </div>
            </template>
          </div>
        </div>
      </div>
      <div slot="footer" class="dialog-footer">
        <span class="validate-error" v-if="validateError">
          {{ validateErrorText }}
          <a class="download-link" @click="handleDownload">下载</a>
          以查看详情
        </span>
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="danger" :loading="confirmLoading" @click="handleConfirm">保存</el-button>
      </div>
    </el-dialog>

    <!-- 嵌入式模式 -->
    <div v-else class="select-tree-panel" v-loading="loading">
      <div class="panel-left">
        <div class="panel-header">
          <span class="panel-title">{{ leftTitle }}</span>
          <span class="panel-count" v-if="selectType === 'person'">共 <em>{{ totalPersonCount }}</em> 名人员</span>
          <el-button v-if="selectType === 'person'" type="text" size="small" class="btn-select-all" @click="handleSelectAll">全选</el-button>
        </div>
        <div class="filter-area" v-if="selectType === 'person'">
          <el-input v-model="searchText" prefix-icon="el-icon-search" placeholder="请输入人员名称,工号搜索"
            clearable size="small" class="filter-input" @input="handleSearch" @clear="handleSearch" />
          <div class="filter-selects">
            <el-select v-model="filterGyh2" placeholder="排班状态" clearable size="small" @change="handleFilterChange">
              <el-option label="已排班" value="1" /><el-option label="未排班" value="0" />
            </el-select>
            <el-select v-model="filterGyh3" placeholder="计薪方式" clearable size="small" @change="handleFilterChange">
              <el-option label="时薪" value="时薪" /><el-option label="月薪" value="月薪" />
            </el-select>
          </div>
        </div>
        <div class="filter-area" v-else>
          <el-input v-model="searchText" prefix-icon="el-icon-search" placeholder="搜索组织名称"
            clearable size="small" class="filter-input" @input="handleOrgSearch" @clear="handleOrgSearch" />
        </div>
        <div class="tree-wrap">
          <vue-easy-tree ref="tree" :data="displayTreeData" show-checkbox node-key="id"
            :check-strictly="selectType === 'org'" :default-expanded-keys="expandedKeys"
            :props="treeProps" :filter-node-method="filterNode" :virtual-scroll="true"
            height="280px" @check="handleCheck" />
        </div>
      </div>
      <div class="panel-middle"><i class="el-icon-sort" style="transform: rotate(90deg);" /></div>
      <div class="panel-right">
        <div class="panel-header">
          <span class="panel-title">{{ rightTitle }}</span>
          <span class="panel-count">已选 <em>{{ selectedItems.length }}</em> {{ selectType === 'person' ? '个人员' : '个组织' }}</span>
          <el-button type="text" size="small" class="btn-clear" @click="handleClear"><i class="el-icon-delete" /> 清空</el-button>
        </div>
        <div class="selected-list">
          <template v-for="item in selectedItems">
            <div class="selected-item" :key="item.id">
              <div class="avatar" v-if="selectType === 'person'">{{ item.name.substring(0, 1) }}</div>
              <span class="item-name">{{ item.name }}</span>
              <i v-if="!item.disabled" class="el-icon-close" @click="handleRemove(item)" />
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import VueEasyTree from '@wchbrad/vue-easy-tree'
import '@wchbrad/vue-easy-tree/src/assets/index.scss'
import { getDefaultTreeList } from './api'

export default {
  name: 'SelectTreePanel',
  components: { VueEasyTree },
  props: {
    // 选择模式：'person' 选人员 | 'org' 选组织
    selectType: { type: String, default: 'person' },
    // 是否使用弹窗模式。false 为嵌入式（挂载后自动加载数据）
    useDialog: { type: Boolean, default: true },
    // 弹窗显隐（支持 .sync 修饰符），仅 useDialog=true 时生效
    visible: { type: Boolean, default: false },
    // 编辑模式：'add' 新增 / 'edit' 可修改 / 'edit-disabled' 禁用（预填项不可取消）
    editMode: { type: String, default: 'add', validator: v => ['add', 'edit', 'edit-disabled'].includes(v) },
    // 预填数据（编辑模式时传入，格式同 confirm 事件返回值）
    initialData: { type: Array, default: () => [] },
    // 弹窗宽度
    dialogWidth: { type: String, default: '860px' },
    // 弹窗标题（为空时根据 selectType 自动设置）
    title: { type: String, default: '' },
    // 数据源函数，签名：(params) => Promise<TreeNode[]>。为空时使用内置 mock 数据
    fetchApi: { type: Function, default: null },
    // 保存前校验函数，签名：(selectedItems) => Promise<boolean>。返回 false 阻断提交并显示提示
    validateApi: { type: Function, default: null },
    // 最大可选数量，0 表示不限制
    maxCount: { type: Number, default: 0 },
    // 左侧筛选项配置（预留扩展）
    filters: { type: Array, default: () => [] }
  },
  mounted() {
    // 嵌入式模式下，挂载后自动加载数据
    if (!this.useDialog) this.initPanel()
  },
  watch: {
    visible(val) {
      // 弹窗每次打开时重新初始化（清空上次状态、重新拉数据）
      if (val && this.useDialog) this.initPanel()
    }
  },
  data() {
    return {
      loading: false,           // 数据加载中
      confirmLoading: false,    // 保存按钮 loading（校验接口调用中）
      validateError: false,    // 校验失败标志，控制左下角提示显隐
      treeData: [],            // 完整树数据（来自 fetchApi 或 mock）
      selectedItems: [],       // 已选项（数组元素含 disabled 字段）
      searchText: '',          // 搜索关键词
      filterGyh2: '',          // 排班状态筛选
      filterGyh3: '',          // 计薪方式筛选
      expandedKeys: [],        // 默认展开的节点 ID
      disabledIdSet: new Set(), // 禁用项 ID 集合（仅 edit-disabled 模式有值）
      totalPersonCount: 0       // 人员总数（loadData 后计算一次缓存）
    }
  },
  computed: {
    dialogTitle() {
      if (this.title) return this.title
      return this.selectType === 'person' ? '选择人员' : '选择组织'
    },
    leftTitle() {
      return this.selectType === 'person' ? '待选择人员列表' : '待选择组织列表'
    },
    rightTitle() {
      return this.selectType === 'person' ? '已选择人员列表' : '已选择组织列表'
    },
    treeProps() {
      return { children: 'children', label: 'name', disabled: 'disabled' }
    },
    displayTreeData() {
      if (this.selectType === 'org') {
        return this.filterOrgOnly(this.treeData)
      }
      return this.treeData
    },
    selectedIdSet() {
      return new Set(this.selectedItems.map(item => item.id))
    },
    validateErrorText() {
      return this.selectType === 'org'
        ? '所选机构存在已设置排班人员, 点击'
        : '所选人员范围存在已设置排班人员, 点击'
    }
  },
  methods: {
    /**
     * 初始化面板（弹窗每次打开 / 嵌入式挂载时调用）
     * 重置所有交互状态，并触发数据加载
     */
    initPanel() {
      this.selectedItems = []
      this.searchText = ''
      this.filterGyh2 = ''
      this.filterGyh3 = ''
      this.validateError = false
      this.confirmLoading = false
      const disabled = this.editMode === 'edit-disabled'
      this.disabledIdSet = disabled ? new Set(this.initialData.map(item => item.id)) : new Set()
      this.loadData()
    },
    /** 对外暴露：获取当前已选项 */
    getSelected() { return this.selectedItems },
    /** 对外暴露：清空所有选中状态 */
    reset() { this.selectedItems = []; this.$refs.tree && this.$refs.tree.setCheckedKeys([]) },

    /**
     * 加载树数据
     * - 传 fetchApi：使用调用方提供的数据源
     * - 未传 fetchApi：使用默认接口 getDefaultTreeList（位于 ./api.js）
     * 加载完成后：计算默认展开节点、人员总数缓存、初始化预填项
     */
    async loadData() {
      this.loading = true
      try {
        const fetcher = this.fetchApi || getDefaultTreeList
        this.treeData = await fetcher({})
        this.expandedKeys = this.getDefaultExpandedKeys(this.treeData)
        this.totalPersonCount = this.flattenPersons(this.treeData).length
        if (this.initialData.length > 0 && this.editMode !== 'add') {
          this.initPreselectedItems()
        }
      } finally {
        this.loading = false
      }
    },

    /** 默认展开根节点和第一级子组织 */
    getDefaultExpandedKeys(data) {
      const keys = []
      if (data[0]) {
        keys.push(data[0].id)
        if (data[0].children) {
          data[0].children.forEach(child => { if (child.type === 'org') keys.push(child.id) })
        }
      }
      return keys
    },

    /**
     * 初始化预填项（编辑模式）
     * - edit 模式：预填到右侧，可自由删除
     * - edit-disabled 模式：预填且左侧节点禁用，右侧不可删除
     */
    initPreselectedItems() {
      const disabled = this.editMode === 'edit-disabled'
      const storeData = this.initialData.map(item => ({ ...item, disabled }))
      this.selectedItems = storeData
      this.$nextTick(() => {
        const ids = storeData.map(item => item.id)
        this.$refs.tree.setCheckedKeys(ids)
        if (disabled) {
          this.markDisabledNodes(this.treeData, this.disabledIdSet)
        }
      })
    },

    /** 递归标记 idSet 中的节点为 disabled */
    markDisabledNodes(nodes, idSet) {
      nodes.forEach(node => {
        if (idSet.has(node.id)) this.$set(node, 'disabled', true)
        if (node.children) this.markDisabledNodes(node.children, idSet)
      })
    },

    /** 树勾选事件入口，按 selectType 分发到对应处理函数 */
    handleCheck(node, checkedInfo) {
      if (this.selectType === 'org') {
        this.handleOrgCheck(node, checkedInfo)
      } else {
        this.handlePersonCheck(node, checkedInfo)
      }
      this.$emit('change', this.selectedItems)
    },

    /**
     * 选组织模式 - 勾选逻辑
     * 1. 取消勾选：从已选移除，恢复下级可选
     * 2. 勾选：移除已选的下级组织，加入当前组织，禁用所有下级
     * 注意：必须用 treeData 中的原始节点（含 children 引用）才能正确联动 disabled 状态
     */
    handleOrgCheck(node, checkedInfo) {
      const isChecked = checkedInfo.checkedKeys.includes(node.id)
      const originalNode = this.findNodeById(this.treeData, node.id) || node
      if (!isChecked) {
        this.selectedItems = this.selectedItems.filter(item => item.id !== node.id)
        this.enableDescendants(originalNode)
        return
      }
      const descendantIds = this.getAllDescendantOrgIds(originalNode)
      this.selectedItems = this.selectedItems.filter(item => !descendantIds.includes(item.id))
      descendantIds.forEach(id => this.$refs.tree.setChecked(id, false))
      const { children, ...orgData } = node
      this.selectedItems.push({ ...orgData, disabled: false })
      this.disableDescendants(originalNode)
    },

    /**
     * 选人员模式 - 勾选逻辑
     * 通过 getCheckedNodes 重建 selectedItems，保留 disabled 项不被覆盖
     */
    handlePersonCheck(node, checkedInfo) {
      const checkedNodes = this.$refs.tree.getCheckedNodes()
      const personNodes = checkedNodes.filter(n => n.type === 'person')
      const disabledItems = this.selectedItems.filter(item => item.disabled)
      const disabledIds = new Set(disabledItems.map(item => item.id))
      const newItems = personNodes
        .filter(n => !disabledIds.has(n.id))
        .map(n => ({ id: n.id, copId: n.copId, name: n.name, type: 'person',
          superId: n.superId, superIdAndUserId: n.superIdAndUserId,
          gyh1: n.gyh1, gyh2: n.gyh2, gyh3: n.gyh3, disabled: false }))
      this.selectedItems = [...disabledItems, ...newItems]
    },

    /** 一键全选当前筛选后可见的人员（上限 1000 人） */
    handleSelectAll() {
      const visiblePersons = this.getFilteredVisiblePersons()
      if (visiblePersons.length > 1000) {
        this.$message.error('一键全选人数支持上限为1000人，请重新选择')
        return
      }
      visiblePersons.forEach(person => {
        if (!this.selectedIdSet.has(person.id)) {
          this.selectedItems.push({ id: person.id, copId: person.copId, name: person.name,
            type: 'person', superId: person.superId, superIdAndUserId: person.superIdAndUserId,
            gyh1: person.gyh1, gyh2: person.gyh2, gyh3: person.gyh3, disabled: false })
        }
      })
      this.syncTreeCheckedKeys()
      this.$emit('change', this.selectedItems)
    },

    /** 搜索（选人员模式）：支持工号/姓名，逗号分隔，上限 50 个关键词 */
    handleSearch() {
      const keywords = this.searchText ? this.searchText.split(/[,，]/).map(s => s.trim()).filter(Boolean) : []
      if (keywords.length > 50) {
        this.$message.warning('批量搜索上限为50人，请减少搜索条件')
        return
      }
      this.$refs.tree.filter({ text: this.searchText, gyh2: this.filterGyh2, gyh3: this.filterGyh3 })
    },
    handleFilterChange() { this.handleSearch() },
    /** 搜索（选组织模式） */
    handleOrgSearch() { this.$refs.tree.filter(this.searchText) },

    /**
     * 树节点过滤函数（vue-easy-tree filter-node-method）
     * 选组织模式：仅按名称过滤
     * 选人员模式：组织节点保留，人员节点按 关键词/排班/计薪 综合匹配
     */
    filterNode(value, data) {
      if (this.selectType === 'org') {
        if (!value) return true
        return data.type === 'org' && data.name.indexOf(value) !== -1
      }
      const { text, gyh2, gyh3 } = value || {}
      if (!text && !gyh2 && !gyh3) return true
      if (data.type === 'org') return true
      const keywords = text ? text.split(/[,，]/).map(s => s.trim()).filter(Boolean) : []
      const matchText = keywords.length === 0 || keywords.some(kw =>
        data.name.includes(kw) || (data.gyh1 && data.gyh1.includes(kw)))
      const matchGyh2 = !gyh2 || data.gyh2 === gyh2
      const matchGyh3 = !gyh3 || data.gyh3 === gyh3
      return matchText && matchGyh2 && matchGyh3
    },

    /**
     * 右侧单项删除
     * 选组织模式下额外恢复其下级可选，再保证其他已选组织的下级仍禁用
     */
    handleRemove(item) {
      this.selectedItems = this.selectedItems.filter(i => i.id !== item.id)
      this.$refs.tree.setChecked(item.id, false)
      if (this.selectType === 'org') {
        const treeNode = this.findNodeById(this.treeData, item.id)
        if (treeNode) this.enableDescendants(treeNode)
        this.selectedItems.forEach(selected => {
          const selNode = this.findNodeById(this.treeData, selected.id)
          if (selNode) this.disableDescendants(selNode)
        })
      }
      this.$emit('change', this.selectedItems)
    },

    /** 一键清空（保留 disabled 项），选组织模式下恢复所有节点可选 */
    handleClear() {
      const disabledItems = this.selectedItems.filter(item => item.disabled)
      this.selectedItems = disabledItems
      const keys = disabledItems.map(item => item.id)
      this.$refs.tree.setCheckedKeys(keys)
      if (this.selectType === 'org') this.enableAllNodes(this.treeData)
      this.$emit('change', this.selectedItems)
    },

    /**
     * 保存按钮点击：先调用 validateApi 校验（如有），通过后 emit confirm
     * 校验失败时显示左下角红色提示并阻断
     */
    async handleConfirm() {
      if (this.validateApi) {
        this.confirmLoading = true
        this.validateError = false
        try {
          const valid = await this.validateApi(this.selectedItems)
          if (!valid) {
            this.validateError = true
            return
          }
        } finally {
          this.confirmLoading = false
        }
      }
      this.$emit('confirm', this.selectedItems)
      this.$emit('update:visible', false)
    },
    handleCancel() { this.validateError = false; this.$emit('cancel'); this.$emit('update:visible', false) },

    /** 校验失败时点击下载详情（具体逻辑由调用方接管） */
    handleDownload() {
      this.$emit('download', this.selectedItems)
    },

    /** 同步树勾选状态到 selectedItems */
    syncTreeCheckedKeys() {
      const ids = this.selectedItems.map(item => item.id)
      this.$refs.tree.setCheckedKeys(ids)
    },

    /** 获取当前筛选条件下可见的人员（用于一键全选） */
    getFilteredVisiblePersons() {
      const allPersons = this.flattenPersons(this.treeData)
      const keywords = this.searchText ? this.searchText.split(/[,，]/).map(s => s.trim()).filter(Boolean) : []
      return allPersons.filter(p => {
        const matchText = keywords.length === 0 || keywords.some(kw => p.name.includes(kw) || (p.gyh1 && p.gyh1.includes(kw)))
        const matchGyh2 = !this.filterGyh2 || p.gyh2 === this.filterGyh2
        const matchGyh3 = !this.filterGyh3 || p.gyh3 === this.filterGyh3
        return matchText && matchGyh2 && matchGyh3
      })
    },

    /** 递归提取所有人员节点 */
    flattenPersons(nodes, result = []) {
      if (!nodes) return result
      nodes.forEach(node => {
        if (node.type === 'person') result.push(node)
        if (node.children) this.flattenPersons(node.children, result)
      })
      return result
    },

    /** 过滤仅保留组织节点（选组织模式用，过滤掉人员节点） */
    filterOrgOnly(nodes) {
      if (!nodes) return []
      return nodes.filter(n => n.type === 'org').map(n => ({
        ...n, children: n.children ? this.filterOrgOnly(n.children) : []
      }))
    },

    /** 获取所有下级组织 ID（不含人员） */
    getAllDescendantOrgIds(node, result = []) {
      if (!node.children) return result
      node.children.forEach(child => {
        if (child.type === 'org') {
          result.push(child.id)
          this.getAllDescendantOrgIds(child, result)
        }
      })
      return result
    },

    // 禁用所有下级组织节点
    disableDescendants(node) {
      if (!node.children) return
      node.children.forEach(child => {
        if (child.type === 'org') {
          this.$set(child, 'disabled', true)
          this.disableDescendants(child)
        }
      })
    },

    /** 恢复指定节点的下级组织可选状态 */
    enableDescendants(node) {
      if (!node.children) return
      node.children.forEach(child => {
        if (child.type === 'org') {
          this.$set(child, 'disabled', false)
          this.enableDescendants(child)
        }
      })
    },

    /** 恢复整树所有节点可选（保留 edit-disabled 模式锁定的项） */
    enableAllNodes(nodes) {
      if (!nodes) return
      nodes.forEach(node => {
        if (node.disabled && !this.disabledIdSet.has(node.id)) this.$set(node, 'disabled', false)
        if (node.children) this.enableAllNodes(node.children)
      })
    },

    /** 根据 ID 在树中查找原始节点（含 children 引用） */
    findNodeById(nodes, id) {
      if (!nodes) return null
      for (const node of nodes) {
        if (node.id === id) return node
        if (node.children) {
          const found = this.findNodeById(node.children, id)
          if (found) return found
        }
      }
      return null
    }
  }
}
</script>

<style lang="less" scoped>
.select-tree-panel {
  display: flex;
  height: 420px;
}
.panel-left {
  flex: 1;
  border: 1px solid #e5e8ed;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.panel-middle {
  width: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 18px;
}
.panel-right {
  flex: 1;
  border: 1px solid #e5e8ed;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.panel-header {
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 12px;
  background: #f7f9fb;
  font-size: 13px;
  color: #444956;
  .panel-title { font-weight: 500; }
  .panel-count { margin-left: 8px; color: #999; em { color: #e9132b; font-style: normal; } }
  .btn-clear { margin-left: auto; color: #e9132b; }
  .btn-select-all { margin-left: auto; color: #e9132b; }
}
.filter-area {
  padding: 8px 10px;
  .filter-input { margin-bottom: 6px; }
  .filter-selects { display: flex; gap: 6px; }
  .filter-selects .el-select { flex: 1; }
}
.select-all-bar {
  padding: 0 12px 4px;
  text-align: right;
  .el-button { color: #e9132b; }
}
.tree-wrap {
  flex: 1;
  overflow-y: auto;
  padding: 0 4px;
}
.selected-list {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 8px;
}
.selected-item {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 8px 0 4px;
  background: #f4f6f8;
  border-radius: 6px;
  font-size: 13px;
  .avatar {
    width: 24px; height: 24px; border-radius: 50%;
    background: rgba(98, 54, 255, 0.3);
    color: #fff; font-size: 11px;
    display: flex; align-items: center; justify-content: center;
    margin-right: 6px;
  }
  .item-name { margin-right: 6px; }
  .el-icon-close { cursor: pointer; color: #e9132b; font-size: 14px; }
}
.dialog-footer {
  display: flex;
  align-items: center;
  text-align: right;
  .validate-error {
    flex: 1;
    text-align: left;
    font-size: 13px;
    color: #e9132b;
    .download-link {
      color: #e9132b;
      text-decoration: underline;
      cursor: pointer;
    }
  }
}
</style>
