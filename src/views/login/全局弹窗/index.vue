<template>
  <div class="dialog-demo">
    <div class="demo-container">
      <h1>全局弹窗组件演示</h1>
      <p class="doc-link">
        查看完整使用说明文档：
        <router-link to="/dialog-demo" target="_blank">/dialog-demo</router-link>
      </p>

      <!-- 个税算税功能升级通告 -->
      <section class="demo-section">
        <h3>个税算税功能升级通告（TaxUpgradeNotice）</h3>
        <p class="desc">
          进入页面时自动按 localStorage 决定是否弹出（模拟“每次进入个税算税菜单”）。勾选“下次不再提醒”并确认后，再次进入不再弹出。
        </p>
        <div class="btn-group">
          <el-button
            type="primary"
            @click="simulateEnter"
          >模拟进入菜单（按标记弹出）</el-button>
          <el-button @click="forceShow">强制弹出（忽略标记）</el-button>
          <el-button
            type="info"
            plain
            @click="clearFlag"
          >清除“下次不再提醒”标记</el-button>
        </div>
        <p class="flag-state">
          当前标记状态：<span :class="dismissed ? 'flag-on' : 'flag-off'">{{ dismissed ? '已勾选下次不再提醒（不会弹出）' : '未勾选（会弹出）' }}</span>
        </p>
      </section>

      <!-- CommonDialog 通用用法 -->
      <section class="demo-section">
        <h3>通用弹窗（CommonDialog）基础用法</h3>
        <p class="desc">参数对齐 el-dialog，支持 :visible.sync、自定义标题/内容/按钮。</p>
        <div class="btn-group">
          <el-button @click="commonVisible = true">打开通用弹窗</el-button>
        </div>
      </section>
    </div>

    <!-- 个税算税升级通告弹窗：由 :visible.sync 控制（同 el-dialog） -->
    <TaxUpgradeNotice
      :visible.sync="noticeVisible"
      :respect-dismiss="respectDismiss"
      @confirm="handleNoticeConfirm"
    />

    <!-- 通用弹窗示例 -->
    <CommonDialog
      :visible.sync="commonVisible"
      title="这是一个通用弹窗"
      width="480px"
      confirm-text="我知道了"
      show-cancel
      @confirm="handleCommonConfirm"
      @cancel="commonVisible = false"
    >
      <p style="text-align:center;line-height:1.8;">
        CommonDialog 可承载任意内容，标题居中带分隔线，确认按钮为工银红主题，底部按钮居中。
      </p>
    </CommonDialog>
  </div>
</template>

<script>
import TaxUpgradeNotice from '@/components/TaxUpgradeNotice/index.vue'
import CommonDialog from '@/components/CommonDialog/index.vue'

const NOTICE_KEY = 'tax_upgrade_notice_dismissed'

export default {
  name: 'DialogDemo',
  components: { TaxUpgradeNotice, CommonDialog },
  data() {
    return {
      commonVisible: false,
      noticeVisible: false,   // 升级通告弹窗显隐（同 el-dialog 由父级控制）
      respectDismiss: true,   // 是否遵从「下次不再提醒」标记
      dismissed: false        // 当前 localStorage 标记状态（仅用于演示展示）
    }
  },
  mounted() {
    // 模拟进入菜单：自动弹出升级通告（遵从标记，已勾选则不弹）
    this.refreshFlag()
    this.respectDismiss = true
    this.noticeVisible = true
  },
  methods: {
    /** 模拟进入菜单：按 localStorage 标记决定是否弹出 */
    simulateEnter() {
      this.respectDismiss = true
      this.noticeVisible = true
    },
    /** 强制弹出，忽略标记 */
    forceShow() {
      this.respectDismiss = false
      this.noticeVisible = true
    },
    /** 清除标记，便于重复测试 */
    clearFlag() {
      localStorage.removeItem(NOTICE_KEY)
      this.refreshFlag()
      this.$message.success('已清除标记，下次进入将重新弹出')
    },
    /** 同步展示当前标记状态 */
    refreshFlag() {
      this.dismissed = localStorage.getItem(NOTICE_KEY) === 'true'
    },
    handleNoticeConfirm({ dontRemind }) {
      this.refreshFlag()
      this.$message.success(dontRemind ? '已确认，下次不再提醒' : '已确认')
    },
    handleCommonConfirm() {
      this.commonVisible = false
      this.$message.success('通用弹窗已确认')
    }
  }
}
</script>

<style lang="scss" scoped>
.dialog-demo {
  padding: 20px;

  .demo-container {
    padding: 30px;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);

    h1 {
      margin-bottom: 24px;
      color: #303133;
    }
  }

  .doc-link {
    margin: -12px 0 20px;
    font-size: 13px;
    color: #909399;

    a {
      color: #c7000b;
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }
  }

  .demo-section {
    padding: 20px 0;
    border-top: 1px solid #ebeef5;

    &:first-of-type {
      border-top: none;
      padding-top: 0;
    }

    h3 {
      margin-bottom: 8px;
      color: #303133;
    }

    .desc {
      margin-bottom: 16px;
      font-size: 13px;
      color: #909399;
      line-height: 1.6;
    }
  }

  .btn-group {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  .flag-state {
    margin-top: 14px;
    font-size: 13px;
    color: #606266;

    .flag-on {
      color: #67c23a;
    }
    .flag-off {
      color: #e6a23c;
    }
  }
}
</style>
