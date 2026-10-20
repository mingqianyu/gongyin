<template>
  <!--
    SelectTreePanel 主入口
    职责：
    1. 根据 useDialog 切换 Dialog 外壳 / 嵌入式 div
    2. 渲染 footer（取消 / 保存 / 校验失败提示）
    3. 转发 props 到 PanelBody，接收 PanelBody 的 change 事件
    4. handleConfirm 时从 PanelBody 拉取已选项做校验和 emit confirm

    所有 panel 内的 UI 和业务逻辑都在 PanelBody.vue 里，本文件只管外壳和确认/校验流程。
  -->
  <div>
    <!-- ===== Dialog 模式 ===== -->
    <el-dialog
      v-if="useDialog"
      :visible="visible"
      :title="dialogTitle"
      :width="dialogWidth"
      :close-on-click-modal="false"
      @close="handleCancel"
    >
      <PanelBody
        ref="body"
        :key="selectType"
        :select-type="selectType"
        :edit-mode="editMode"
        :initial-data="initialData"
        :fetch-api="fetchApi"
        :max-count="maxCount"
        :filters="filters"
        :show-pay-structure="showPayStructure"
        :filter-layout="filterLayout"
        :right-filter="rightFilter"
        :use-id-as-key="useIdAsKey"
        @change="handleChange"
      />
      <div
        slot="footer"
        class="dialog-footer"
      >
        <span
          v-if="validateError"
          class="validate-error"
        >
          {{ validateErrorText }}
          <a
            class="download-link"
            @click="handleDownload"
          >下载</a>
          以查看详情
        </span>
        <el-button @click="handleCancel">取消</el-button>
        <el-button
          type="danger"
          :loading="confirmLoading"
          @click="handleConfirm"
        >保存</el-button>
      </div>
    </el-dialog>

    <!-- ===== 嵌入式模式 ===== -->
    <PanelBody
      v-else
      ref="body"
      :key="selectType"
      :select-type="selectType"
      :edit-mode="editMode"
      :initial-data="initialData"
      :fetch-api="fetchApi"
      :max-count="maxCount"
      :filters="filters"
      :show-pay-structure="showPayStructure"
      :filter-layout="filterLayout"
      :right-filter="rightFilter"
      :use-id-as-key="useIdAsKey"
      @change="handleChange"
    />
  </div>
</template>

<script>
import PanelBody from './PanelBody.vue'

export default {
  name: 'SelectTreePanel',
  components: { PanelBody },
  props: {
    // 选择模式：'person' 选人员 | 'org' 选组织 | 'personOrg' 选组织(左侧展示禁用人员+按人员筛选)
    selectType: { type: String, default: 'person' },
    // 是否使用弹窗模式。false 为嵌入式（PanelBody mounted 后自动加载数据）
    useDialog: { type: Boolean, default: true },
    // 弹窗显隐（支持 .sync 修饰符），仅 useDialog=true 时生效
    visible: { type: Boolean, default: false },
    // 编辑模式：'add' 新增 / 'edit' 可修改 / 'edit-disabled' 禁用（预填项不可取消）
    editMode: {
      type: String,
      default: 'add',
      validator: v => ['add', 'edit', 'edit-disabled'].includes(v)
    },
    // 预填数据（编辑模式时传入，格式同 confirm 事件返回值）
    initialData: { type: Array, default: () => [] },
    // 弹窗宽度
    dialogWidth: { type: String, default: '860px' },
    // 弹窗标题（为空时根据 selectType 自动设置）
    title: { type: String, default: '' },
    // 数据源函数，签名：(params) => Promise<TreeNode[]>。为空时使用内置默认接口
    fetchApi: { type: Function, default: null },
    // 保存前校验函数，签名：(selectedItems) => Promise<boolean>。返回 false 阻断提交并显示提示
    validateApi: { type: Function, default: null },
    // 下载处理函数，签名：(selectedItems) => void。
    // 有值时点击「下载」优先调用此函数；同时始终 emit 'download' 保持向后兼容。
    // 注意：downloadApi 与 @download 二者择一使用，避免下载逻辑被执行两次
    downloadApi: { type: Function, default: null },
    // 最大可选数量，0 表示不限制
    maxCount: { type: Number, default: 0 },
    // 左侧筛选项配置（预留扩展）
    filters: { type: Array, default: () => [] },
    // 是否显示「计薪方式」筛选下拉。
    // false 时该项隐藏，搜索框与排班状态自动等分整行宽度
    showPayStructure: { type: Boolean, default: true },
    // 左侧筛选项布局配置（透传给 PanelBody）。
    // 类似 element-ui 的 layout，用逗号分隔字符串按顺序控制左侧筛选框显示与排列。
    // 支持的 key：'name' / 'personType' / 'classManagerId' / 'payStructure' / 'employeeType'。
    filterLayout: { type: String, default: 'name, personType, classManagerId, payStructure' },
    // 是否显示右侧「已选人员」筛选框（透传给 PanelBody）。默认 false 不展示。
    rightFilter: { type: Boolean, default: false },
    // ===== 新增：唯一标识字段配置 =====
    // false（默认）：以 superIdAndUserId 作为唯一标识，保持原有逻辑不变。
    // true：以 id 作为唯一标识。适用于后端未存储 superIdAndUserId、编辑时只回传
    //      { id, copId, name, type } 的场景，否则预填数据无法在树中定位、编辑态无法复现。
    // 前提：后端返回的 id 在整棵树内（人员 + 部门）唯一。
    useIdAsKey: { type: Boolean, default: false },
    // 自定义左下角校验错误文案。有值时优先展示；为空时按 selectType 自动生成默认文案
    errorText: { type: String, default: '' }
  },
  data() {
    return {
      confirmLoading: false,    // 保存按钮 loading（校验接口调用中）
      validateError: false      // 校验失败标志，控制左下角提示显隐
    }
  },
  computed: {
    dialogTitle() {
      if (this.title) return this.title
      // person → 选择人员；org / personOrg → 选择组织
      return this.selectType === 'person' ? '选择人员' : '选择组织'
    },
    validateErrorText() {
      // 优先使用外部传入的自定义文案，为空时按 selectType 自动生成
      if (this.errorText) return this.errorText
      // org / personOrg 选的都是机构，走机构文案；person 走人员文案
      return this.selectType !== 'person'
        ? '所选机构存在已设置排班人员, 点击'
        : '所选人员范围存在已设置排班人员, 点击'
    }
  },
  mounted() {
    // 嵌入式模式下挂载即触发数据加载（Dialog 模式由 watch visible 触发）
    if (!this.useDialog) {
      this.$nextTick(() => this.$refs.body && this.$refs.body.initPanel())
    }
  },
  watch: {
    visible(val) {
      if (!this.useDialog) return
      if (val) {
        // 打开：重置外壳标志，触发 PanelBody 重新初始化（拉数据 + 预填）
        this.validateError = false
        this.confirmLoading = false
        this.$nextTick(() => this.$refs.body && this.$refs.body.initPanel())
      } else {
        // 关闭：清空所有交互状态，确保下次打开是干净的（覆盖取消/保存/X/外部 visible=false 四条路径）
        // 关闭动画约 300ms，期间内容已淡出，同步清空用户感知不到状态闪烁
        this.validateError = false
        this.confirmLoading = false
        if (this.$refs.body) this.$refs.body.reset()
      }
    }
  },
  methods: {
    /**
     * PanelBody 的 change 事件转发
     * 同时清除上一次的校验失败标志：用户改变选择后再保存应重新校验
     */
    handleChange(items) {
      if (this.validateError) this.validateError = false
      this.$emit('change', items)
    },

    /**
     * 保存按钮点击：先调用 validateApi 校验（如有），通过后 emit confirm
     * 校验失败时显示左下角红色提示并阻断
     */
    async handleConfirm() {
      const selected = this.$refs.body ? this.$refs.body.getSelected() : []
      if (this.validateApi) {
        this.confirmLoading = true
        this.validateError = false
        try {
          const valid = await this.validateApi(selected)
          if (!valid) {
            this.validateError = true
            return
          }
        } finally {
          this.confirmLoading = false
        }
      }
      this.$emit('confirm', selected)
      this.$emit('update:visible', false)
    },

    handleCancel() {
      this.validateError = false
      this.$emit('cancel')
      this.$emit('update:visible', false)
    },

    /** 校验失败时点击下载详情：优先调用 downloadApi，同时 emit download 保持兼容 */
    handleDownload() {
      const selected = this.$refs.body ? this.$refs.body.getSelected() : []
      if (this.downloadApi) this.downloadApi(selected)
      this.$emit('download', selected)
    },

    /** 对外暴露：获取当前已选项（兼容旧 API） */
    getSelected() {
      return this.$refs.body ? this.$refs.body.getSelected() : []
    },

    /** 对外暴露：清空所有选中状态（兼容旧 API） */
    reset() {
      if (this.$refs.body) this.$refs.body.reset()
    }
  }
}
</script>

<style lang="less" scoped>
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
