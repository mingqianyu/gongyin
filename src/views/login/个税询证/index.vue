<template>
  <div class="inquiry-list-page">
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

        <el-form-item class="filter-actions">
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
          <el-button type="danger" @click="handlePullTaxInfo"
            >税局信息拉取</el-button
          >
        </el-form-item>
      </el-form>
    </div>

    <!-- 表格区域 -->
    <div class="table-section">
      <el-table
        :data="tableData"
        v-loading="loading"
        element-loading-text="加载中..."
        style="width: 100%"
        :default-sort="{ prop: 'taskDeadline', order: 'descending' }"
        @sort-change="handleSortChange"
      >
        <el-table-column
          prop="taskDeadline"
          label="任务办结期限"
          width="180"
          sortable="custom"
          align="center"
        >
          <template slot-scope="scope">
            <span>{{ formatDateTime(scope.row.taskDeadline) }}</span>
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
          prop="messageContent"
          label="消息内容"
          width="200"
          show-overflow-tooltip
        />

        <el-table-column
          prop="taskOrderNumber"
          label="任务单号"
          width="180"
          align="center"
        />

        <el-table-column
          prop="riskTopic"
          label="风险主题"
          width="150"
          show-overflow-tooltip
        />

        <el-table-column
          prop="processingTime"
          label="处理时间"
          width="180"
          align="center"
        >
          <template slot-scope="scope">
            <span>{{ formatDateTime(scope.row.processingTime) }}</span>
          </template>
        </el-table-column>

        <el-table-column
          prop="responsibleOfficer"
          label="主管税务人员"
          width="150"
          align="center"
        />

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
              @click="handleDetail(scope.row)"
            >
              详情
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
  </div>
</template>

<script>
export default {
  name: "InquiryList",
  data() {
    return {
      // 筛选表单
      filterForm: {
        withholdingAgent: "",
      },

      // 扣缴义务人选项
      withholdingAgentOptions: [
        { label: "北京科技有限公司", value: "BJ001" },
        { label: "上海贸易有限公司", value: "SH001" },
        { label: "深圳创新科技有限公司", value: "SZ001" },
        { label: "广州制造有限公司", value: "GZ001" },
      ],

      // 表格数据
      tableData: [],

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
        { text: "处理中", value: "处理中" },
        { text: "已完成", value: "已完成" },
        { text: "已驳回", value: "已驳回" },
      ],

      // 排序信息
      sortInfo: {
        prop: "taskDeadline",
        order: "descending",
      },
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
        // const response = await getInquiryList({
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
        console.error("加载数据失败:", error);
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
              taskDeadline: "2024-12-25 10:30:00",
              withholdingAgent: "北京科技有限公司",
              taxBureauName: "北京市税务局",
              messageTitle: "个人所得税申报异常",
              messageType: "风险提醒",
              messageContent: "发现个人所得税申报数据异常，请及时处理",
              taskOrderNumber: "TASK202412250001",
              riskTopic: "个税申报",
              processingTime: "2024-12-20 09:15:00",
              responsibleOfficer: "张税务",
              status: "待处理",
              taxBureauDeptNumber: "BJ001",
              taxBureauDeptName: "北京市税务局第一分局",
              errorInfo: "",
              // 处理弹窗需要的字段
              disputeAppealNumber: "2346345636",
              appealMatter: "XXXX",
              appealType: "XXX",
              appealDate: "2025-10-10",
              appellantName: "张三",
              appellantIdNumber: "130*********2342",
            },
            {
              id: 2,
              taskDeadline: "2024-12-24 15:45:00",
              withholdingAgent: "上海贸易有限公司",
              taxBureauName: "上海市税务局",
              messageTitle: "企业所得税汇算清缴",
              messageType: "通知",
              messageContent: "请按时完成企业所得税汇算清缴工作",
              taskOrderNumber: "TASK202412240002",
              riskTopic: "企业所得税",
              processingTime: "2024-12-19 14:20:00",
              responsibleOfficer: "李税务",
              status: "处理中",
              taxBureauDeptNumber: "SH001",
              taxBureauDeptName: "上海市税务局第二分局",
              errorInfo: "",
              // 处理弹窗需要的字段
              disputeAppealNumber: "2346345637",
              appealMatter: "YYYY",
              appealType: "YYY",
              appealDate: "2025-10-11",
              appellantName: "李四",
              appellantIdNumber: "110*********5678",
            },
          ];
          this.pagination.total = 2;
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

    // 获取状态类型
    getStatusType(status) {
      const statusMap = {
        待处理: "warning",
        处理中: "primary",
        已完成: "success",
        已驳回: "danger",
      };
      return statusMap[status] || "info";
    },

    // 详情
    handleDetail(row) {
      this.$router.push(`/login/inquiry/detail/${row.id}`);
    },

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

    // 计算表格高度
    calculateTableHeight() {
      // 计算 100vh - 200px 的高度
      const viewportHeight = window.innerHeight;
      const tableHeight = viewportHeight - 200;
      return `${tableHeight}px`;
    },
  },
};
</script>

<style lang="scss" scoped>
.inquiry-list-page {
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
}

// 响应式设计
@media (max-width: 768px) {
  .inquiry-list-page {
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

    .table-section {
      overflow-x: auto;

      .el-table {
        min-width: 1200px;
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

<!-- 详情页 -->
<template>
  <div class="inquiry-detail-page">
    <!-- 基础信息卡片 -->
    <div class="basic-info-card">
      <div class="card-header">
        <h3>基础信息</h3>
      </div>
      <div class="card-content">
        <el-row :gutter="20">
          <el-col :span="12">
            <div class="info-item">
              <label>任务办结期限：</label>
              <span>{{ formatDateTime(basicInfo.taskDeadline) }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>任务单号：</label>
              <span>{{ basicInfo.taskOrderNumber }}</span>
            </div>
          </el-col>
        </el-row>
        <el-row :gutter="20" style="margin-top: 20px">
          <el-col :span="12">
            <div class="info-item">
              <label>企业名称：</label>
              <span>{{ basicInfo.companyName }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>税务分局：</label>
              <span>{{ basicInfo.taxBureau }}</span>
            </div>
          </el-col>
        </el-row>
        <el-row :gutter="20" style="margin-top: 20px">
          <el-col :span="12">
            <div class="info-item">
              <label>主管税务人员：</label>
              <span>{{ basicInfo.responsibleOfficer }}</span>
            </div>
          </el-col>
        </el-row>
      </div>
    </div>

    <!-- 询证明细列表卡片 -->
    <div class="inquiry-detail-card">
      <div class="card-header">
        <h3>询证明细列表</h3>
      </div>
      <div class="card-content">
        <el-table
          :data="inquiryDetailList"
          v-loading="loading"
          element-loading-text="加载中..."
          style="width: 100%"
          border
        >
          <el-table-column
            prop="batchNumber"
            label="批次序号"
            width="100"
            align="center"
          />

          <el-table-column
            prop="disputeAppealNumber"
            label="争议申诉序号"
            width="150"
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
            prop="appealType"
            label="申诉类型"
            width="120"
            align="center"
          />

          <el-table-column
            prop="appealMatter"
            label="申诉事项"
            width="200"
            show-overflow-tooltip
          />

          <el-table-column
            prop="appealDate"
            label="申诉日期"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <span>{{ formatDate(scope.row.appealDate) }}</span>
            </template>
          </el-table-column>

          <el-table-column
            prop="remark"
            label="备注"
            width="150"
            show-overflow-tooltip
          />

          <el-table-column
            prop="evidenceCount"
            label="证明材料数量"
            width="130"
            align="center"
          />

          <el-table-column
            prop="riskEliminated"
            label="风险是否消除"
            width="130"
            align="center"
          >
            <template slot-scope="scope">
              <span>{{ getRiskEliminatedText(scope.row.riskEliminated) }}</span>
            </template>
          </el-table-column>

          <el-table-column
            prop="uploadedEvidence"
            label="已上传证明材料"
            width="150"
            align="center"
          >
            <template slot-scope="scope">
              <span>{{ scope.row.uploadedEvidence }}</span>
            </template>
          </el-table-column>

          <el-table-column
            prop="processingStatus"
            label="处理状态"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <el-tag :type="getStatusType(scope.row.processingStatus)">
                {{ scope.row.processingStatus }}
              </el-tag>
            </template>
          </el-table-column>

          <el-table-column
            prop="errorReason"
            label="错误原因"
            width="200"
            show-overflow-tooltip
          />

          <el-table-column
            label="操作"
            width="200"
            align="center"
            fixed="right"
          >
            <template slot-scope="scope">
              <el-button
                type="primary"
                size="mini"
                @click="handleProcess(scope.row)"
                style="margin-right: 8px"
              >
                处理
              </el-button>
              <el-button
                type="info"
                size="mini"
                @click="handleOriginalDispute(scope.row)"
              >
                原争议诉讼信息
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>

    <!-- 底部返回按钮 -->
    <div class="bottom-actions">
      <el-button @click="handleBack" class="back-button"> 返回 </el-button>
    </div>

    <!-- 原争议诉讼信息抽屉 -->
    <el-drawer
      title="原争议申诉信息"
      :visible.sync="originalDisputeDrawerVisible"
      direction="rtl"
      size="50%"
      :close-on-click-modal="false"
    >
      <div class="drawer-content">
        <el-table
          :data="originalDisputeList"
          style="width: 100%"
          border
          v-loading="drawerLoading"
        >
          <el-table-column
            prop="originalDisputeNumber"
            label="原争议申诉序号"
            width="150"
            align="center"
          />

          <el-table-column
            prop="originalAppealTypeName"
            label="原申诉类型名称"
            width="150"
            align="center"
          />

          <el-table-column
            prop="deadlineDate"
            label="限期反馈日期"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <span>{{ formatDate(scope.row.deadlineDate) }}</span>
            </template>
          </el-table-column>

          <el-table-column
            prop="appellantName"
            label="申诉人姓名"
            width="120"
            align="center"
          />

          <el-table-column
            prop="appellantIdType"
            label="申诉人身份证件类型"
            width="150"
            align="center"
          />

          <el-table-column
            prop="appellantIdNumber"
            label="申诉人身份证件号码"
            width="180"
            align="center"
          />

          <el-table-column
            prop="originalAppealDate"
            label="原申诉日期"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <span>{{ formatDate(scope.row.originalAppealDate) }}</span>
            </template>
          </el-table-column>

          <el-table-column
            prop="resignationDate"
            label="离职日期"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <span>{{ formatDate(scope.row.resignationDate) }}</span>
            </template>
          </el-table-column>

          <el-table-column
            prop="supplementaryNote"
            label="补充说明"
            width="200"
            show-overflow-tooltip
          />

          <el-table-column
            prop="feedbackNote"
            label="反馈说明"
            width="200"
            show-overflow-tooltip
          />

          <el-table-column
            prop="feedbackPersonName"
            label="反馈人姓名"
            width="120"
            align="center"
          />

          <el-table-column
            prop="feedbackPersonPhone"
            label="反馈人联系电话"
            width="150"
            align="center"
          />

          <el-table-column
            prop="feedbackDate"
            label="反馈日期"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <span>{{ formatDate(scope.row.feedbackDate) }}</span>
            </template>
          </el-table-column>

          <el-table-column
            label="操作"
            width="120"
            align="center"
            fixed="right"
          >
            <template slot-scope="scope">
              <el-button
                type="primary"
                size="mini"
                @click="handleAppealDetail(scope.row)"
              >
                申诉明细
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-drawer>

    <!-- 申诉明细弹窗 -->
    <el-dialog
      title="申诉明细信息"
      :visible.sync="appealDetailDialogVisible"
      width="800px"
      :close-on-click-modal="false"
    >
      <div class="dialog-content">
        <el-table
          :data="appealDetailList"
          style="width: 100%"
          border
          v-loading="dialogLoading"
        >
          <el-table-column
            prop="appealDetailNumber"
            label="申诉明细序号"
            width="130"
            align="center"
          />

          <el-table-column
            prop="incomeItemName"
            label="所得项目名称"
            width="150"
            align="center"
          />

          <el-table-column
            prop="taxPeriod"
            label="税款所属期"
            width="120"
            align="center"
          />

          <el-table-column
            prop="incomeAmount"
            label="收入额"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <span>￥{{ formatAmount(scope.row.incomeAmount) }}</span>
            </template>
          </el-table-column>

          <el-table-column
            prop="declarationDate"
            label="申报日期"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <span>{{ formatDate(scope.row.declarationDate) }}</span>
            </template>
          </el-table-column>

          <el-table-column
            prop="hasIncome"
            label="是否存在该收入"
            width="150"
            align="center"
          >
            <template slot-scope="scope">
              <el-tag :type="scope.row.hasIncome ? 'success' : 'danger'">
                {{ scope.row.hasIncome ? "是" : "否" }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div slot="footer" class="dialog-footer">
        <el-button @click="handleBackFromAppealDetail">返回</el-button>
      </div>
    </el-dialog>

    <!-- 争议诉讼处理弹窗 -->
    <el-dialog
      title="争议诉讼处理"
      :visible.sync="processDialogVisible"
      width="800px"
      :close-on-click-modal="false"
    >
      <div class="process-dialog-content">
        <!-- 基础信息确认 -->
        <div class="basic-info-section">
          <h4>基础信息</h4>
          <el-row :gutter="20">
            <el-col :span="12">
              <div class="info-item">
                <label>争议申诉序号：</label>
                <span>{{ currentProcessData.disputeAppealNumber }}</span>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="info-item">
                <label>申诉事项：</label>
                <span>{{ currentProcessData.appealMatter }}</span>
              </div>
            </el-col>
          </el-row>
          <el-row :gutter="20" style="margin-top: 15px">
            <el-col :span="12">
              <div class="info-item">
                <label>申诉类型：</label>
                <span>{{ currentProcessData.appealType }}</span>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="info-item">
                <label>申诉日期：</label>
                <span>{{ formatDate(currentProcessData.appealDate) }}</span>
              </div>
            </el-col>
          </el-row>
          <el-row :gutter="20" style="margin-top: 15px">
            <el-col :span="12">
              <div class="info-item">
                <label>申诉人姓名：</label>
                <span>{{ currentProcessData.appellantName }}</span>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="info-item">
                <label>申诉人证件号码：</label>
                <span>{{ currentProcessData.appellantIdNumber }}</span>
              </div>
            </el-col>
          </el-row>
        </div>

        <!-- 上传材料 -->
        <div class="upload-section">
          <h4>上传材料 <span class="required">*</span></h4>
          <el-upload
            ref="upload"
            :file-list="fileList"
            :on-change="handleFileChange"
            :on-remove="handleFileRemove"
            :before-upload="beforeUpload"
            :auto-upload="false"
            multiple
            :limit="10"
            :on-exceed="handleExceed"
            accept=".bmp,.jpeg,.png,.jpg,.pdf"
            drag
            :show-file-list="true"
          >
            <i class="el-icon-upload"></i>
            <div class="el-upload__text">
              将文件拖到此处，或<em>点击上传</em>
            </div>
            <div class="el-upload__tip" slot="tip">
              请上传如"劳动合同.jpg"、"工资条.png"等相关证明材料，便于审核人员处理申诉。<br />
              最多支持上传10个附件，每个附件大小不可超过1.5MB。<br />
              文件支持"bmp、jpeg、png、jpg、pdf"格式
            </div>
          </el-upload>
        </div>
      </div>

      <div slot="footer" class="dialog-footer">
        <el-button @click="handleCancelProcess">取消</el-button>
        <el-button type="primary" @click="handleSubmitProcess"
          >提交申请</el-button
        >
      </div>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: "InquiryDetail",
  data() {
    return {
      // 加载状态
      loading: false,

      // 基础信息
      basicInfo: {
        companyName: "",
        taxBureau: "",
        taskDeadline: "",
        taskOrderNumber: "",
        responsibleOfficer: "",
      },

      // 询证明细列表
      inquiryDetailList: [],

      // 原争议诉讼信息抽屉
      originalDisputeDrawerVisible: false,
      originalDisputeList: [],
      drawerLoading: false,

      // 申诉明细弹窗
      appealDetailDialogVisible: false,
      appealDetailList: [],
      dialogLoading: false,

      // 处理弹窗
      processDialogVisible: false,
      currentProcessData: {},
      fileList: [],
    };
  },

  created() {
    this.loadDetailData();
  },

  methods: {
    // 加载详情数据
    async loadDetailData() {
      this.loading = true;
      try {
        // 获取路由参数
        const taskId = this.$route.params.id;

        // 模拟API调用
        await this.mockLoadDetailData(taskId);

        // 实际项目中这里应该调用真实的API
        // const response = await getInquiryDetail(taskId)
        // this.basicInfo = response.data.basicInfo
        // this.inquiryDetailList = response.data.inquiryDetailList
      } catch (error) {
        this.$message.error("数据加载失败");
        console.error("加载详情数据失败:", error);
      } finally {
        this.loading = false;
      }
    },

    // 模拟加载详情数据
    mockLoadDetailData(taskId) {
      return new Promise((resolve) => {
        setTimeout(() => {
          // 模拟基础信息
          this.basicInfo = {
            companyName: "XXXXXXXXXXXXX有限责任公司",
            taxBureau: "XXXXXXXXXXXXX税务分局",
            taskDeadline: "2025-10-30 10:10:10",
            taskOrderNumber: "XXXXXXXXXXXXXXXXX",
            responsibleOfficer: "张三",
          };

          // 模拟询证明细列表
          this.inquiryDetailList = [
            {
              id: 1,
              batchNumber: "2525653",
              disputeAppealNumber: "23453567578",
              appellantName: "张三",
              appellantIdType: "居民身份证",
              appellantIdNumber: "130********1010",
              appealType: "XX",
              appealMatter: "XX",
              appealDate: "XX",
              remark: "XX",
              evidenceCount: 5,
              riskEliminated: true,
              uploadedEvidence: "劳动合同",
              processingStatus: "处理失败",
              errorReason: "YYYY",
            },
            {
              id: 2,
              batchNumber: "3546367",
              disputeAppealNumber: "6745674568",
              appellantName: "李四",
              appellantIdType: "居民身份证",
              appellantIdNumber: "110********8855",
              appealType: "XX",
              appealMatter: "XX",
              appealDate: "XX",
              remark: "XX",
              evidenceCount: 3,
              riskEliminated: false,
              uploadedEvidence: "劳动合同",
              processingStatus: "处理成功",
              errorReason: "",
            },
            {
              id: 3,
              batchNumber: "4567456",
              disputeAppealNumber: "6747623567",
              appellantName: "王五",
              appellantIdType: "居民身份证",
              appellantIdNumber: "110********6425",
              appealType: "XX",
              appealMatter: "XX",
              appealDate: "XX",
              remark: "XX",
              evidenceCount: 3,
              riskEliminated: false,
              uploadedEvidence: "工资单",
              processingStatus: "未处理",
              errorReason: "",
            },
          ];

          resolve();
        }, 1000);
      });
    },

    // 返回列表页
    handleBack() {
      this.$router.go(-1);
    },

    // 处理
    handleProcess(row) {
      this.currentProcessData = { ...row };
      this.fileList = [];
      this.processDialogVisible = true;
    },

    // 文件变化
    handleFileChange(file, fileList) {
      // 对每个文件进行大小校验
      const maxSize = 1.5 * 1024 * 1024; // 1.5MB
      if (file.size > maxSize) {
        const fileSizeStr = this.formatFileSize(file.size);
        this.$message.error(
          `文件 ${file.name} 大小超过限制，当前大小为 ${fileSizeStr}，最大允许 1.5MB!`
        );
        // 从文件列表中移除超大的文件
        const index = fileList.findIndex((item) => item.uid === file.uid);
        if (index > -1) {
          fileList.splice(index, 1);
        }
        return;
      }

      this.fileList = fileList;
    },

    // 文件移除
    handleFileRemove(file, fileList) {
      this.fileList = fileList;
    },

    // 上传前检查
    beforeUpload(file) {
      // 文件类型校验
      const isValidType = [
        "image/bmp",
        "image/jpeg",
        "image/png",
        "image/jpg",
        "application/pdf",
      ].includes(file.type);

      // 文件大小校验（1.5MB = 1.5 * 1024 * 1024 字节）
      const maxSize = 1.5 * 1024 * 1024; // 1.5MB
      const isLtMaxSize = file.size <= maxSize;

      if (!isValidType) {
        this.$message.error("只能上传 bmp、jpeg、png、jpg、pdf 格式的文件!");
        return false;
      }

      if (!isLtMaxSize) {
        const fileSizeStr = this.formatFileSize(file.size);
        this.$message.error(
          `文件大小不能超过 1.5MB，当前文件大小为 ${fileSizeStr}!`
        );
        return false;
      }

      return false; // 阻止自动上传
    },

    // 文件数量超出限制
    handleExceed(files, fileList) {
      this.$message.warning(
        `最多只能上传 10 个文件，当前选择了 ${files.length} 个文件，共选择了 ${
          files.length + fileList.length
        } 个文件`
      );
    },

    // 取消处理
    handleCancelProcess() {
      this.processDialogVisible = false;
      this.fileList = [];
    },

    // 提交处理
    handleSubmitProcess() {
      // 验证必填项
      if (this.fileList.length === 0) {
        this.$message.error("请上传证明材料后再提交");
        return;
      }

      // 再次校验所有文件大小
      const maxSize = 1.5 * 1024 * 1024; // 1.5MB
      const oversizedFiles = this.fileList.filter(
        (file) => file.size > maxSize
      );

      if (oversizedFiles.length > 0) {
        const fileNames = oversizedFiles.map((file) => file.name).join("、");
        this.$message.error(
          `以下文件大小超过限制：${fileNames}，请重新选择文件`
        );
        return;
      }

      // 模拟提交
      this.loading = true;
      setTimeout(() => {
        this.loading = false;
        this.processDialogVisible = false;
        this.fileList = [];
        this.$message.success("提交成功");

        // 更新状态
        const index = this.inquiryDetailList.findIndex(
          (item) => item.id === this.currentProcessData.id
        );
        if (index !== -1) {
          this.inquiryDetailList[index].processingStatus = "处理中";
        }
      }, 2000);
    },

    // 原争议诉讼信息
    handleOriginalDispute(row) {
      this.loadOriginalDisputeData(row);
      this.originalDisputeDrawerVisible = true;
    },

    // 加载原争议诉讼信息
    async loadOriginalDisputeData(row) {
      this.drawerLoading = true;
      try {
        // 模拟API调用
        await this.mockLoadOriginalDisputeData(row);
      } catch (error) {
        this.$message.error("加载原争议诉讼信息失败");
        console.error("加载原争议诉讼信息失败:", error);
      } finally {
        this.drawerLoading = false;
      }
    },

    // 模拟加载原争议诉讼信息
    mockLoadOriginalDisputeData(row) {
      return new Promise((resolve) => {
        setTimeout(() => {
          // 模拟数据
          this.originalDisputeList = [
            {
              id: 1,
              originalDisputeNumber: "ORI202412200001",
              originalAppealTypeName: "个税争议",
              deadlineDate: "2024-12-30",
              appellantName: "张三",
              appellantIdType: "居民身份证",
              appellantIdNumber: "110101199001011234",
              originalAppealDate: "2024-12-15",
              resignationDate: "2024-12-10",
              supplementaryNote: "补充说明内容",
              feedbackNote: "反馈说明内容",
              feedbackPersonName: "王五",
              feedbackPersonPhone: "13800138000",
              feedbackDate: "2024-12-18",
            },
            {
              id: 2,
              originalDisputeNumber: "ORI202412200002",
              originalAppealTypeName: "社保争议",
              deadlineDate: "2024-12-31",
              appellantName: "李四",
              appellantIdType: "居民身份证",
              appellantIdNumber: "110101199002021234",
              originalAppealDate: "2024-12-16",
              resignationDate: "2024-12-11",
              supplementaryNote: "社保缴费基数争议",
              feedbackNote: "已处理完成",
              feedbackPersonName: "赵六",
              feedbackPersonPhone: "13900139000",
              feedbackDate: "2024-12-19",
            },
          ];
          resolve();
        }, 1000);
      });
    },

    // 申诉明细
    handleAppealDetail(row) {
      this.loadAppealDetailData(row);
      this.appealDetailDialogVisible = true;
    },

    // 加载申诉明细
    async loadAppealDetailData(row) {
      this.dialogLoading = true;
      try {
        // 模拟API调用
        await this.mockLoadAppealDetailData(row);
      } catch (error) {
        this.$message.error("加载申诉明细失败");
        console.error("加载申诉明细失败:", error);
      } finally {
        this.dialogLoading = false;
      }
    },

    // 模拟加载申诉明细
    mockLoadAppealDetailData(row) {
      return new Promise((resolve) => {
        setTimeout(() => {
          // 模拟数据
          this.appealDetailList = [
            {
              id: 1,
              appealDetailNumber: "DET202412200001",
              incomeItemName: "工资薪金",
              taxPeriod: "2024-11",
              incomeAmount: 8000.0,
              declarationDate: "2024-12-01",
              hasIncome: true,
            },
            {
              id: 2,
              appealDetailNumber: "DET202412200002",
              incomeItemName: "奖金",
              taxPeriod: "2024-11",
              incomeAmount: 2000.0,
              declarationDate: "2024-12-01",
              hasIncome: false,
            },
            {
              id: 3,
              appealDetailNumber: "DET202412200003",
              incomeItemName: "津贴补贴",
              taxPeriod: "2024-11",
              incomeAmount: 1500.0,
              declarationDate: "2024-12-01",
              hasIncome: true,
            },
          ];
          resolve();
        }, 1000);
      });
    },

    // 从申诉明细返回
    handleBackFromAppealDetail() {
      this.appealDetailDialogVisible = false;
    },

    // 获取风险消除文本
    getRiskEliminatedText(riskEliminated) {
      if (riskEliminated === true) return "已消除";
      if (riskEliminated === false) return "未消除";
      return "已撤销";
    },

    // 获取状态类型
    getStatusType(status) {
      const statusMap = {
        处理失败: "danger",
        处理成功: "success",
        未处理: "warning",
        处理中: "primary",
        已完成: "success",
        已驳回: "danger",
      };
      return statusMap[status] || "info";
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

    // 格式化金额
    formatAmount(amount) {
      if (!amount) return "0.00";
      return Number(amount).toFixed(2);
    },

    // 格式化文件大小
    formatFileSize(bytes) {
      if (!bytes) return "0 B";
      const k = 1024;
      const sizes = ["B", "KB", "MB", "GB"];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
    },
  },
};
</script>

<style lang="scss" scoped>
.inquiry-detail-page {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;

  .page-header {
    text-align: center;
    margin-bottom: 20px;

    .page-title {
      margin: 0;
      color: #303133;
      font-size: 20px;
      font-weight: 600;
    }
  }

  .basic-info-card,
  .inquiry-detail-card {
    background: #fff;
    border-radius: 4px;
    margin-bottom: 20px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);

    .card-header {
      padding: 20px 20px 0;
      border-bottom: 1px solid #ebeef5;
      display: flex;
      justify-content: space-between;
      align-items: center;

      h3 {
        margin: 0 0 20px 0;
        color: #303133;
        font-size: 16px;
        font-weight: 600;
      }

      .info-tip {
        background-color: #fff7e6;
        border: 1px solid #ffd591;
        border-radius: 4px;
        padding: 8px 12px;
        margin-bottom: 20px;

        span {
          color: #d46b08;
          font-size: 12px;
        }
      }
    }

    .card-content {
      padding: 20px;

      .info-item {
        display: flex;
        align-items: center;
        margin-bottom: 15px;

        label {
          font-weight: 600;
          color: #606266;
          min-width: 120px;
          margin-right: 10px;
        }

        span {
          color: #303133;
        }
      }
    }
  }

  // 底部按钮样式
  .bottom-actions {
    text-align: center;
    margin-top: 30px;
    padding: 20px 0;

    .back-button {
      padding: 10px 30px;
      font-size: 14px;
    }
  }

  // 抽屉内容样式
  .drawer-content {
    padding: 20px;

    .el-table {
      margin-top: 0;
    }
  }

  // 弹窗内容样式
  .dialog-content {
    .el-table {
      margin-top: 0;
    }
  }

  // 处理弹窗样式
  .process-dialog-content {
    .basic-info-section {
      margin-bottom: 30px;

      h4 {
        margin: 0 0 20px 0;
        color: #303133;
        font-size: 14px;
        font-weight: 600;
        border-left: 4px solid #409eff;
        padding-left: 10px;
      }

      .info-item {
        display: flex;
        align-items: center;
        margin-bottom: 10px;

        label {
          font-weight: 600;
          color: #606266;
          min-width: 120px;
          margin-right: 10px;
        }

        span {
          color: #303133;
        }
      }
    }

    .upload-section {
      h4 {
        margin: 0 0 15px 0;
        color: #303133;
        font-size: 14px;
        font-weight: 600;
        border-left: 4px solid #409eff;
        padding-left: 10px;

        .required {
          color: #f56c6c;
        }
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .inquiry-detail-page {
    padding: 10px;

    .page-header {
      text-align: center;
    }

    .basic-info-card,
    .inquiry-detail-card {
      .card-content {
        padding: 15px;

        .info-item {
          flex-direction: column;
          align-items: flex-start;

          label {
            margin-bottom: 5px;
            min-width: auto;
          }
        }
      }
    }
  }
}
</style>
