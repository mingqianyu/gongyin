<template>
  <!--
    TaxUpgradeNotice 个税算税功能升级通告弹窗
    职责：
    1. 基于 CommonDialog 渲染升级通告文案（含红色高亮关键句）
    2. 底部「下次不再提醒」勾选 + 红色「确认」按钮
    3. 通过 localStorage 控制显隐：勾选后不再弹出
    用法：父级通过 :visible.sync 控制显隐（同 el-dialog），如 this.noticeVisible = true。
         当 respectDismiss=true（默认）且用户已勾选「下次不再提醒」时，即使置 true 也不会显示。
  -->
  <CommonDialog
    :visible.sync="innerVisible"
    title="个税算税功能升级通告"
    width="640px"
  >
    <div class="notice-content">
      <p>亲爱的工银薪管家客户您好：</p>
      <p class="indent">目前针对“个税算税”功能，系统已进行了升级，详情如下：</p>
      <p class="indent">
        1、正常工资薪金（即月度工资）的所得类型，<span class="highlight">支持一月多次发薪的使用场景</span>，您可在相同所属期内，按需创建多个算税批次，并完成后续的发薪、申报。
      </p>
      <p class="indent">2、本次升级列表增加了“工资模板”的数据展示及查询条件，提高查询效率。</p>
      <p class="indent">3、创建算税批次时，优先选择工资模板，提高创建效率。</p>
      <p class="notice-tip-title">注意事项：</p>
      <p class="indent">
        1、为避免后续个税申报时失败，提高申报效率，<span class="highlight">除“正常工资薪金”外，其他所得类型暂不支持一月创建多批次</span>。
      </p>
      <p class="indent">
        2、您历史创建的算税批次中，<span class="highlight">如存在相同所属期内有多条算税批次的情况，建议您仅保留最后创建的算税批次</span>，避免影响后续的个税申报。
      </p>
      <p class="notice-footer-tip">请仔细阅读以上内容，建议完全确认无误后再关闭</p>
    </div>

    <div
      slot="footer"
      class="notice-footer"
    >
      <!-- 自定义复选框：原生 div 模拟，选中色为重点文字红色 -->
      <div
        class="notice-checkbox"
        @click="dontRemind = !dontRemind"
      >
        <span
          class="notice-checkbox__box"
          :class="{ 'is-checked': dontRemind }"
        >
          <i
            v-if="dontRemind"
            class="notice-checkbox__tick"
          />
        </span>
        <span class="notice-checkbox__label">下次不再提醒</span>
      </div>
      <div class="notice-footer__btn">
        <el-button
          class="notice-confirm-btn"
          type="primary"
          @click="handleConfirm"
        >确认</el-button>
      </div>
    </div>
  </CommonDialog>
</template>

<script>
import CommonDialog from '@/components/CommonDialog/index.vue'

export default {
  name: 'TaxUpgradeNotice',
  components: { CommonDialog },
  props: {
    // 弹窗显隐（支持 .sync 修饰符），由父级控制，同 el-dialog 的 visible
    visible: { type: Boolean, default: false },
    // localStorage 存储 key，标记用户已勾选「下次不再提醒」
    storageKey: { type: String, default: 'tax_upgrade_notice_dismissed' },
    // 是否遵从「下次不再提醒」标记：true 时已勾选过则不弹出（业务场景）；false 时强制弹出（调试/预览）
    respectDismiss: { type: Boolean, default: true }
  },
  data() {
    return {
      innerVisible: false, // 实际控制 CommonDialog 的显隐
      dontRemind: false    // 「下次不再提醒」勾选状态
    }
  },
  watch: {
    visible: {
      immediate: true,
      handler(val) {
        if (val) {
          // 父级请求打开：若遵从标记且已勾选过则直接拒绝并同步关闭父级状态
          if (this.respectDismiss && localStorage.getItem(this.storageKey) === 'true') {
            this.$emit('update:visible', false)
            return
          }
          this.dontRemind = false // 每次打开重置勾选状态
          this.innerVisible = true
        } else {
          this.innerVisible = false
        }
      }
    },
    // CommonDialog 内部关闭（X / 遮罩 / ESC）时同步父级 visible
    innerVisible(val) {
      if (!val && this.visible) this.$emit('update:visible', false)
    }
  },
  methods: {
    /** 确认：按勾选状态写入标记，关闭并通知父组件 */
    handleConfirm() {
      if (this.dontRemind) {
        localStorage.setItem(this.storageKey, 'true')
      }
      this.innerVisible = false
      this.$emit('update:visible', false)
      this.$emit('confirm', { dontRemind: this.dontRemind })
    }
  }
}
</script>

<style lang="less" scoped>
@brand-red: #c7000b;
@brand-red-hover: #a80009;

.notice-content {
  font-size: 15px;
  line-height: 1.9;
  color: #303133;

  p {
    margin: 0 0 6px;
  }
  // 段落首行缩进，模拟正文排版
  .indent {
    text-indent: 2em;
  }
  // 红色加粗高亮关键句
  .highlight {
    color: @brand-red;
    font-weight: 600;
  }
  .notice-tip-title {
    margin-top: 14px;
  }
  // 底部灰色提示
  .notice-footer-tip {
    margin-top: 22px;
    text-align: center;
    font-size: 13px;
    color: #909399;
    text-indent: 0;
  }
}

.notice-footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;

  &__btn {
    width: 100%;
    text-align: center;
  }
}

// 自定义复选框（原生 div 模拟，选中色为重点红色）
.notice-checkbox {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  user-select: none;

  &__box {
    position: relative;
    width: 16px;
    height: 16px;
    border: 1px solid #c0c4cc;
    border-radius: 2px;
    background: #fff;
    box-sizing: border-box;
    transition: all 0.2s;

    &.is-checked {
      border-color: @brand-red;
      background: @brand-red;
    }
  }

  // 勾选标记（CSS 绘制的对勾）
  &__tick {
    position: absolute;
    top: 1px;
    left: 5px;
    width: 4px;
    height: 8px;
    border: 1px solid #fff;
    border-top: 0;
    border-left: 0;
    transform: rotate(45deg);
    box-sizing: content-box;
  }

  &__label {
    margin-left: 8px;
    font-size: 14px;
    color: #606266;
  }
}

// 红色确认按钮
.notice-confirm-btn {
  min-width: 140px;
  background-color: @brand-red;
  border-color: @brand-red;

  &:hover,
  &:focus {
    background-color: @brand-red-hover;
    border-color: @brand-red-hover;
  }
}
</style>
