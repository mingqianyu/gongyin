<template>
  <div class="dispute-list-page">
    <!-- 筛选区域 -->
    <div class="filter-section">
      <el-form :model="filterForm" inline class="filter-form">
        <el-form-item label="扣缴义务人">
          <el-select
            v-model="filterForm.withholdingAgent"
            placeholder="请选择扣缴义务人"
            filterable
            clearable
            allow-create
            style="width: 200px"
          >
            <el-option
              v-for="item in withholdingAgentOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="申诉事项">
          <el-select
            v-model="filterForm.appealMatter"
            placeholder="请选择申诉事项"
            clearable
            style="width: 200px"
          >
            <el-option
              v-for="item in appealMatterOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="申诉年份">
          <el-date-picker
            v-model="filterForm.appealYear"
            type="year"
            placeholder="请选择申诉年份"
            format="yyyy年"
            value-format="yyyy"
            :picker-options="yearPickerOptions"
            style="width: 200px"
          />
        </el-form-item>

        <el-form-item class="filter-actions">
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 操作按钮区域 -->
    <div class="action-section">
      <el-button
        type="danger"
        @click="handleInitiateDispute"
        :disabled="selectedRows.length === 0"
      >
        发起申诉争议处理
      </el-button>
      <el-button type="danger" @click="handlePullTaxInfo">
        税局信息拉取
      </el-button>
    </div>

    <!-- 表格区域 -->
    <div class="table-section">
      <el-table
        :data="tableData"
        v-loading="loading"
        element-loading-text="加载中..."
        style="width: 100%"
        :default-sort="{ prop: 'deadlineFeedbackDate', order: 'descending' }"
        @sort-change="handleSortChange"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />

        <el-table-column
          prop="deadlineFeedbackDate"
          label="限期反馈日期"
          width="180"
          sortable="custom"
          align="center"
        >
          <template slot-scope="scope">
            <span>{{ formatDateTime(scope.row.deadlineFeedbackDate) }}</span>
          </template>
        </el-table-column>

        <el-table-column
          prop="withholdingAgent"
          label="扣缴义务人"
          width="150"
          align="center"
        />

        <el-table-column
          prop="taxBureauName"
          label="税局名称"
          width="150"
          align="center"
        />

        <el-table-column
          prop="messageTitle"
          label="消息标题"
          width="200"
          show-overflow-tooltip
        />

        <el-table-column
          prop="messageType"
          label="消息类型"
          width="120"
          align="center"
        />

        <el-table-column
          prop="appealYear"
          label="申诉年份"
          width="120"
          align="center"
          sortable="custom"
        >
          <template slot-scope="scope">
            <span>{{ scope.row.appealYear }}年</span>
          </template>
        </el-table-column>

        <el-table-column
          prop="appealMatter"
          label="申诉事项"
          width="150"
          align="center"
          :filters="appealMatterFilters"
          :filter-method="filterAppealMatter"
        />

        <el-table-column
          prop="appealType"
          label="申诉类型"
          width="120"
          align="center"
        />

        <el-table-column
          prop="appellantName"
          label="申诉人姓名"
          width="120"
          align="center"
        />

        <el-table-column
          prop="appellantIdType"
          label="申诉人证件类型"
          width="130"
          align="center"
        />

        <el-table-column
          prop="appellantIdNumber"
          label="申诉人证件号码"
          width="180"
          align="center"
        />

        <el-table-column
          prop="appealDate"
          label="申诉日期"
          width="120"
          align="center"
          sortable="custom"
        >
          <template slot-scope="scope">
            <span>{{ formatDate(scope.row.appealDate) }}</span>
          </template>
        </el-table-column>

        <el-table-column
          prop="departureDate"
          label="离职日期"
          width="120"
          align="center"
        >
          <template slot-scope="scope">
            <span>{{ formatDate(scope.row.departureDate) }}</span>
          </template>
        </el-table-column>

        <el-table-column
          prop="status"
          label="状态"
          width="120"
          align="center"
          :filters="statusFilters"
          :filter-method="filterStatus"
        >
          <template slot-scope="scope">
            <el-tag :type="getStatusType(scope.row.status)">
              {{ scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column
          prop="effectiveStartDate"
          label="有效期起"
          width="120"
          align="center"
        >
          <template slot-scope="scope">
            <span>{{ formatDate(scope.row.effectiveStartDate) }}</span>
          </template>
        </el-table-column>

        <el-table-column
          prop="effectiveEndDate"
          label="有效期止"
          width="120"
          align="center"
        >
          <template slot-scope="scope">
            <span>{{ formatDate(scope.row.effectiveEndDate) }}</span>
          </template>
        </el-table-column>

        <el-table-column
          prop="isRead"
          label="是否已读"
          width="100"
          align="center"
        >
          <template slot-scope="scope">
            <el-tag :type="scope.row.isRead ? 'success' : 'warning'">
              {{ scope.row.isRead ? "已读" : "未读" }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column
          prop="readTime"
          label="已读时间"
          width="180"
          align="center"
        >
          <template slot-scope="scope">
            <span>{{ formatDateTime(scope.row.readTime) }}</span>
          </template>
        </el-table-column>

        <el-table-column
          prop="disputeAppealNumber"
          label="争议申诉序号"
          width="150"
          align="center"
        />

        <el-table-column
          prop="batchNumber"
          label="批次序号"
          width="120"
          align="center"
        />

        <el-table-column
          prop="taxBureauDeptNumber"
          label="税局登记备案部门编号"
          width="200"
          align="center"
        />

        <el-table-column
          prop="taxBureauDeptName"
          label="税局登记备案部门名称"
          width="200"
          show-overflow-tooltip
        />

        <el-table-column
          prop="errorInfo"
          label="错误信息"
          width="200"
          show-overflow-tooltip
        />

        <el-table-column label="操作" width="120" align="center" fixed="right">
          <template slot-scope="scope">
            <el-button
              type="primary"
              size="mini"
              @click="handleProcessDispute(scope.row)"
            >
              处理争议
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 无数据状态 -->
      <div v-if="!loading && tableData.length === 0" class="empty-state">
        <div class="empty-content">
          <i class="el-icon-document"></i>
          <p>
            暂无数据，请<span class="pull-link" @click="handlePullTaxInfo"
              >获取税局信息</span
            >
          </p>
        </div>
      </div>
    </div>

    <!-- 分页区域 -->
    <div class="pagination-section" v-if="tableData.length > 0">
      <el-pagination
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        :current-page="pagination.currentPage"
        :page-sizes="[10, 20, 50, 100]"
        :page-size="pagination.pageSize"
        layout="total, sizes, prev, pager, next, jumper"
        :total="pagination.total"
        class="pagination-right"
      />
    </div>

    <!-- 发起申诉争议处理弹窗 -->
    <InitiateDisputeDialog
      :visible.sync="initiateDialogVisible"
      :rows="selectedRows"
      :step-count="3"
      :titles="['确认信息', '税局申请确认', '申请结果']"
      @closed="handleCancelInitiate"
    >
      <!-- 步骤1：确认信息列表 -->
      <template #step-1="{ rows }">
        <h4 class="section-title">确认信息</h4>
        <el-table :data="rows" style="width: 100%" border max-height="300">
          <el-table-column
            prop="deadlineFeedbackDate"
            label="限期反馈日期"
            width="150"
            align="center"
          >
            <template slot-scope="scope">
              <span>{{ formatDateTime(scope.row.deadlineFeedbackDate) }}</span>
            </template>
          </el-table-column>
          <el-table-column
            prop="withholdingAgent"
            label="扣缴义务人"
            width="150"
            align="center"
          />
          <el-table-column
            prop="taxBureauName"
            label="税局名称"
            width="150"
            align="center"
          />
          <el-table-column
            prop="appealMatter"
            label="申诉事项"
            width="120"
            align="center"
          />
          <el-table-column
            prop="appellantName"
            label="申诉人姓名"
            width="120"
            align="center"
          />
          <el-table-column
            prop="appellantIdNumber"
            label="申诉人证件号码"
            width="180"
            align="center"
          />
          <el-table-column
            prop="status"
            label="状态"
            width="100"
            align="center"
          >
            <template slot-scope="scope">
              <el-tag :type="getStatusType(scope.row.status)" size="mini">{{
                scope.row.status
              }}</el-tag>
            </template>
          </el-table-column>
        </el-table>
      </template>

      <template #footer-1="{ goNext }">
        <el-button type="danger" @click="goNext">提交处理申请</el-button>
      </template>

      <!-- 步骤3：申请结果列表 -->
      <template #step-3="{ resultRows }">
        <el-table :data="resultRows" border style="width: 100%">
          <el-table-column
            prop="deadlineFeedbackDate"
            label="限期反馈日期"
            width="150"
            align="center"
          >
            <template slot-scope="scope">
              <span>{{ formatDateTime(scope.row.deadlineFeedbackDate) }}</span>
            </template>
          </el-table-column>
          <el-table-column
            prop="withholdingAgent"
            label="扣缴义务人"
            width="150"
            align="center"
          />
          <el-table-column
            prop="taxBureauName"
            label="税局名称"
            width="150"
            align="center"
          />
          <el-table-column
            prop="appealMatter"
            label="申诉事项"
            width="120"
            align="center"
          />
          <el-table-column
            prop="appellantName"
            label="申诉人姓名"
            width="120"
            align="center"
          />
          <el-table-column
            prop="appellantIdNumber"
            label="申诉人证件号码"
            width="180"
            align="center"
          />
          <el-table-column
            prop="status"
            label="状态"
            width="100"
            align="center"
          >
            <template slot-scope="scope">
              <el-tag :type="getStatusType(scope.row.status)" size="mini">{{
                scope.row.status
              }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column
            prop="applyResult"
            label="申请结果"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <el-tag
                :type="scope.row.applyResult === '成功' ? 'success' : 'danger'"
                >{{ scope.row.applyResult }}</el-tag
              >
            </template>
          </el-table-column>
          <el-table-column
            prop="errorReason"
            label="错误原因"
            min-width="200"
            show-overflow-tooltip
          />
        </el-table>
      </template>

      <template #footer-3="{ cancel }">
        <el-button type="danger" @click="cancel">返回</el-button>
      </template>
    </InitiateDisputeDialog>
  </div>
</template>

<script>
/* eslint-env browser, es6 */
import InitiateDisputeDialog from "./components/InitiateDisputeDialog.vue";
export default {
  name: "DisputeList",
  components: { InitiateDisputeDialog },
  data() {
    return {
      // 筛选表单
      filterForm: {
        withholdingAgent: "",
        appealMatter: "",
        appealYear: new Date().getFullYear().toString(),
      },

      // 扣缴义务人选项
      withholdingAgentOptions: [
        { label: "北京科技有限公司", value: "BJ001" },
        { label: "上海贸易有限公司", value: "SH001" },
        { label: "深圳创新科技有限公司", value: "SZ001" },
        { label: "广州制造有限公司", value: "GZ001" },
      ],

      // 申诉事项选项
      appealMatterOptions: [
        { label: "收入信息异议", value: "收入信息异议" },
        { label: "任职受雇信息异议", value: "任职受雇信息异议" },
      ],

      // 年份选择器配置
      yearPickerOptions: {
        disabledDate(time) {
          // 限制只能选择当前年份及之前的年份
          const currentYear = new Date().getFullYear();
          return time.getFullYear() > currentYear;
        },
      },

      // 表格数据
      tableData: [],

      // 选中的行
      selectedRows: [],

      // 加载状态
      loading: false,

      // 分页信息
      pagination: {
        currentPage: 1,
        pageSize: 20,
        total: 0,
      },

      // 状态筛选选项
      statusFilters: [
        { text: "待处理", value: "待处理" },
        { text: "待发起", value: "待发起" },
        { text: "处理成功", value: "处理成功" },
        { text: "处理失败", value: "处理失败" },
      ],

      // 申诉事项筛选选项
      appealMatterFilters: [
        { text: "收入信息异议", value: "收入信息异议" },
        { text: "任职受雇信息异议", value: "任职受雇信息异议" },
      ],

      // 排序信息
      sortInfo: {
        prop: "deadlineFeedbackDate",
        order: "descending",
      },

      // 发起争议处理弹窗
      initiateDialogVisible: false,
    };
  },

  created() {
    this.loadData();
  },

  methods: {
    // 加载数据
    async loadData() {
      this.loading = true;
      try {
        // 模拟API调用
        await this.mockApiCall();
        // 实际项目中这里应该调用真实的API
        // const response = await getDisputeList({
        //   ...this.filterForm,
        //   page: this.pagination.currentPage,
        //   pageSize: this.pagination.pageSize,
        //   sortProp: this.sortInfo.prop,
        //   sortOrder: this.sortInfo.order
        // })
        // this.tableData = response.data.list
        // this.pagination.total = response.data.total
      } catch (error) {
        this.$message.error("数据加载失败");
        // console.error("加载数据失败:", error);
      } finally {
        this.loading = false;
      }
    },

    // 模拟API调用
    mockApiCall() {
      return new Promise((resolve) => {
        setTimeout(() => {
          // 模拟数据
          this.tableData = [
            {
              id: 1,
              deadlineFeedbackDate: "2025-10-31 10:00:00",
              withholdingAgent: "XXX有限公司",
              taxBureauName: "XXX税务分局",
              messageTitle: "XXX",
              messageType: "XXX",
              appealYear: "2025",
              appealMatter: "收入申诉",
              appealType: "XXX",
              appellantName: "张三",
              appellantIdType: "居民身份证",
              appellantIdNumber: "130********11",
              appealDate: "2025-08-09",
              departureDate: "2025-06-07",
              status: "待处理",
              effectiveStartDate: "2025-08-09",
              effectiveEndDate: "2025-10-31",
              isRead: false,
              readTime: "",
              disputeAppealNumber: "2435234523456",
              batchNumber: "4576356326",
              taxBureauDeptNumber: "43563",
              taxBureauDeptName: "研发部",
              errorInfo: "",
            },
            {
              id: 2,
              deadlineFeedbackDate: "2025-10-31 10:00:00",
              withholdingAgent: "XXX有限公司",
              taxBureauName: "XXX税务分局",
              messageTitle: "XXX",
              messageType: "XXX",
              appealYear: "2025",
              appealMatter: "任职申诉",
              appealType: "XXX",
              appellantName: "李四",
              appellantIdType: "居民身份证",
              appellantIdNumber: "130********22",
              appealDate: "2025-08-09",
              departureDate: "2025-06-07",
              status: "待发起",
              effectiveStartDate: "2025-08-09",
              effectiveEndDate: "2025-10-31",
              isRead: true,
              readTime: "2025-10-11 10:00:00",
              disputeAppealNumber: "345643567372",
              batchNumber: "742342571",
              taxBureauDeptNumber: "5636",
              taxBureauDeptName: "产品部",
              errorInfo: "",
            },
            {
              id: 3,
              deadlineFeedbackDate: "2025-10-31 10:00:00",
              withholdingAgent: "XXX有限公司",
              taxBureauName: "XXX税务分局",
              messageTitle: "XXX",
              messageType: "XXX",
              appealYear: "2025",
              appealMatter: "任职申诉",
              appealType: "XXX",
              appellantName: "王五",
              appellantIdType: "居民身份证",
              appellantIdNumber: "130********22",
              appealDate: "2025-08-09",
              departureDate: "2025-06-07",
              status: "处理成功",
              effectiveStartDate: "2025-08-09",
              effectiveEndDate: "2025-10-31",
              isRead: true,
              readTime: "2025-10-11 10:00:00",
              disputeAppealNumber: "67351413527",
              batchNumber: "534636572",
              taxBureauDeptNumber: "87956",
              taxBureauDeptName: "运营部",
              errorInfo: "",
            },
            {
              id: 4,
              deadlineFeedbackDate: "2025-10-31 10:00:00",
              withholdingAgent: "XXX有限公司",
              taxBureauName: "XXX税务分局",
              messageTitle: "XXX",
              messageType: "XXX",
              appealYear: "2025",
              appealMatter: "任职申诉",
              appealType: "XXX",
              appellantName: "赵六",
              appellantIdType: "居民身份证",
              appellantIdNumber: "130********22",
              appealDate: "2025-08-09",
              departureDate: "2025-06-07",
              status: "处理失败",
              effectiveStartDate: "2025-08-09",
              effectiveEndDate: "2025-10-31",
              isRead: true,
              readTime: "2025-10-11 10:00:00",
              disputeAppealNumber: "58679735463",
              batchNumber: "234523452",
              taxBureauDeptNumber: "35635",
              taxBureauDeptName: "产品部",
              errorInfo: "",
            },
          ];
          this.pagination.total = 4;
          resolve();
        }, 1000);
      });
    },

    // 查询
    handleQuery() {
      this.pagination.currentPage = 1;
      this.loadData();
    },

    // 重置
    handleReset() {
      this.filterForm = {
        withholdingAgent: "",
        appealMatter: "",
        appealYear: new Date().getFullYear().toString(),
      };
      this.pagination.currentPage = 1;
      this.loadData();
    },

    // 税局信息拉取
    handlePullTaxInfo() {
      this.$confirm("确定要拉取税局信息吗？", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      })
        .then(() => {
          this.loading = true;
          // 模拟拉取过程
          setTimeout(() => {
            this.loading = false;
            this.$message.success("税局信息拉取成功");
            this.loadData();
          }, 2000);
        })
        .catch(() => {
          this.$message.info("已取消拉取");
        });
    },

    // 排序变化
    handleSortChange({ prop, order }) {
      this.sortInfo = { prop, order };
      this.loadData();
    },

    // 状态筛选
    filterStatus(value, row) {
      return row.status === value;
    },

    // 申诉事项筛选
    filterAppealMatter(value, row) {
      return row.appealMatter === value;
    },

    // 获取状态类型
    getStatusType(status) {
      const statusMap = {
        待处理: "warning",
        待发起: "primary",
        处理成功: "success",
        处理失败: "danger",
      };
      return statusMap[status] || "info";
    },

    // 处理争议
    handleProcessDispute(row) {
      // 将申诉事项映射为数值类型：收入=1，任职=2
      const matter = row.appealMatter || "";
      const type = matter.includes("收入")
        ? 1
        : matter.includes("任职")
        ? 2
        : "";
      this.$router.push(`/login/dispute/detail/${row.id}?type=${type}`);
    },

    // 选择变化
    handleSelectionChange(selection) {
      this.selectedRows = selection;
    },

    // 发起申诉争议处理
    handleInitiateDispute() {
      if (this.selectedRows.length === 0) {
        this.$message.warning("请先选择要处理的数据");
        return;
      }
      if (this.selectedRows.length > 10) {
        this.$message.warning("为保障效率，每次提交处理的申请不可超过10个");
        return;
      }
      this.initiateDialogVisible = true;
    },

    // 取消发起
    handleCancelInitiate() {
      this.initiateDialogVisible = false;
    },

    // 旧提交流程由子组件承接

    // 分页大小变化
    handleSizeChange(val) {
      this.pagination.pageSize = val;
      this.pagination.currentPage = 1;
      this.loadData();
    },

    // 当前页变化
    handleCurrentChange(val) {
      this.pagination.currentPage = val;
      this.loadData();
    },

    // 格式化日期时间
    formatDateTime(dateTime) {
      if (!dateTime) return "-";
      return dateTime;
    },

    // 格式化日期
    formatDate(date) {
      if (!date) return "-";
      return date;
    },
  },
};
</script>

<style lang="scss" scoped>
.dispute-list-page {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;

  .filter-section {
    background: #fff;
    padding: 20px;
    border-radius: 4px;
    margin-bottom: 20px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);

    .filter-form {
      .filter-actions {
        margin-left: 20px;

        .el-button {
          margin-right: 10px;
        }
      }
    }
  }

  .action-section {
    background: #fff;
    padding: 20px;
    border-radius: 4px;
    margin-bottom: 20px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);

    .el-button {
      margin-right: 15px;
    }
  }

  .table-section {
    background: #fff;
    border-radius: 4px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    overflow: hidden;

    .empty-state {
      padding: 60px 20px;
      text-align: center;

      .empty-content {
        i {
          font-size: 48px;
          color: #c0c4cc;
          margin-bottom: 16px;
          display: block;
        }

        p {
          color: #909399;
          font-size: 14px;
          margin: 0;

          .pull-link {
            color: #409eff;
            cursor: pointer;
            text-decoration: underline;

            &:hover {
              color: #66b1ff;
            }
          }
        }
      }
    }
  }

  .pagination-section {
    margin-top: 20px;
    display: flex;
    justify-content: flex-end;

    .pagination-right {
      background: #fff;
      padding: 10px 20px;
      border-radius: 4px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }
  }

  // 发起争议处理弹窗样式
  .initiate-dialog-content {
    .confirm-info-section {
      h4 {
        margin: 0 0 20px 0;
        color: #303133;
        font-size: 14px;
        font-weight: 600;
        border-left: 4px solid #409eff;
        padding-left: 10px;
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .dispute-list-page {
    padding: 10px;

    .filter-section {
      padding: 15px;

      .filter-form {
        .el-form-item {
          margin-bottom: 15px;

          .el-form-item__label {
            width: 100px !important;
          }
        }

        .filter-actions {
          margin-left: 0;
          width: 100%;

          .el-button {
            width: 100%;
            margin-right: 0;
            margin-bottom: 10px;
          }
        }
      }
    }

    .action-section {
      padding: 15px;

      .el-button {
        width: 100%;
        margin-right: 0;
        margin-bottom: 10px;
      }
    }

    .table-section {
      overflow-x: auto;

      .el-table {
        min-width: 2000px;
      }
    }

    .pagination-section {
      .pagination-right {
        padding: 10px;

        .el-pagination {
          justify-content: center;
        }
      }
    }
  }
}
</style>
