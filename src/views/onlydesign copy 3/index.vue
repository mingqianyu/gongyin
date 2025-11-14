<template>
  <div>
    <el-button @click="openDialog" type="primary">修改申报密码</el-button>
    <el-dialog
      :before-close="handleClose"
      :close-on-click-modal="false"
      :visible.sync="dialogVisible"
      custom-class="password-modify-dialog"
      title="修改申报密码"
      width="600px"
      ><div class="step-indicator">
        <div
          :class="{ active: currentStep >= 1, completed: currentStep > 1 }"
          class="step-item"
        >
          <div class="step-circle">1</div>
          <div class="step-text">填写信息</div>
        </div>
        <div class="step-line"></div>
        <div
          :class="{ active: currentStep >= 2, completed: currentStep > 2 }"
          class="step-item"
        >
          <div class="step-circle">2</div>
          <div class="step-text">税局信息确认</div>
        </div>
        <div class="step-line"></div>
        <div
          :class="{ active: currentStep >= 3, completed: currentStep > 3 }"
          class="step-item"
        >
          <div class="step-circle">3</div>
          <div class="step-text">更新结果</div>
        </div>
      </div>
      <div class="step-content" v-if="currentStep === 1">
        <el-form
          :model="formData"
          :rules="formRules"
          class="password-form"
          label-width="120px"
          ref="passwordForm"
          ><div class="form-section">
            <div class="section-title">
              <div class="title-bar"></div>
              <span>扣缴义务人信息</span>
            </div>
            <el-form-item label="企业名称" prop="companyName" required
              ><el-select
                @change="handleCompanyChange"
                allow-create=""
                clearable=""
                filterable=""
                placeholder="请选择或输入企业名称"
                style="width: 100%"
                v-model="formData.companyName"
                ><el-option
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                  v-for="item in companyOptions"
                ></el-option></el-select
            ></el-form-item>
            <el-form-item label="纳税人识别号" prop="taxNumber" required
              ><el-select
                @change="handleTaxNumberChange"
                allow-create=""
                clearable=""
                filterable=""
                placeholder="请选择或输入纳税人识别号"
                style="width: 100%"
                v-model="formData.taxNumber"
                ><el-option
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                  v-for="item in taxNumberOptions"
                ></el-option></el-select
            ></el-form-item>
          </div>
          <div class="form-section">
            <div class="section-title">
              <div class="title-bar"></div>
              <span>修改密码</span>
            </div>
            <div class="password-tip">
              (建议每个季度修改密码，提高信息安全性)
            </div>
            <el-form-item label="原申报密码" prop="oldPassword" required
              ><el-input
                clearable=""
                placeholder="请输入原申报密码"
                show-password=""
                type="password"
                v-model="formData.oldPassword"
              ></el-input
            ></el-form-item>
            <el-form-item label="新申报密码" prop="newPassword" required
              ><el-input
                clearable=""
                placeholder="请输入8-20位的数字与字母的组合，且字母必须包含大、小写"
                show-password=""
                type="password"
                v-model="formData.newPassword"
              ></el-input
            ></el-form-item>
            <el-form-item label="确认申报密码" prop="confirmPassword" required
              ><el-input
                clearable=""
                placeholder="请输入8-20位的数字与字母的组合，且字母必须包含大、小写"
                show-password=""
                type="password"
                v-model="formData.confirmPassword"
              ></el-input
            ></el-form-item></div
        ></el-form>
      </div>
      <div class="step-content" v-if="currentStep === 2">
        <div class="confirm-content">
          <div class="loading-container">
            <i class="el-icon-loading loading-icon"></i>
          </div>
          <p class="confirm-text">
            修改申报密码申请已提交至税局确认中，请稍等。
          </p>
        </div>
      </div>
      <div class="step-content" v-if="currentStep === 3">
        <div class="result-content">
          <div class="success-result" v-if="submitResult.success">
            <i class="el-icon-circle-check success-icon"></i>
            <p class="result-text">修改申报密码成功</p>
          </div>
          <div class="error-result" v-else="">
            <i class="el-icon-circle-close error-icon"></i>
            <p class="result-text">修改申报密码失败</p>
            <p class="error-message">{{ submitResult.message }}</p>
          </div>
        </div>
      </div>
      <div class="dialog-footer" slot="footer">
        <template v-if="currentStep === 1"
          ><el-button @click="handleCancel">取消</el-button>
          <el-button :loading="submitting" @click="handleSubmit" type="primary"
            >提交申请</el-button
          ></template
        >
        <template v-else-if="currentStep === 2"></template>
        <template v-else-if="currentStep === 3"
          ><el-button @click="handleCancel" v-if="!submitResult.success"
            >取消</el-button
          >
          <el-button
            @click="handleRetry"
            type="primary"
            v-if="!submitResult.success"
            >重新修改</el-button
          >
          <el-button
            @click="handleConfirm"
            type="primary"
            v-if="submitResult.success"
            >确认</el-button
          ></template
        >
      </div></el-dialog
    >
  </div>
</template>

<script>
import { AesEncrypt, AesDecrypt } from "@/filters/index.js";

export default {
  name: "PasswordModifyDialog",
  data() {
    return {
      // 弹窗显示状态
      dialogVisible: false,
      currentStep: 1,
      submitting: false,

      // 表单数据
      formData: {
        companyName: "",
        taxNumber: "",
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      },

      // 提交结果
      submitResult: {
        success: false,
        message: "",
      },

      // 模拟数据
      companyOptions: [
        { label: "北京科技有限公司", value: "北京科技有限公司" },
        { label: "上海贸易有限公司", value: "上海贸易有限公司" },
        { label: "深圳创新科技公司", value: "深圳创新科技公司" },
      ],

      taxNumberOptions: [
        { label: "91110000123456789X", value: "91110000123456789X" },
        { label: "91310000987654321Y", value: "91310000987654321Y" },
        { label: "91440300123456789Z", value: "91440300123456789Z" },
      ],

      // 表单验证规则
      formRules: {
        companyName: [
          { required: true, message: "请填写企业名称", trigger: "blur" },
        ],
        taxNumber: [
          { required: true, message: "请填写纳税人识别号", trigger: "blur" },
        ],
        oldPassword: [
          { required: true, message: "请输入原申报密码", trigger: "blur" },
        ],
        newPassword: [
          { required: true, message: "请输入新申报密码", trigger: "blur" },
          {
            validator: (rule, value, callback) => {
              if (!value) {
                callback();
                return;
              }
              // 密码强度校验：8-20位，包含数字、大小写字母
              const passwordRegex =
                /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,20}$/;
              if (!passwordRegex.test(value)) {
                callback(
                  new Error(
                    "新密码不符合要求，请输入至少8位包含数字、大小写字母的密码"
                  )
                );
              } else {
                callback();
              }
            },
            trigger: "blur",
          },
        ],
        confirmPassword: [
          { required: true, message: "请确认新申报密码", trigger: "blur" },
          {
            validator: (rule, value, callback) => {
              if (!value) {
                callback();
                return;
              }
              if (value !== this.formData.newPassword) {
                callback(new Error("与新申报密码不一致，请重新输入"));
              } else {
                callback();
              }
            },
            trigger: "blur",
          },
        ],
      },
    };
  },
  methods: {
    // 打开弹窗
    openDialog() {
      this.dialogVisible = true;
      this.resetForm();
    },

    // 重置表单
    resetForm() {
      this.currentStep = 1;
      this.submitting = false;
      this.formData = {
        companyName: "",
        taxNumber: "",
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      };
      this.submitResult = {
        success: false,
        message: "",
      };
    },

    // 关闭弹窗
    handleClose() {
      this.dialogVisible = false;
      this.resetForm();
    },

    // 取消操作
    handleCancel() {
      this.handleClose();
    },

    // 企业名称变化
    handleCompanyChange(value) {
      // 这里可以添加模糊搜索逻辑
      console.log("企业名称变化:", value);
      // 模拟自动关联纳税人识别号
      const relatedTaxNumber = this.taxNumberOptions.find((item) =>
        item.value.includes(value.substring(0, 2))
      );
      if (relatedTaxNumber) {
        this.formData.taxNumber = relatedTaxNumber.value;
      }
    },

    // 纳税人识别号变化
    handleTaxNumberChange(value) {
      console.log("纳税人识别号变化:", value);
    },

    // 提交申请
    async handleSubmit() {
      try {
        // 表单验证
        const valid = await this.validateForm();
        if (!valid) {
          this.$message.error("请填写后再提交");
          return;
        }

        this.submitting = true;

        // 打印参数
        const submitParams = {
          companyName: this.formData.companyName,
          taxNumber: this.formData.taxNumber,
          oldPassword: AesEncrypt(this.formData.oldPassword),
          newPassword: AesEncrypt(this.formData.newPassword),
        };
        console.log("提交参数:", submitParams);

        // 进入第二步
        console.log("进入步骤2");
        this.currentStep = 2;

        // 模拟接口调用
        // setTimeout(() => {
        //   // 模拟成功情况
        //   console.log("模拟接口调用完成，跳转到步骤3");
        //   this.currentStep = 3;
        //   this.submitResult.success = true;
        //   this.submitResult.message = "";
        //   this.submitting = false;

        //   this.$message.success("密码修改成功");
        // }, 2000);

        // 模拟失败情况（注释掉，需要时可以启用）
        setTimeout(() => {
          this.currentStep = 3;
          this.submitResult.success = false;
          this.submitResult.message = "网络异常，请稍后重试";
          this.submitting = false;
        }, 2000);
      } catch (error) {
        console.error("提交失败:", error);
        this.$message.error("提交失败，请重试");
        this.submitting = false;
      }
    },

    // 表单验证
    validateForm() {
      return new Promise((resolve) => {
        this.$refs.passwordForm.validate((valid) => {
          resolve(valid);
        });
      });
    },

    // 确认操作
    handleConfirm() {
      this.handleClose();
    },

    // 重新修改
    handleRetry() {
      this.currentStep = 1;
      this.resetForm();
    },
  },
};
</script>

<style lang="scss">
@import "./index.scss";
</style>
