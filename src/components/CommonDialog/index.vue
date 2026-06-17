<template>
  <!--
    CommonDialog 通用公共弹窗
    职责：
    1. 基于 el-dialog 二次封装，参数对齐 el-dialog，支持 :visible.sync
    2. 统一样式：边框卡片、标题居中 + 底部分隔线、底部按钮区居中、确认按钮工银红主题
    3. 内容用默认 slot；底部默认提供「取消/确认」按钮，可用 footer slot 完全覆盖；标题可用 title slot 覆盖
    后续所有公共弹窗复用本组件，只需传 props 或填充 slot。
  -->
  <el-dialog
    custom-class="common-dialog"
    :visible="visible"
    :width="width"
    :close-on-click-modal="closeOnClickModal"
    :show-close="showClose"
    :append-to-body="appendToBody"
    :modal-append-to-body="appendToBody"
    @close="handleClose"
  >
    <!-- 标题：居中加粗 + 底部分隔线，支持 title slot 覆盖 -->
    <div
      slot="title"
      class="common-dialog__title"
    >
      <slot name="title">{{ title }}</slot>
    </div>

    <!-- 内容区 -->
    <div class="common-dialog__body">
      <slot />
    </div>

    <!-- 底部：默认按钮区，可用 footer slot 完全覆盖 -->
    <div
      v-if="showFooter"
      slot="footer"
      class="common-dialog__footer"
    >
      <slot name="footer">
        <!-- 自定义按钮组：传 buttons 时优先渲染，点击通过 command 事件回调父级方法 -->
        <template v-if="buttons.length">
          <el-button
            v-for="(btn, idx) in buttons"
            :key="btn.command || idx"
            :type="btn.type || 'default'"
            :plain="!!btn.plain"
            :loading="!!btn.loading"
            :disabled="!!btn.disabled"
            :class="{ 'common-dialog__confirm': btn.brand }"
            @click="handleCommand(btn)"
          >{{ btn.text }}</el-button>
        </template>
        <!-- 默认按钮：未传 buttons 时使用 -->
        <template v-else>
          <el-button
            v-if="showCancel"
            @click="handleCancel"
          >{{ cancelText }}</el-button>
          <el-button
            class="common-dialog__confirm"
            type="primary"
            @click="handleConfirm"
          >{{ confirmText }}</el-button>
        </template>
      </slot>
    </div>
  </el-dialog>
</template>

<script>
export default {
  name: 'CommonDialog',
  props: {
    // 弹窗显隐（支持 .sync 修饰符）
    visible: { type: Boolean, default: false },
    // 标题文本（可用 title slot 覆盖）
    title: { type: String, default: '' },
    // 弹窗宽度
    width: { type: String, default: '560px' },
    // 点击遮罩是否关闭
    closeOnClickModal: { type: Boolean, default: false },
    // 是否显示右上角关闭按钮
    showClose: { type: Boolean, default: true },
    // 是否将弹窗插入 body（避免被父级样式/层级影响）
    appendToBody: { type: Boolean, default: true },
    // 是否显示底部区域
    showFooter: { type: Boolean, default: true },
    // 确认按钮文案
    confirmText: { type: String, default: '确认' },
    // 是否显示取消按钮
    showCancel: { type: Boolean, default: false },
    // 取消按钮文案
    cancelText: { type: String, default: '取消' },
    // 自定义底部按钮组。每项格式：
    //   { text: '去申报', command: 'declare', type: 'primary', brand: true, plain: false, loading: false, disabled: false, closeOnClick: false }
    // 点击时触发 command 事件，父级监听 @command 并按 command 标识调用自身方法
    buttons: { type: Array, default: () => [] }
  },
  methods: {
    /** 确认按钮 */
    handleConfirm() {
      this.$emit('confirm')
    },
    /** 取消按钮 */
    handleCancel() {
      this.$emit('cancel')
      this.$emit('update:visible', false)
    },
    /**
     * 自定义按钮点击：emit command 事件让父级处理（如点「去申报」调父级 getList）
     * @param {Object} btn 按钮配置
     */
    handleCommand(btn) {
      this.$emit('command', btn.command, btn)
      // closeOnClick 为 true 时点击后自动关闭弹窗
      if (btn.closeOnClick) this.$emit('update:visible', false)
    },
    /** 关闭（X / 遮罩 / ESC）：同步 visible 并对外通知 */
    handleClose() {
      this.$emit('close')
      this.$emit('update:visible', false)
    }
  }
}
</script>

<style lang="less" scoped>
// 工银红主题色
@brand-red: #c7000b;
@brand-red-hover: #a80009;

/deep/ .common-dialog {
  border-radius: 8px;
  overflow: hidden;

  // 标题区：居中 + 底部分隔线
  .el-dialog__header {
    padding: 18px 24px 16px;
    border-bottom: 1px solid #e4e7ed;
    text-align: center;
  }
  .el-dialog__headerbtn {
    top: 20px;
  }

  // 内容区
  .el-dialog__body {
    padding: 24px 28px;
    color: #303133;
  }

  // 底部区：居中
  .el-dialog__footer {
    padding: 8px 24px 28px;
    text-align: center;
  }
}

.common-dialog__title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

// 确认按钮：工银红主题
.common-dialog__confirm {
  min-width: 120px;
  background-color: @brand-red;
  border-color: @brand-red;

  &:hover,
  &:focus {
    background-color: @brand-red-hover;
    border-color: @brand-red-hover;
  }
}
</style>
