<template>
  <!--
    CommonDialog / TaxUpgradeNotice 组件使用说明 & 演示页
    页面结构（参考 select-tree-demo）：
      第一步 组件介绍
      第二步 组件参数介绍（Props / Events / Slots / Methods）
      第三步 使用方法（引入 / 最小示例）
      第四步 组件使用示例（可运行示例）
  -->
  <div class="demo-page">
    <!-- ===== 页头 ===== -->
    <div class="page-header">
      <div class="brand">
        <div class="brand-mark">DLG</div>
        <div class="brand-info">
          <h1>CommonDialog 通用弹窗组件 Demo</h1>
          <p class="desc">通用公共弹窗，参数对齐 el-dialog，统一样式（边框卡片 / 居中标题分隔线 / 工银红主题），可承载任意内容。配套业务弹窗 <code>TaxUpgradeNotice</code>（个税算税功能升级通告）。</p>
          <p class="desc">路由：<code>/dialog-demo</code>　|　演示页：<code>/login/dialog</code></p>
        </div>
      </div>
    </div>

    <!-- ===== 步骤导航（sticky） ===== -->
    <nav class="step-nav">
      <a
        v-for="(step, idx) in stepNav"
        :key="step.id"
        :href="'#' + step.id"
        class="step-nav-item"
      >
        <span class="step-no">{{ idx + 1 }}</span>
        <span class="step-label">{{ step.label }}</span>
      </a>
    </nav>

    <!-- ===================================================== -->
    <!-- 第一步：组件介绍                                       -->
    <!-- ===================================================== -->
    <section id="step-1" class="section">
      <h2 class="section-title"><span class="step-tag">第一步</span>组件介绍</h2>

      <h3 class="sub-title">1.1 功能定位</h3>
      <p class="para">
        <strong>CommonDialog</strong> 是基于 <code>el-dialog</code> 二次封装的通用公共弹窗组件，统一了项目内弹窗的视觉样式（标题居中带分隔线、底部按钮居中、确认按钮工银红主题）。调用方只需传入 props 或填充插槽即可，无需重复写样式。
      </p>
      <p class="para">
        <strong>TaxUpgradeNotice</strong> 是基于 CommonDialog 实现的业务弹窗（个税算税功能升级通告），内置升级文案与「下次不再提醒」逻辑，演示了如何用 CommonDialog 快速搭建业务弹窗。
      </p>

      <h3 class="sub-title">1.2 主要特性</h3>
      <ul class="feature-list">
        <li><strong>参数对齐 el-dialog</strong>：<code>visible</code> / <code>title</code> / <code>width</code> 等，支持 <code>:visible.sync</code></li>
        <li><strong>统一样式</strong>：边框卡片、标题居中 + 底部分隔线、底部按钮区居中</li>
        <li><strong>工银红主题</strong>：默认确认按钮为品牌红 <code>#c7000b</code></li>
        <li><strong>三个插槽</strong>：默认插槽（内容）、<code>footer</code>（底部）、<code>title</code>（标题）</li>
        <li><strong>事件齐全</strong>：<code>confirm</code> / <code>cancel</code> / <code>close</code> / <code>update:visible</code></li>
        <li><strong>业务弹窗示范</strong>：TaxUpgradeNotice 演示「下次不再提醒」+ localStorage 持久化</li>
      </ul>

      <h3 class="sub-title">1.3 文件结构</h3>
      <pre class="code-block">src/components/CommonDialog/index.vue       # 通用弹窗（el-dialog 封装）
src/components/TaxUpgradeNotice/index.vue   # 业务弹窗（个税算税升级通告）</pre>
    </section>

    <!-- ===================================================== -->
    <!-- 第二步：组件参数介绍                                   -->
    <!-- ===================================================== -->
    <section id="step-2" class="section">
      <h2 class="section-title"><span class="step-tag">第二步</span>组件参数介绍</h2>

      <h3 class="sub-title">2.1 CommonDialog · Props 参数</h3>
      <el-table :data="propsTable" border size="small" style="width:100%">
        <el-table-column prop="name" label="参数名" width="170" />
        <el-table-column prop="type" label="类型" width="90" />
        <el-table-column prop="default" label="默认值" width="120" />
        <el-table-column prop="desc" label="说明" />
      </el-table>

      <h3 class="sub-title">2.2 CommonDialog · Events 事件</h3>
      <el-table :data="eventsTable" border size="small" style="width:100%">
        <el-table-column prop="name" label="事件名" width="180" />
        <el-table-column prop="params" label="参数" width="160" />
        <el-table-column prop="desc" label="触发时机" />
      </el-table>

      <h3 class="sub-title">2.3 CommonDialog · Slots 插槽</h3>
      <el-table :data="slotsTable" border size="small" style="width:100%">
        <el-table-column prop="name" label="插槽名" width="180" />
        <el-table-column prop="desc" label="说明" />
      </el-table>

      <h3 class="sub-title">2.4 TaxUpgradeNotice · Props / Events / Methods</h3>
      <el-table :data="noticeTable" border size="small" style="width:100%">
        <el-table-column prop="kind" label="类别" width="100" />
        <el-table-column prop="name" label="名称" width="200" />
        <el-table-column prop="desc" label="说明" />
      </el-table>
    </section>

    <!-- ===================================================== -->
    <!-- 第三步：使用方法                                       -->
    <!-- ===================================================== -->
    <section id="step-3" class="section">
      <h2 class="section-title"><span class="step-tag">第三步</span>使用方法</h2>

      <h3 class="sub-title">3.1 引入组件</h3>
      <pre class="code-block">import CommonDialog from '@/components/CommonDialog/index.vue'

export default {
  components: { CommonDialog }
}</pre>

      <h3 class="sub-title">3.2 通用弹窗最小示例</h3>
      <pre class="code-block">&lt;template&gt;
  &lt;div&gt;
    &lt;el-button @click="visible = true"&gt;打开弹窗&lt;/el-button&gt;
    &lt;CommonDialog
      :visible.sync="visible"
      title="提示"
      @confirm="onConfirm"
    &gt;
      &lt;p&gt;这里是弹窗内容&lt;/p&gt;
    &lt;/CommonDialog&gt;
  &lt;/div&gt;
&lt;/template&gt;

&lt;script&gt;
import CommonDialog from '@/components/CommonDialog/index.vue'
export default {
  components: { CommonDialog },
  data() {
    return { visible: false }
  },
  methods: {
    onConfirm() {
      this.visible = false
    }
  }
}
&lt;/script&gt;</pre>

      <h3 class="sub-title">3.3 业务弹窗（进入菜单自动弹出）</h3>
      <p class="para">在页面 <code>mounted</code> 时调用 <code>checkAndShow()</code>，组件内部读取 localStorage 决定是否弹出（勾选「下次不再提醒」后不再弹）。</p>
      <pre class="code-block">&lt;TaxUpgradeNotice ref="notice" @confirm="onNoticeConfirm" /&gt;

// mounted 中
mounted() {
  this.$refs.notice.checkAndShow()
}</pre>

      <h3 class="sub-title">3.4 自定义底部按钮（footer 插槽）</h3>
      <pre class="code-block">&lt;CommonDialog :visible.sync="visible" title="自定义底部"&gt;
  内容...
  &lt;div slot="footer"&gt;
    &lt;el-button @click="visible = false"&gt;以后再说&lt;/el-button&gt;
    &lt;el-button type="primary" @click="onOk"&gt;立即处理&lt;/el-button&gt;
  &lt;/div&gt;
&lt;/CommonDialog&gt;</pre>
    </section>

    <!-- ===================================================== -->
    <!-- 第四步：组件使用示例                                   -->
    <!-- ===================================================== -->
    <section id="step-4" class="section">
      <h2 class="section-title"><span class="step-tag">第四步</span>组件使用示例</h2>

      <!-- 示例 1：基础用法 -->
      <div class="example">
        <h3 class="sub-title">示例 1：基础用法</h3>
        <p class="hint">默认只有一个确认按钮，标题居中带分隔线。</p>
        <el-button type="primary" size="small" @click="demo1.visible = true">打开基础弹窗</el-button>
        <pre class="code-block">{{ demo1.code }}</pre>
        <CommonDialog
          :visible.sync="demo1.visible"
          title="基础弹窗"
          @confirm="demo1.visible = false"
        >
          <p style="text-align:center;line-height:1.8;">这是一个最简单的通用弹窗，点击确认或右上角关闭。</p>
        </CommonDialog>
      </div>

      <!-- 示例 2：带取消按钮 + 自定义文案 -->
      <div class="example">
        <h3 class="sub-title">示例 2：带取消按钮 + 自定义按钮文案</h3>
        <p class="hint">通过 <code>show-cancel</code>、<code>confirm-text</code>、<code>cancel-text</code> 控制底部按钮。</p>
        <el-button size="small" @click="demo2.visible = true">打开双按钮弹窗</el-button>
        <pre class="code-block">{{ demo2.code }}</pre>
        <CommonDialog
          :visible.sync="demo2.visible"
          title="操作确认"
          show-cancel
          confirm-text="确定删除"
          cancel-text="我再想想"
          @confirm="onDemo2Confirm"
          @cancel="demo2.visible = false"
        >
          <p style="text-align:center;line-height:1.8;">确定要执行该操作吗？此操作不可恢复。</p>
        </CommonDialog>
      </div>

      <!-- 示例 3：footer 插槽自定义 -->
      <div class="example">
        <h3 class="sub-title">示例 3：footer 插槽自定义底部</h3>
        <p class="hint">用 <code>slot="footer"</code> 完全接管底部区域，自由放置任意内容。</p>
        <el-button type="warning" size="small" @click="demo3.visible = true">打开自定义底部</el-button>
        <pre class="code-block">{{ demo3.code }}</pre>
        <CommonDialog
          :visible.sync="demo3.visible"
          title="自定义底部"
          width="480px"
        >
          <p style="text-align:center;line-height:1.8;">底部由 footer 插槽自定义。</p>
          <div slot="footer" style="display:flex;justify-content:center;gap:12px;">
            <el-button size="small" @click="demo3.visible = false">以后再说</el-button>
            <el-button type="primary" size="small" @click="onDemo3Ok">立即处理</el-button>
          </div>
        </CommonDialog>
      </div>

      <!-- 示例 4：业务弹窗 个税算税升级通告 -->
      <div class="example">
        <h3 class="sub-title">示例 4：业务弹窗 - 个税算税功能升级通告</h3>
        <p class="hint">
          模拟进入菜单按 localStorage 决定是否弹出；勾选「下次不再提醒」并确认后不再弹出。当前标记状态：
          <strong :class="dismissed ? 'flag-on' : 'flag-off'">{{ dismissed ? '已勾选（不弹出）' : '未勾选（会弹出）' }}</strong>
        </p>
        <div class="btn-group">
          <el-button type="danger" size="small" @click="simulateEnter">模拟进入菜单</el-button>
          <el-button size="small" @click="forceShow">强制弹出</el-button>
          <el-button type="info" plain size="small" @click="clearFlag">清除标记</el-button>
        </div>
        <pre class="code-block">{{ demo4.code }}</pre>
      </div>

      <!-- 示例 5：自定义底部按钮调用父级方法 -->
      <div class="example">
        <h3 class="sub-title">示例 5：自定义底部按钮 → 调用父级方法</h3>
        <p class="hint">
          通过 <code>buttons</code> 配置底部按钮，点击触发 <code>command</code> 事件，父级监听后按 command 标识调用自身方法（如点「去申报」调父级 <code>getList</code>）。
        </p>
        <el-button type="primary" size="small" @click="demo5.visible = true">打开「去申报」弹窗</el-button>
        <pre class="code-block">{{ demo5.code }}</pre>
        <p v-if="demo5.log" class="hint">最近一次调用：<strong class="flag-on">{{ demo5.log }}</strong></p>
        <CommonDialog
          :visible.sync="demo5.visible"
          title="个税申报提醒"
          width="480px"
          :buttons="demo5.buttons"
          @command="handleDemo5Command"
        >
          <p style="text-align:center;line-height:1.8;">本月存在待申报的算税批次，是否前往申报？</p>
        </CommonDialog>
      </div>
    </section>

    <!-- 业务弹窗实例 -->
    <TaxUpgradeNotice
      ref="notice"
      @confirm="handleNoticeConfirm"
    />
  </div>
</template>

<script>
import CommonDialog from '@/components/CommonDialog/index.vue'
import TaxUpgradeNotice from '@/components/TaxUpgradeNotice/index.vue'

const NOTICE_KEY = 'tax_upgrade_notice_dismissed'

export default {
  name: 'DialogDemo',
  components: { CommonDialog, TaxUpgradeNotice },
  data() {
    return {
      // ===== 步骤导航锚点 =====
      stepNav: [
        { id: 'step-1', label: '组件介绍' },
        { id: 'step-2', label: '组件参数介绍' },
        { id: 'step-3', label: '使用方法' },
        { id: 'step-4', label: '组件使用示例' }
      ],

      // ===== 文档表格数据 =====
      propsTable: [
        { name: 'visible', type: 'Boolean', default: 'false', desc: '弹窗显隐，支持 .sync 修饰符' },
        { name: 'title', type: 'String', default: "''", desc: '标题文本，可用 title 插槽覆盖' },
        { name: 'width', type: 'String', default: "'560px'", desc: '弹窗宽度' },
        { name: 'closeOnClickModal', type: 'Boolean', default: 'false', desc: '点击遮罩是否关闭' },
        { name: 'showClose', type: 'Boolean', default: 'true', desc: '是否显示右上角关闭按钮' },
        { name: 'appendToBody', type: 'Boolean', default: 'true', desc: '是否将弹窗插入 body' },
        { name: 'showFooter', type: 'Boolean', default: 'true', desc: '是否显示底部区域' },
        { name: 'confirmText', type: 'String', default: "'确认'", desc: '确认按钮文案' },
        { name: 'showCancel', type: 'Boolean', default: 'false', desc: '是否显示取消按钮' },
        { name: 'cancelText', type: 'String', default: "'取消'", desc: '取消按钮文案' },
        { name: 'buttons', type: 'Array', default: '[]', desc: '自定义底部按钮组，点击触发 command 事件回调父级方法' }
      ],
      eventsTable: [
        { name: 'update:visible', params: '(Boolean)', desc: '弹窗关闭时（配合 .sync）' },
        { name: 'confirm', params: '—', desc: '点击确认按钮时' },
        { name: 'cancel', params: '—', desc: '点击取消按钮时' },
        { name: 'command', params: '(command, btn)', desc: '点击 buttons 自定义按钮时，回传 command 标识与按钮配置' },
        { name: 'close', params: '—', desc: '点击 X / 遮罩 / ESC 关闭时' }
      ],
      slotsTable: [
        { name: 'default', desc: '弹窗主体内容' },
        { name: 'footer', desc: '底部区域，覆盖默认「取消/确认」按钮' },
        { name: 'title', desc: '标题区域，覆盖默认 title 文本' }
      ],
      noticeTable: [
        { kind: 'Prop', name: 'storageKey', desc: "localStorage key，默认 'tax_upgrade_notice_dismissed'" },
        { kind: 'Event', name: 'confirm', desc: '点击确认时触发，回参 { dontRemind: Boolean }' },
        { kind: 'Method', name: 'checkAndShow()', desc: '按 localStorage 标记决定是否弹出（进入菜单时调用）' },
        { kind: 'Method', name: 'forceShow()', desc: '强制弹出，忽略 localStorage 标记' }
      ],

      // ===== 当前标记状态（演示展示） =====
      dismissed: false,

      // ===== 各示例状态 =====
      demo1: {
        visible: false,
        code: `<CommonDialog
  :visible.sync="visible"
  title="基础弹窗"
  @confirm="visible = false"
>
  <p>这是一个最简单的通用弹窗</p>
</CommonDialog>`
      },
      demo2: {
        visible: false,
        code: `<CommonDialog
  :visible.sync="visible"
  title="操作确认"
  show-cancel
  confirm-text="确定删除"
  cancel-text="我再想想"
  @confirm="onConfirm"
  @cancel="visible = false"
>
  <p>确定要执行该操作吗？</p>
</CommonDialog>`
      },
      demo3: {
        visible: false,
        code: `<CommonDialog :visible.sync="visible" title="自定义底部">
  <p>底部由 footer 插槽自定义。</p>
  <div slot="footer">
    <el-button @click="visible = false">以后再说</el-button>
    <el-button type="primary" @click="onOk">立即处理</el-button>
  </div>
</CommonDialog>`
      },
      demo4: {
        code: `<TaxUpgradeNotice ref="notice" @confirm="onConfirm" />

// 进入菜单时
mounted() {
  this.$refs.notice.checkAndShow()
}`
      },
      demo5: {
        visible: false,
        log: '',
        // 自定义底部按钮：command 标识对应父级方法分发
        buttons: [
          { text: '取消', command: 'cancel', closeOnClick: true },
          { text: '去申报', command: 'declare', type: 'primary', brand: true }
        ],
        code: `<CommonDialog
  :visible.sync="visible"
  title="个税申报提醒"
  :buttons="buttons"
  @command="handleCommand"
>
  <p>本月存在待申报的算税批次，是否前往申报？</p>
</CommonDialog>

// data
buttons: [
  { text: '取消', command: 'cancel', closeOnClick: true },
  { text: '去申报', command: 'declare', type: 'primary', brand: true }
]

// methods
handleCommand(command) {
  if (command === 'declare') {
    this.visible = false
    this.getList()   // 调用父级自身方法
  }
}`
      }
    }
  },
  mounted() {
    this.refreshFlag()
  },
  methods: {
    /** 示例 2 确认 */
    onDemo2Confirm() {
      this.demo2.visible = false
      this.$message.success('已确认删除')
    },
    /** 示例 3 确认 */
    onDemo3Ok() {
      this.demo3.visible = false
      this.$message.success('已立即处理')
    },
    /**
     * 示例 5：自定义按钮 command 事件分发，模拟点「去申报」调父级 getList
     * @param {String} command 按钮标识
     */
    handleDemo5Command(command) {
      if (command === 'declare') {
        this.demo5.visible = false
        this.getList()
      }
    },
    /** 父级自身方法：被弹窗「去申报」按钮调用 */
    getList() {
      this.demo5.log = '已调用父级 getList()，开始拉取申报列表…'
      this.$message.success('点击「去申报」→ 已调用父级 getList()')
    },
    /** 模拟进入菜单：按标记决定弹出 */
    simulateEnter() {
      this.$refs.notice.checkAndShow()
    },
    /** 强制弹出 */
    forceShow() {
      this.$refs.notice.forceShow()
    },
    /** 清除标记 */
    clearFlag() {
      localStorage.removeItem(NOTICE_KEY)
      this.refreshFlag()
      this.$message.success('已清除标记，下次进入将重新弹出')
    },
    /** 同步标记状态 */
    refreshFlag() {
      this.dismissed = localStorage.getItem(NOTICE_KEY) === 'true'
    },
    handleNoticeConfirm({ dontRemind }) {
      this.refreshFlag()
      this.$message.success(dontRemind ? '已确认，下次不再提醒' : '已确认')
    }
  }
}
</script>

<style lang="less" scoped>
.demo-page {
  padding: 24px 32px 60px;
  max-width: 1200px;
  margin: 0 auto;
  background: #fafbfc;
  min-height: 100vh;
}
.page-header {
  padding: 24px;
  border-radius: 8px;
  margin-bottom: 16px;
  background: linear-gradient(135deg, #c7000b 0%, #ff5566 100%);
  color: #fff;
  box-shadow: 0 4px 16px rgba(199, 0, 11, 0.18);
  .brand {
    display: flex;
    align-items: center;
    gap: 18px;
  }
  .brand-mark {
    flex-shrink: 0;
    width: 56px;
    height: 56px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.18);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 16px;
    letter-spacing: 1px;
  }
  .brand-info { flex: 1; min-width: 0; }
  h1 {
    margin: 0 0 6px;
    font-size: 22px;
    color: #fff;
    font-weight: 600;
  }
  .desc {
    margin: 4px 0;
    font-size: 13px;
    color: rgba(255, 255, 255, 0.92);
    code {
      background: rgba(255, 255, 255, 0.2);
      padding: 2px 6px;
      border-radius: 3px;
      font-family: Menlo, Consolas, monospace;
      color: #fff;
      font-size: 12px;
    }
  }
}
.step-nav {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  gap: 8px;
  padding: 10px 16px;
  margin-bottom: 16px;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(8px);
  border: 1px solid #e5e8ed;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  .step-nav-item {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    border-radius: 20px;
    background: #f4f6f8;
    color: #444956;
    text-decoration: none;
    font-size: 13px;
    transition: all 0.2s;
    &:hover {
      background: #fde7ea;
      color: #c7000b;
      transform: translateY(-1px);
    }
  }
  .step-no {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #c7000b;
    color: #fff;
    font-size: 12px;
    font-weight: 600;
  }
}
.section {
  background: #fff;
  border: 1px solid #e5e8ed;
  border-radius: 6px;
  padding: 20px 24px;
  margin-bottom: 20px;
}
.section-title {
  display: flex;
  align-items: center;
  margin: 0 0 16px;
  font-size: 18px;
  color: #1f2329;
  border-left: 4px solid #c7000b;
  padding-left: 10px;
  line-height: 1.4;
  .step-tag {
    display: inline-block;
    background: #c7000b;
    color: #fff;
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 3px;
    margin-right: 10px;
  }
}
.sub-title {
  margin: 18px 0 8px;
  font-size: 14px;
  color: #1f2329;
  font-weight: 600;
}
.para {
  margin: 8px 0;
  font-size: 13px;
  color: #444;
  line-height: 1.7;
  code {
    background: #f4f6f8;
    padding: 2px 6px;
    border-radius: 3px;
    font-family: Menlo, Consolas, monospace;
    color: #c7254e;
    font-size: 12px;
  }
}
.feature-list {
  margin: 8px 0 12px;
  padding-left: 22px;
  li {
    line-height: 1.9;
    font-size: 13px;
    color: #444;
    code {
      background: #f4f6f8;
      padding: 1px 6px;
      border-radius: 3px;
      font-family: Menlo, Consolas, monospace;
      color: #c7254e;
      font-size: 12px;
    }
  }
}
.example {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px dashed #e5e8ed;
  &:first-child {
    margin-top: 0;
    padding-top: 0;
    border-top: none;
  }
}
.hint {
  margin: 6px 0 12px;
  color: #666;
  font-size: 13px;
  code {
    background: #f4f6f8;
    padding: 1px 6px;
    border-radius: 3px;
    font-family: Menlo, Consolas, monospace;
    color: #c7254e;
    font-size: 12px;
  }
  .flag-on { color: #67c23a; }
  .flag-off { color: #e6a23c; }
}
.btn-group {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 4px;
}
.code-block {
  background: #2d2d2d;
  color: #f8f8f2;
  padding: 14px 16px;
  border-radius: 4px;
  font-family: Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  overflow-x: auto;
  margin: 12px 0;
  white-space: pre;
}
</style>
