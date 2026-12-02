<template>
  <div class="time-picker-page">
    <h2>时间选择器示例</h2>

    <!-- 时间选择器组件 -->
    <div class="time-picker-container">
      <el-time-picker
        v-model="value1"
        :picker-options="pickerOptions"
        placeholder="请选择23:00-01:00时间段"
        format="HH:mm:ss"
        value-format="HH:mm:ss"
        @change="handleTimeChange"
      >
      </el-time-picker>
    </div>

    <!-- 显示选中的时间 -->
    <div class="selected-time" v-if="value1">
      <p>选中的时间: {{ value1 }}</p>
    </div>
  </div>
</template>

<script>
export default {
  name: "TimePickerPage",
  data() {
    return {
      value1: null,
      pickerOptions: {
        selectableRange: "23:00:00 - 01:00:00",
        disabledHours: () => {
          // 禁用除23点和0点之外的所有小时
          const hours = [];
          for (let i = 0; i < 24; i++) {
            if (i !== 23 && i !== 0) {
              hours.push(i);
            }
          }
          return hours;
        },
        disabledMinutes: (hour) => {
          // 根据小时禁用分钟
          if (hour === 23) {
            // 23点只能选择00-59分钟
            return [];
          } else if (hour === 0) {
            // 0点只能选择00-59分钟
            return [];
          }
          return [];
        },
        disabledSeconds: (hour, minute) => {
          // 根据小时和分钟禁用秒
          if (hour === 23 || hour === 0) {
            // 23点和0点可以选择所有秒
            return [];
          }
          return [];
        },
      },
    };
  },
  methods: {
    // 处理时间变化
    handleTimeChange(value) {
      if (value) {
        const time = new Date("2000-01-01 " + value);
        const hours = time.getHours();

        // 验证时间是否在允许范围内
        if (hours === 23 || hours === 0) {
          this.value1 = value;
          console.log("选择的时间:", value);
        } else {
          this.$message.warning("只能选择23:00-01:00时间段");
          this.value1 = null;
        }
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.time-picker-page {
  padding: 20px;

  h2 {
    color: #303133;
    margin-bottom: 20px;
  }

  .time-picker-container {
    margin-bottom: 20px;

    .el-time-picker {
      width: 200px;
    }
  }

  .selected-time {
    padding: 10px;
    background-color: #f5f7fa;
    border-radius: 4px;
    border: 1px solid #e4e7ed;

    p {
      margin: 0;
      color: #606266;
    }
  }
}
</style>
