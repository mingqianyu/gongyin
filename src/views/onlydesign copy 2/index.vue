<template>
  <div class="payroll-permission-page">
    <div class="page-header">
      <div class="header-content">
        <div class="page-title">
          <div class="role-tag">超级管理员</div>
          <span class="title-text">电子工资单权限</span>
        </div>
        <div class="permission-switch">
          <span class="switch-label"
            >请根据实际情况选择是否要开启权限控制。关闭后重新开启将会按照上次配置立即生效</span
          ><el-switch
            v-model="permissionEnabled"
            @change="handlePermissionToggle"
            active-color="#ff4757"
            inactive-color="#ddd"
          ></el-switch
          ><span class="switch-status">{{
            permissionEnabled ? "已开启" : "已关闭"
          }}</span>
        </div>
      </div>
    </div>
    <div class="main-content">
      <div class="permission-section">
        <div class="section-header">
          <div class="red-bar"></div>
          <h3 class="section-title">权限范围</h3>
        </div>
        <div class="section-content">
          <div class="info-tip">
            <i class="info-icon">i</i
            ><span class="tip-text"
              >控制"电子工资单"功能中,可以"查看和发放"电子工资单的权限</span
            >
          </div>
          <div class="permission-options">
            <div class="option-group">
              <div class="inline-options">
                <div
                  class="radio-option"
                  :class="{
                    selected:
                      permissionScope.type === 'all_payslips' &&
                      permissionEnabled,
                    disabled: !permissionEnabled,
                  }"
                  @click="handleScopeOptionClick('all_payslips')"
                >
                  <span class="option-text">全部电子工资单</span>
                </div>
                <div
                  class="radio-option"
                  :class="{
                    selected:
                      permissionScope.type === 'current_role' &&
                      permissionEnabled,
                    disabled: !permissionEnabled,
                  }"
                  @click="handleScopeOptionClick('current_role')"
                >
                  <span class="option-text">当前角色创建</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="permission-section">
        <div class="section-header">
          <div class="red-bar"></div>
          <h3 class="section-title">发放范围</h3>
        </div>
        <div class="section-content">
          <div class="issuance-methods">
            <div class="method-text">
              <span class="method-label">上传工资单发放方式: </span
              >工资单中的员工必须与花名册中的信息完全一致
            </div>
            <div class="method-text">
              <span class="method-label">选择发薪批次发放方式: </span
              >根据薪酬组权限范围内的发薪批次进行工资单发放
            </div>
          </div>
        </div>
      </div>
      <div v-if="permissionEnabled" class="floating-buttons">
        <div @click="handleReset" class="reset-btn">重置</div>
        <div @click="handleSave" class="save-btn">保存并生效</div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: "PayrollPermission",
  data() {
    return {
      permissionEnabled: false,
      permissionScope: { type: "" },
      historyConfig: { permissionScope: null },
    };
  },
  methods: {
    handlePermissionToggle(value) {
      if (value) {
        if (this.historyConfig.permissionScope) {
          this.permissionScope = { ...this.historyConfig.permissionScope };
        } else {
          this.permissionScope = { type: "" };
        }
      } else {
        this.historyConfig.permissionScope = { ...this.permissionScope };
      }
    },
    handleScopeOptionClick(type) {
      if (!this.permissionEnabled) return;
      this.permissionScope.type = type;
    },
    handleReset() {
      this.permissionScope = { type: "" };
      this.historyConfig = { permissionScope: null };
      this.$message.success("重置成功");
    },
    handleSave() {
      if (!this.permissionScope.type) {
        this.$message.error("请配置【权限范围】");
        return;
      }
      this.historyConfig.permissionScope = { ...this.permissionScope };
      const saveData = {
        permissionEnabled: this.permissionEnabled,
        permissionScope: this.permissionScope,
        timestamp: new Date().toISOString(),
      };
      console.log("电子工资单权限配置数据:", saveData);
      this.$message.success("保存成功！电子工资单权限配置已生效。");
    },
  },
};
</script>
<style lang="scss" scoped>
@import "./index.scss";
</style>
