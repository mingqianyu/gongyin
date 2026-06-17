<template>
  <div class="login-layout">
    <!-- 顶部导航栏 -->
    <div class="nav-header">
      <div class="nav-title">组件演示</div>
      <div class="nav-menu">
        <router-link
          v-for="item in navList"
          :key="item.path"
          :to="item.path"
          class="nav-item"
          active-class="nav-item--active"
        >
          {{ item.label }}
        </router-link>
      </div>
    </div>

    <!-- 内容展示区 -->
    <div class="content-area">
      <router-view />
    </div>
  </div>
</template>

<script>
export default {
  name: "Login",
  data() {
    return {
      navList: [
        { path: "/login/demo", label: "演示组件" },
        { path: "/login/dispute", label: "争议诉讼" },
        { path: "/login/inquiry", label: "个税询证" },
        { path: "/login/permission", label: "个税权限" },
        { path: "/login/dialog", label: "全局弹窗" },
      ],
    };
  },
};
</script>

<style lang="scss" scoped>
.login-layout {
  min-height: 100vh;
  background-color: #f5f7fa;
  display: flex;
  flex-direction: column;
}

.nav-header {
  display: flex;
  align-items: center;
  height: 56px;
  padding: 0 24px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
  position: sticky;
  top: 0;
  z-index: 100;

  .nav-title {
    font-size: 18px;
    font-weight: 600;
    color: #303133;
    margin-right: 40px;
    white-space: nowrap;
  }

  .nav-menu {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .nav-item {
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 14px;
    color: #606266;
    text-decoration: none;
    transition: all 0.2s;

    &:hover {
      color: #409eff;
      background: #ecf5ff;
    }

    &--active {
      color: #409eff;
      background: #ecf5ff;
      font-weight: 500;
    }
  }
}

.content-area {
  flex: 1;
  padding: 20px;
}
</style>
