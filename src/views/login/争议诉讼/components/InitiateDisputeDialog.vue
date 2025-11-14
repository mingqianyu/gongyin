<template>
  <el-dialog
    :visible.sync="visibleProxy"
    :close-on-click-modal="false"
    width="900px"
    :title="dialogTitle"
    class="initiate-dispute-dialog"
    @open="onOpen"
    :before-close="onBeforeClose"
  >
    <!-- 步骤指示器（带连线） -->
    <div class="step-indicator">
      <div v-for="n in stepCount" :key="`step-wrap-${n}`" class="step-wrap">
        <div
          class="step-item"
          :class="{ active: currentStep >= n, completed: currentStep > n }"
        >
          <div class="step-circle">{{ n }}</div>
          <div class="step-text">{{ titlesComputed[n - 1] || `步骤${n}` }}</div>
        </div>
        <div v-if="n < stepCount" class="step-line"></div>
      </div>
    </div>

    <!-- 步骤内容：完全由插槽传入 -->
    <div class="step-content">
      <template v-if="$scopedSlots[`step-${currentStep}`]">
        <slot
          :name="`step-${currentStep}`"
          :rows="rows"
          :result-rows="resultRows"
          :current-step="currentStep"
        ></slot>
      </template>
      <template v-else>
        <div v-if="currentStep === 2" class="confirm-content">
          <div class="loading-container">
            <i class="el-icon-loading loading-icon"></i>
          </div>
          <p class="confirm-text">
            申诉争议处理申请已提交至税局确认中，请稍等。
          </p>
        </div>
      </template>
    </div>

    <!-- 底部操作：完全由插槽传入（footer-1/2/...） -->
    <div slot="footer" class="step-footer">
      <slot
        :name="`footer-${currentStep}`"
        :go-next="goNext"
        :go-prev="goPrev"
        :cancel="handleCancel"
        :current-step="currentStep"
        :is-last="currentStep === stepCount"
      ></slot>
    </div>
  </el-dialog>
</template>

<script>
export default {
  name: "InitiateDisputeDialog",
  props: {
    visible: { type: Boolean, default: false },
    rows: { type: Array, default: () => [] },
    stepCount: { type: Number, default: 3 },
    titles: {
      type: Array,
      default: () => ["确认信息", "税局申请确认", "申请结果"],
    },
    title: { type: String, default: "发起申诉争议处理" },
  },
  data() {
    return {
      visibleProxy: this.visible,
      currentStep: 1,
      resultRows: [],
      timer: null,
    };
  },
  computed: {
    titlesComputed() {
      const arr = Array.isArray(this.titles) ? this.titles : [];
      const res = [];
      for (let i = 0; i < this.stepCount; i++)
        res.push(arr[i] || arr[arr.length - 1]);
      return res;
    },
    dialogTitle() {
      return this.title;
    },
  },
  watch: {
    visible(val) {
      this.visibleProxy = val;
      if (val) this.reset();
    },
    visibleProxy(val) {
      this.$emit("update:visible", val);
    },
  },
  methods: {
    onOpen() {
      this.reset();
    },
    onBeforeClose(done) {
      this.handleCancel();
      done && done();
    },
    reset() {
      this.currentStep = 1;
      this.resultRows = [];
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
    },
    handleCancel() {
      this.visibleProxy = false;
      this.reset();
      this.$emit("closed");
    },
    // 公共的步骤控制给插槽调用
    goNext() {
      if (this.currentStep < this.stepCount) {
        if (this.currentStep === 1 && this.stepCount >= 3) {
          this.currentStep = 2;
          this.timer = setTimeout(() => {
            this.currentStep = 3;
            this.resultRows = this.rows.map((item, idx) => ({
              ...item,
              applyResult: idx % 3 === 0 ? "失败" : "成功",
              errorReason: idx % 3 === 0 ? "网络异常，请稍后重试" : "",
            }));
          }, 2000);
          return;
        }
        this.currentStep += 1;
      }
    },
    goPrev() {
      if (this.currentStep > 1) this.currentStep -= 1;
    },
    // 工具
    formatDateTime(val) {
      return val || "-";
    },
    getStatusType(status) {
      const map = {
        待处理: "warning",
        待发起: "primary",
        处理成功: "success",
        处理失败: "danger",
      };
      return map[status] || "info";
    },
  },
  destroyed() {
    if (this.timer) clearTimeout(this.timer);
  },
};
</script>

<style lang="scss" scoped>
.initiate-dispute-dialog {
  .step-indicator {
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 16px;
    .step-wrap {
      display: flex;
      align-items: center;
    }
  }

  .step-item {
    display: flex;
    align-items: center;
    .step-circle {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: #fde2e2;
      color: #f56c6c;
      border: 1px solid #fbc4c4;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
    }
    .step-text {
      margin-left: 8px;
      color: #303133;
      font-weight: 600;
      width: 90px;
    }
    &.active .step-circle {
      background: #c0392b; /* 深红，接近截图风格 */
      color: #fff;
      border-color: #c0392b;
    }
    &.completed .step-circle {
      background: transparent;
      color: #303133;
      border-color: #303133;
    }
  }

  .step-line {
    flex: 0 0 100px; /* 固定线长 100px */
    width: 100px;
    height: 2px;
    background: #c0c4cc; /* 中性灰细线 */
    margin: 0 16px;
  }

  .confirm-content {
    text-align: center;
    padding: 30px 0;
    .loading-container {
      margin-bottom: 10px;
      .loading-icon {
        font-size: 24px;
        color: #f56c6c;
      }
    }
    .confirm-text {
      color: #606266;
    }
  }

  .step-footer {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    padding-top: 8px;
  }
}
</style>
