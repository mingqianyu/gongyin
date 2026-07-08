# 右侧已选列表 · 虚拟滚动实现原理

> 学习文档。讲清 `SelectTreePanel/PanelBody.vue` 右侧「已选人员列表」虚拟滚动的核心思想、代码与推导。
> 涉及：模板（3 层 DOM）、7 个 computed、2 个视口方法、1 个 watch、若干样式。

---

## 一、为什么需要虚拟滚动

右侧已选人员可能有几千上万条。如果用普通 `v-for` 全量渲染：

- 1 万条 = 1 万个 DOM 卡片节点，浏览器 layout/paint 直接卡死
- 但**屏幕一次只能看到十几张卡片**，渲染那 9980 张看不见的纯属浪费

**核心思想一句话**：
> 不管数据有多少条，**只渲染"可视区域内的那几行"卡片**；用一个空的占位层把滚动条撑到"假装所有数据都在"的高度，滚动时动态换掉可见的那批卡片。

---

## 二、三层 DOM 结构（理解的地基）

```
.selected-list           ← ① 滚动容器（固定高度，overflow 滚动，监听 @scroll）
  └ .virtual-placeholder  ← ② 占位层（height = 全部数据的真实总高，负责撑出滚动条）
      └ .virtual-slice    ← ③ 切片层（absolute + translateY 定位，只装可见的那几行卡片）
          └ .selected-item × N  ← 真正渲染的卡片（N 只有十几个）
```

对应模板（简化）：

```vue
<div ref="selectedList" class="selected-list" :class="{ 'is-virtual': useVirtualScroll }" @scroll="onScroll">
  <!-- 虚拟滚动模式 -->
  <div v-if="useVirtualScroll" class="virtual-placeholder" :style="{ height: totalHeight + 'px' }">
    <div class="virtual-slice" :style="{ transform: 'translateY(' + visibleOffset + 'px)' }">
      <div v-for="item in visibleItems" :key="item.id" class="selected-item"> ... </div>
    </div>
  </div>
  <!-- 普通模式（数据少时）走 v-else 全量渲染 -->
  <template v-else>
    <div v-for="item in filteredSelectedItems" :key="item.id" class="selected-item"> ... </div>
  </template>
</div>
```

**三层各自的职责**：

| 层 | 职责 | 关键属性 |
|----|------|---------|
| ① 容器 `.selected-list` | 固定可视高度、产生滚动、上报 scrollTop | `overflow`、`@scroll` |
| ② 占位 `.virtual-placeholder` | 用**真实总高**撑出正确长度的滚动条（骗浏览器"数据都在"） | `height = totalHeight` |
| ③ 切片 `.virtual-slice` | 只放可见行卡片，`translateY` 把它推到正确滚动位置 | `transform: translateY(visibleOffset)` |

> 关键：② 决定"滚动条多长"，③ 决定"这几张卡片画在哪、画哪几张"。二者配合，视觉上就和全量渲染一模一样。

---

## 三、几个固定前提（常量）

这套实现基于**卡片等宽等高、按行排列**，几个魔数写死在代码里：

- **行高 = 40px**（卡片 32px + 行间 gap 8px）
- **卡片单宽 ≈ 110px**（含 gap，用于算一行放几张）
- **buffer = 2 行**（可视区上下各多渲染 2 行，防快速滚动白屏）
- **启用阈值 = `virtualScrollThreshold`（默认 100）**

理解后面公式时，记住"行高恒为 40"就不会晕。

---

## 四、状态与视口测量

### 4.1 响应式状态（data）

```javascript
scrollTop: 0,        // 当前滚动距离（@scroll 更新）
viewportHeight: 0,   // 容器可视高度（测量得到）
containerWidth: 0,   // 容器可视宽度（测量得到，用于算每行卡片数）
```

### 4.2 测量视口 `measureViewport`

```javascript
measureViewport() {
  const el = this.$refs.selectedList;
  if (!el) return;
  this.viewportHeight = el.clientHeight;   // 不含滚动条、含 padding，正好当视口高
  this.containerWidth = el.clientWidth;
}
```

**在 4 个时机被调用**（都要覆盖，否则尺寸算错）：

1. `mounted` 后（嵌入式模式容器已就绪）
2. `initPanel` 末尾 `$nextTick`（Dialog 打开时容器才有真实尺寸）
3. `useVirtualScroll` 由 false→true 时（watch，DOM 结构变了要重测）
4. `window resize` 时（容器宽高变化要重算每行卡片数）

```javascript
mounted() {
  this.$nextTick(() => this.measureViewport());
  window.addEventListener("resize", this.measureViewport);
},
watch: {
  useVirtualScroll(enabled) {
    if (enabled) this.$nextTick(() => this.measureViewport());
  },
},
```

> **为什么必须 `$nextTick`**：Dialog 刚打开或刚切到虚拟滚动时，DOM 还没渲染出真实尺寸，直接测会拿到 0。等下一帧再测才准。

### 4.3 滚动监听 `onScroll`

```javascript
onScroll(e) {
  this.scrollTop = e.target.scrollTop;   // 唯一驱动源：滚动位置一变，下面所有 computed 重算
}
```

**整个虚拟滚动的"引擎"就是它**：`scrollTop` 一变 → 触发 `visibleRowStart/End` 重算 → `visibleItems` 换一批卡片 → `visibleOffset` 挪动切片层。

---

## 五、计算属性推导（核心中的核心）

一共 7 个 computed，按依赖顺序串起来就是完整算法。

### ① `useVirtualScroll` —— 开关

```javascript
useVirtualScroll() {
  return this.selectType === "person" &&
    this.filteredSelectedItems.length >= this.virtualScrollThreshold;
}
```

- 只有「选人员模式」+「(筛选后)条数 ≥ 阈值」才开虚拟滚动；否则走普通 `v-else` 全量渲染
- 用 `filteredSelectedItems`（筛选后）判断，保证右侧搜索后仍正确开关

### ② `itemsPerRow` —— 一行能放几张卡片

```javascript
itemsPerRow() {
  if (this.containerWidth <= 0) return 1;                    // 兜底防除零
  return Math.max(1, Math.floor((this.containerWidth - 20) / 110));
}
```

- 容器宽减去左右 padding 20px，除以单卡片宽 110px，向下取整
- 这是"多列布局"的关键：右侧卡片是一行排好几个，不是一行一个

### ③ `rowCount` —— 总共多少行

```javascript
rowCount() {
  return Math.ceil(this.filteredSelectedItems.length / this.itemsPerRow);
}
```

- 总条数 ÷ 每行数量，向上取整。例：1000 条 ÷ 每行 5 = 200 行

### ④ `totalHeight` —— 占位层总高（撑滚动条）

```javascript
totalHeight() {
  return this.rowCount * 40;   // 行数 × 行高40
}
```

- **这就是 ② 占位层的 `height`**。200 行 × 40 = 8000px
- 浏览器据此认为"内容有 8000px 高"，滚动条长度就对了 —— 哪怕实际只画了十几张卡片

### ⑤⑥ `visibleRowStart` / `visibleRowEnd` —— 该渲染哪几行

```javascript
visibleRowStart() {
  return Math.max(0, Math.floor(this.scrollTop / 40) - 2);   // -2 是上方 buffer
}
visibleRowEnd() {
  return Math.min(this.rowCount, Math.ceil((this.scrollTop + this.viewportHeight) / 40) + 2);  // +2 下方 buffer
}
```

推导（假设 scrollTop=800，viewportHeight=400）：

- 顶部露出的行 = `800 / 40 = 第20行`，减 2 buffer → 从**第18行**开始画
- 底部到 = `(800+400) / 40 = 第30行`，加 2 buffer → 画到**第32行**
- `Math.max(0, ...)` / `Math.min(rowCount, ...)` 是边界保护，别越界

> **buffer 为什么要**：快速滚动时，若只画正好可见的行，边缘会瞬间白屏。上下各多画 2 行提前备好，滚动时无缝衔接。

### ⑦ `visibleItems` —— 真正丢给 v-for 的那批数据

```javascript
visibleItems() {
  if (!this.useVirtualScroll) return this.filteredSelectedItems;   // 没开虚拟滚动就返回全部
  const start = this.visibleRowStart * this.itemsPerRow;           // 行 → 转成数据下标
  const end = this.visibleRowEnd * this.itemsPerRow;
  return this.filteredSelectedItems.slice(start, end);             // 只切这一段
}
```

- 把"可见行区间"换算成"数据数组的下标区间"，`slice` 出来
- **模板 `v-for="item in visibleItems"` 只循环这十几~几十条**，这就是性能的根本来源

### ⑧ `visibleOffset` —— 切片层往下推多少

```javascript
visibleOffset() {
  return this.visibleRowStart * 40;   // 从第18行开始 → 推 18×40=720px
}
```

- **这就是 ③ 切片层的 `translateY`**
- 切片层本身很矮（只装十几张卡片），但要"看起来在第18行的位置"，就用 translateY 把它整体下移 720px
- 配合占位层的 8000px 总高，滚动条滚到哪，切片就被推到哪，卡片正好落在视口里

---

## 六、把它们串成一次完整滚动

用户滚动鼠标 →

```
1. onScroll 触发 → this.scrollTop = 新值（如 800）
2. Vue 侦测 scrollTop 变化，重算依赖它的 computed：
     visibleRowStart = 18,  visibleRowEnd = 32
     visibleItems    = filteredSelectedItems.slice(18×5, 32×5)  // 换出一批新卡片
     visibleOffset   = 18 × 40 = 720
3. 模板更新：
     .virtual-slice 的 translateY(720px)  → 切片层挪到第18行位置
     v-for 重新渲染这 (32-18)×5 ≈ 70 张卡片
4. .virtual-placeholder 高度 totalHeight 不变（8000px），滚动条长度稳定
```

**视觉结果**：和全量渲染 1 万张卡片完全一样，但实际 DOM 里始终只有约 70 张卡片。

---

## 七、关键样式（配合定位）

```less
.selected-list {
  flex: 1;
  overflow-y: auto;        // 产生滚动
  display: flex; flex-wrap: wrap; gap: 8px;   // 普通模式：flex 多列布局
  &.is-virtual {
    display: block;        // 虚拟模式：退化为块级，排版交给内部 slice 层
    position: relative;    // 作为 absolute 切片层的定位基准
  }
}
.virtual-placeholder {
  position: relative;      // 撑高度；内部 absolute 切片以它为基准
  width: 100%;
}
.virtual-slice {
  position: absolute;      // 脱离文档流，用 translateY 自由定位
  top: 0; left: 0; right: 0;
  display: flex; flex-wrap: wrap; gap: 8px;   // 复刻普通模式的多列排版，行高与 40 对齐
}
```

- 普通模式：`.selected-list` 自己 flex 排卡片
- 虚拟模式：`.selected-list` 变 `block` + `relative`，排版下放给 `.virtual-slice`，后者用 `absolute + translateY` 挂在占位层上任意滚动位置

---

## 八、和右侧筛选的联动（易漏点）

虚拟滚动所有计算都基于 **`filteredSelectedItems`（筛选后）** 而非 `selectedItems`（全部）：

- `useVirtualScroll`、`rowCount`、`visibleItems` 全用筛选后数组
- 好处：右侧搜索"张"后只剩 30 条 → 低于阈值自动切回普通渲染；仍有 500 条 → 虚拟滚动继续对这 500 条生效
- 这也是为什么 `filteredSelectedItems` 变化后布局能正确重算

---

## 九、一句话总结 & 记忆图

> **占位层用真实总高骗出滚动条，切片层只画可见的几行、用 translateY 贴到正确位置；scrollTop 是唯一引擎，一变全链路 computed 重算。**

```
数据量 N（很大）
   │  totalHeight = 行数×40   →  ② 占位层撑出真滚动条
   │
scrollTop（滚动位置）——唯一变量
   │  → visibleRowStart/End（±2 buffer）
   │       → visibleItems  = slice(可见段)   →  ③ 只 v-for 这几十条
   │       → visibleOffset = 起始行×40        →  ③ translateY 贴位置
   ▼
视觉 = 全量渲染，DOM = 只有几十张卡片
```

---

## 十、可调参数与扩展

| 想改什么 | 改哪 |
|---------|------|
| 何时启用虚拟滚动 | prop `virtualScrollThreshold`（默认 100） |
| 行高 | 代码里的魔数 `40`（多处：totalHeight/visibleRowStart 等，需同步改样式卡片高） |
| 每行卡片宽度基准 | `itemsPerRow` 里的 `110` |
| buffer 行数 | `visibleRowStart/End` 里的 `2` |

> 注意：行高 40 是"卡片32 + gap8"的硬编码，若改卡片尺寸，公式里的 40 和样式要一起改，否则定位错位。
