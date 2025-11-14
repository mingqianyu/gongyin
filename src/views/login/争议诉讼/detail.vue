<template>
  <div class="dispute-detail-page">
    <!-- 争议诉讼基础信息卡片 -->
    <div class="basic-info-card">
      <div class="card-header">
        <h3>争议诉讼基础信息</h3>
      </div>
      <div class="card-content">
        <el-row :gutter="20">
          <el-col :span="12">
            <div class="info-item">
              <label>限期反馈日期：</label>
              <span>{{ formatDateTime(basicInfo.deadlineFeedbackDate) }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>申诉编号：</label>
              <span>{{ basicInfo.appealNumber }}</span>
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
              <label>消息标题：</label>
              <span>{{ basicInfo.messageTitle }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>消息类型：</label>
              <span>{{ basicInfo.messageType }}</span>
            </div>
          </el-col>
        </el-row>
        <el-row :gutter="20" style="margin-top: 20px">
          <el-col :span="12">
            <div class="info-item">
              <label>有效期起：</label>
              <span>{{ formatDate(basicInfo.effectiveStartDate) }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>有效期止：</label>
              <span>{{ formatDate(basicInfo.effectiveEndDate) }}</span>
            </div>
          </el-col>
        </el-row>
      </div>
    </div>

    <!-- 申诉人信息卡片 -->
    <div class="appellant-info-card">
      <div class="card-header">
        <h3>申诉人信息</h3>
      </div>
      <div class="card-content">
        <el-row :gutter="20">
          <el-col :span="24">
            <div class="info-item">
              <label>申诉人姓名：</label>
              <span>{{ appellantInfo.appellantName }}</span>
            </div>
          </el-col>
        </el-row>
        <el-row :gutter="20" style="margin-top: 20px">
          <el-col :span="12">
            <div class="info-item">
              <label>申诉人证件类型：</label>
              <span>{{ appellantInfo.appellantIdType }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>申诉人证件号码：</label>
              <span>{{ appellantInfo.appellantIdNumber }}</span>
            </div>
          </el-col>
        </el-row>
        <el-row :gutter="20" style="margin-top: 20px">
          <el-col :span="12">
            <div class="info-item">
              <label>申诉类型：</label>
              <span>{{ appellantInfo.appealType }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>申诉事项：</label>
              <span>{{ appellantInfo.appealMatter }}</span>
            </div>
          </el-col>
        </el-row>
        <el-row :gutter="20" style="margin-top: 20px">
          <el-col :span="12">
            <div class="info-item">
              <label>申诉日期：</label>
              <span>{{ formatDate(appellantInfo.appealDate) }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>离职日期：</label>
              <span>{{ formatDate(appellantInfo.departureDate) }}</span>
            </div>
          </el-col>
        </el-row>
        <el-row :gutter="20" style="margin-top: 20px">
          <el-col :span="24">
            <div class="info-item">
              <label>补充说明：</label>
              <span>{{ appellantInfo.supplementaryNote || "-" }}</span>
            </div>
          </el-col>
        </el-row>
      </div>
    </div>

    <!-- 处理争议诉讼卡片 -->
    <div class="process-dispute-card">
      <div class="card-header">
        <h3>处理争议诉讼</h3>
      </div>
      <div class="card-content">
        <el-form
          :model="processForm"
          :rules="processRules"
          ref="processForm"
          label-width="120px"
        >
          <!-- 任职受雇信息异议特有字段 -->
          <el-form-item
            v-if="isEmploymentDispute"
            label="自查处理结果"
            prop="selfCheckResult"
          >
            <el-radio-group v-model="processForm.selfCheckResult">
              <el-radio label="申诉不属实，该申诉人现在本单位任职"
                >申诉不属实，该申诉人现在本单位任职</el-radio
              >
              <el-radio label="申诉属实，已做离职处理"
                >申诉属实，已做离职处理</el-radio
              >
            </el-radio-group>
          </el-form-item>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="反馈人姓名" prop="feedbackPersonName">
                <el-input
                  v-model="processForm.feedbackPersonName"
                  placeholder="请输入反馈人姓名"
                  maxlength="200"
                  show-word-limit
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="反馈人联系电话" prop="feedbackPersonPhone">
                <el-input
                  v-model="processForm.feedbackPersonPhone"
                  placeholder="请输入11位手机号"
                  maxlength="11"
                  @input="handlePhoneInput"
                />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="反馈日期" prop="feedbackDate">
                <el-date-picker
                  v-model="processForm.feedbackDate"
                  type="date"
                  placeholder="请选择反馈日期"
                  format="yyyy-MM-dd"
                  value-format="yyyy-MM-dd"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <!-- 空列，保持布局平衡 -->
            </el-col>
          </el-row>

          <el-form-item label="反馈说明" prop="feedbackNote">
            <el-input
              v-model="processForm.feedbackNote"
              type="textarea"
              :rows="4"
              placeholder="请输入反馈说明"
              maxlength="1000"
              show-word-limit
            />
          </el-form-item>

          <el-form-item label="证明材料">
            <el-upload
              ref="upload"
              action="#"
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
          </el-form-item>

          <!-- 收入信息异议特有字段 -->
          <div v-if="isIncomeDispute">
            <h4>申诉明细列表</h4>
            <el-table
              :data="appealDetailList"
              style="width: 100%"
              border
              v-loading="detailLoading"
              :header-cell-style="{
                backgroundColor: '#f5f7fa',
                color: '#606266',
              }"
            >
              <el-table-column
                prop="taxPeriod"
                label="税款所属期"
                width="150"
                align="center"
              />

              <el-table-column
                prop="incomeAmount"
                label="收入额"
                width="150"
                align="center"
              >
                <template slot-scope="scope">
                  <span>{{ formatAmount(scope.row.incomeAmount) }}</span>
                </template>
              </el-table-column>

              <el-table-column
                prop="paidTaxAmount"
                label="已缴税额"
                width="150"
                align="center"
              >
                <template slot-scope="scope">
                  <span>{{ formatAmount(scope.row.paidTaxAmount) }}</span>
                </template>
              </el-table-column>

              <el-table-column
                prop="hasIncome"
                label="是否存在该收入"
                width="200"
                align="center"
              >
                <template slot-scope="scope">
                  <el-select
                    v-model="scope.row.hasIncome"
                    placeholder="请选择"
                    size="mini"
                    style="width: 100%"
                  >
                    <el-option label="是" value="是" />
                    <el-option label="否" value="否" />
                  </el-select>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-form>
      </div>
    </div>

    <!-- 底部操作按钮 -->
    <div class="bottom-actions">
      <el-button @click="handleCancel" class="cancel-button">取消</el-button>
      <el-button type="primary" @click="handleSave" class="save-button"
        >保存</el-button
      >
    </div>
  </div>
</template>

<script>
/* eslint-env browser, es6 */
export default {
  name: "DisputeDetail",
  data() {
    return {
      // 申诉事项类型
      appealMatterType: "",

      // 加载状态
      detailLoading: false,

      // 基础信息
      basicInfo: {
        companyName: "",
        taxBureau: "",
        deadlineFeedbackDate: "",
        appealNumber: "",
        messageTitle: "",
        messageType: "",
        effectiveStartDate: "",
        effectiveEndDate: "",
      },

      // 申诉人信息
      appellantInfo: {
        appellantName: "",
        appellantIdType: "",
        appellantIdNumber: "",
        appealType: "",
        appealMatter: "",
        appealDate: "",
        departureDate: "",
        supplementaryNote: "",
      },

      // 处理表单
      processForm: {
        selfCheckResult: "",
        feedbackPersonName: "",
        feedbackPersonPhone: "",
        feedbackDate: "2025-10-15",
        feedbackNote: "",
      },

      // 表单验证规则
      processRules: {
        selfCheckResult: [
          { required: true, message: "请选择自查处理结果", trigger: "change" },
        ],
        feedbackPersonName: [
          { required: true, message: "请输入反馈人姓名", trigger: "blur" },
          { max: 200, message: "反馈人姓名不能超过200个字符", trigger: "blur" },
        ],
        feedbackPersonPhone: [
          { required: true, message: "请输入反馈人联系电话", trigger: "blur" },
          {
            pattern: /^\d{11}$/,
            message: "请输入正确的11位手机号",
            trigger: "blur",
          },
        ],
        feedbackDate: [
          { required: true, message: "请选择反馈日期", trigger: "change" },
        ],
        feedbackNote: [
          { required: true, message: "请输入反馈说明", trigger: "blur" },
          { max: 1000, message: "反馈说明不能超过1000个字符", trigger: "blur" },
        ],
      },

      // 文件列表
      fileList: [],

      // 申诉明细列表（收入信息异议）
      appealDetailList: [],
    };
  },

  created() {
    this.loadDetailData();
  },

  computed: {
    // 是否为收入信息相关争议（type=1 或 包含“收入”）
    isIncomeDispute() {
      const t = this.appealMatterType || "";
      if (t === 1 || t === "1") return true;
      return String(t).includes("收入");
    },
    // 是否为任职受雇信息相关争议（type=2 或 包含“任职”）
    isEmploymentDispute() {
      const t = this.appealMatterType || "";
      if (t === 2 || t === "2") return true;
      return String(t).includes("任职");
    },
  },

  methods: {
    // 加载详情数据
    async loadDetailData() {
      this.detailLoading = true;
      try {
        // 获取路由参数
        const disputeId = this.$route.params.id;
        const routeType = this.$route.query.type;
        // 若传入的是数值type，则进行映射；否则保留原文
        if (routeType === "1" || routeType === 1) {
          this.appealMatterType = 1; // 收入信息异议
        } else if (routeType === "2" || routeType === 2) {
          this.appealMatterType = 2; // 任职受雇信息异议
        } else {
          this.appealMatterType = this.$route.query.type || "";
        }

        // 模拟API调用
        await this.mockLoadDetailData(disputeId);

        // 实际项目中这里应该调用真实的API
        // const response = await getDisputeDetail(disputeId)
        // this.basicInfo = response.data.basicInfo
        // this.appellantInfo = response.data.appellantInfo
        // this.appealDetailList = response.data.appealDetailList
      } catch (error) {
        this.$message.error("数据加载失败");
        // console.error("加载详情数据失败:", error);
      } finally {
        this.detailLoading = false;
      }
    },

    // 模拟加载详情数据
    mockLoadDetailData(disputeId) {
      return new Promise((resolve) => {
        setTimeout(() => {
          // 模拟基础信息
          this.basicInfo = {
            companyName: "XXXXXXXXXXXXX有限责任公司",
            taxBureau: "XXXXXXXXXXXXX税务分局",
            deadlineFeedbackDate: "2025-10-30 10:10:10",
            appealNumber: "XXXXXXXXXXXXXXXXX",
            messageTitle: "XXXXXXXXXXXXXXXXX",
            messageType: "XXXXXXXXXXXXXXXXX",
            effectiveStartDate: "2025-08-09",
            effectiveEndDate: "2025-10-30",
          };

          // 模拟申诉人信息
          this.appellantInfo = {
            appellantName: "张三",
            appellantIdType: "居民身份证",
            appellantIdNumber: "1109991111",
            appealType: "XXXXXXXXXX",
            appealMatter: this.appealMatterType,
            appealDate: "2025-08-09",
            departureDate: "2025-07-03",
            supplementaryNote: "XXXXXXXXXXXXXXXXXXXX XXXXX",
          };

          // 模拟申诉明细列表（收入信息异议）
          if (this.isIncomeDispute) {
            this.appealDetailList = [
              {
                id: 1,
                taxPeriod: "2025-10-07",
                incomeAmount: 6000.0,
                paidTaxAmount: 20.0,
                hasIncome: "否",
              },
              {
                id: 2,
                taxPeriod: "2025-10-07",
                incomeAmount: 7800.0,
                paidTaxAmount: 300.0,
                hasIncome: "否",
              },
            ];
          } else {
            this.appealDetailList = [];
          }

          resolve();
        }, 1000);
      });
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

    // 处理手机号输入，仅保留数字并限制11位，同时清除校验提示
    handlePhoneInput(value) {
      const digitsOnly = String(value || "")
        .replace(/\D/g, "")
        .slice(0, 11);
      if (digitsOnly !== this.processForm.feedbackPersonPhone) {
        this.processForm.feedbackPersonPhone = digitsOnly;
      }
      if (this.$refs.processForm) {
        this.$refs.processForm.clearValidate(["feedbackPersonPhone"]);
      }
    },

    // 取消
    handleCancel() {
      this.$router.go(-1);
    },

    // 保存
    handleSave() {
      this.$refs.processForm.validate((valid) => {
        if (valid) {
          // 验证收入信息异议的申诉明细
          if (this.appealMatterType === "收入信息异议") {
            const hasEmptySelection = this.appealDetailList.some(
              (item) => !item.hasIncome
            );
            if (hasEmptySelection) {
              this.$message.error('请完成所有申诉明细的"是否存在该收入"选择');
              return;
            }
          }

          // 模拟保存
          this.detailLoading = true;
          setTimeout(() => {
            this.detailLoading = false;
            this.$message.success("保存成功");
            this.$router.go(-1);
          }, 2000);
        } else {
          this.$message.error("请填写必填信息后再保存");
        }
      });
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
.dispute-detail-page {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;

  .basic-info-card,
  .appellant-info-card,
  .process-dispute-card {
    background: #fff;
    border-radius: 4px;
    margin-bottom: 20px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);

    .card-header {
      padding: 20px 20px 0;
      border-bottom: 1px solid #ebeef5;

      h3 {
        margin: 0 0 20px 0;
        color: #303133;
        font-size: 16px;
        font-weight: 600;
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

      h4 {
        margin: 20px 0 15px 0;
        color: #303133;
        font-size: 14px;
        font-weight: 600;
        border-left: 4px solid #409eff;
        padding-left: 10px;
      }
    }
  }

  // 底部按钮样式
  .bottom-actions {
    text-align: center;
    margin-top: 30px;
    padding: 20px 0;

    .cancel-button,
    .save-button {
      padding: 10px 30px;
      font-size: 14px;
      margin: 0 10px;
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .dispute-detail-page {
    padding: 10px;

    .basic-info-card,
    .appellant-info-card,
    .process-dispute-card {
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

    .bottom-actions {
      .cancel-button,
      .save-button {
        width: 100%;
        margin: 5px 0;
      }
    }
  }
}
</style>
