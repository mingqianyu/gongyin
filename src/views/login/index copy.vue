<template>
  <div class="login-page">
    <div class="login-container">
      <h1>登录页面</h1>
      <div class="date-picker-section">
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          format="yyyy-MM-dd"
          value-format="yyyy-MM-dd"
          style="width: 240px"
          @change="handleDateChange"
        />
      </div>
      <div class="nav-buttons">
        <el-button type="primary" @click="goToDisputeList"
          >争议诉讼列表</el-button
        >
        <el-button type="success" @click="goToInquiryList"
          >个税询证列表</el-button
        >
      </div>

      <!-- 表格示例：自定义空状态 -->
      <div class="table-section">
        <el-table :data="tableData" style="width: 100%">
          <el-table-column prop="name" label="姓名" width="180" />
          <el-table-column prop="date" label="日期" width="180" />
          <el-table-column prop="address" label="地址" />

          <!-- 自定义空状态 -->
          <template slot="empty">
            <div class="custom-empty">
              <img
                src="@/assets/404_images/404.png"
                alt="暂无数据"
                class="empty-image"
              />
              <p class="empty-text">暂无数据</p>
              <p class="empty-desc">当前没有可显示的数据，请稍后再试</p>
            </div>
          </template>
        </el-table>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: "Login",
  data() {
    return {
      dateRange: [],
      tableData: [], // 空数组用于展示空状态
    };
  },
  methods: {
    goToDisputeList() {
      this.$router.push("/login/dispute");
    },
    goToInquiryList() {
      this.$router.push("/login/inquiry");
    },
    handleDateChange(value) {
      if (value && value.length === 2) {
        const startDate = new Date(value[0]);
        const endDate = new Date(value[1]);
        const diffTime = Math.abs(endDate - startDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const maxDays = 60; // 两个月约60天

        if (diffDays > maxDays) {
          this.$message.warning(`选择的时间区间不能超过两个月，请重新选择`);
          // 使用 $nextTick 确保在下一个 tick 中重置
          this.$nextTick(() => {
            this.dateRange = [];
          });
        }
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.login-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;

  .login-container {
    text-align: center;
    padding: 40px;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);

    h1 {
      margin-bottom: 30px;
      color: #303133;
    }

    .date-picker-section {
      margin-bottom: 30px;
      display: flex;
      justify-content: center;

      .el-form-item {
        margin-bottom: 0;
      }
    }

    .nav-buttons {
      .el-button {
        margin: 0 10px;
        padding: 12px 24px;
      }
    }

    .table-section {
      margin-top: 30px;
      width: 100%;
      position: relative;

      // 表格容器样式
      ::v-deep .el-table {
        position: relative;
      }

      // 表格 body 包装器 - 作为定位参考
      ::v-deep .el-table__body-wrapper {
        position: relative;
        overflow-x: auto;
      }

      // 空状态容器样式 - 使用绝对定位相对于可视区域居中
      ::v-deep .el-table__empty-block {
        position: absolute;
        left: 0;
        right: 0;
        top: 50%;
        transform: translateY(-50%);
        width: 100%;
        min-height: 300px;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1;
      }

      .custom-empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 40px 20px;
        width: 100%;
        max-width: 100%;
        box-sizing: border-box;

        .empty-image {
          width: 200px;
          height: 200px;
          margin-bottom: 20px;
          object-fit: contain;
        }

        .empty-text {
          font-size: 16px;
          color: #909399;
          margin: 0 0 8px 0;
          font-weight: 500;
        }

        .empty-desc {
          font-size: 14px;
          color: #c0c4cc;
          margin: 0;
        }
      }
    }
  }
}
</style>
