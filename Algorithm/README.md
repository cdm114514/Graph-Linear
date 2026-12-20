# Graph Linear · 图同构演示

[中文主页](https://xuda-ye-math.github.io/Graph-Linear/index-zh.html) · [在线演示](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh) · [English demo](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=en)

用现代浏览器直接打开 [index.html](index.html)，点击 **开始演示**。计算和绘图在本机完成，不需要启动服务器或安装依赖。右上角可以在中文和英文之间切换，点击左上角的 Graph Linear 返回相应语言的项目主页。论文链接指向相邻的 [Paper/main.pdf](../Paper/main.pdf)。

分享指定图对时，可以在网址中用 `lang=en` 或 `lang=zh` 选择语言，用 `example` 选择示例。例如[五边形与五角星](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh&example=pentagon)、[保度换边](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh&example=switched)、[种子传播](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh&example=seeds)和[三正则图](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh&example=regular)。省略 `example` 时默认打开随机重标号。

## 第一次体验

- **随机重标号**。打开页面即可看到一个固定的 14 点图对。观看剥叶、压缩路径和恢复编号。到达结论后，H 移到与 G 对应的位置。点选任一顶点核对两边的邻居，取消“对齐布局”可回到最初的位置。
- **[按固定图取边](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh&example=template)**。固定一个十点环 $F$。每条环边以概率 $0.85$ 取入 $G$，其余点对以概率 $0.15$ 取入。起始画面用实线和虚线分别标出这两类已取到的边。点击“固定 F”查看环和期望边数，再抽一次，对照两次结果。
- **五边形与五角星**。在“示例图对”中选取。两张图的边集没有交集。观察如何通过重标号将它们完全重合。
- **保度换边**。一条六点路径经过换边后，度数分布保持不变。逐层剥叶，观察为什么只有一边留下了三角形。
- **同度数的两张正则图**。两个图都连通且三正则。试选顶点的画面展示了精确搜索的一个实际分支。两边试选的点未必对应，不能据此判定。最终比较完整规范边表，红色实线和虚线标记同一对规范编号在两边的差异。
- **种子与消息传播** 和 **选色与单点传播** 使用相同的 17 点图对。在下拉菜单中切换路线可以保留图和布局。另有 **从稠密图转向补图** 和 **森林、环与孤立点** 两组示例。

## 自己构造图

左侧设置 `n` 和 `p` 后点“重新抽取”，也可以直接点“抽取并演示”。网页支持 `1 ≤ n ≤ 64`、`0 ≤ p ≤ 1`。修改参数只对下次抽样生效。点击 G 旁的“取边模型”选择分布。两种模型都对每个无序点对独立取边。

- **统一概率** $\mathcal G(n,p)$。每个点对都以概率 $p$ 取为边。默认使用这一模型。
- **按固定图取边** $\mathcal G_F(p)$。$F$ 中相邻的点对以概率 $p$ 取为边，其余点对以概率 $1-p$ 取为边。可以粘贴 $F$ 的边表，也可以用当前的 $G$、环或完全图。顶点数由 $F$ 决定。重抽 $G$ 时保留 $F$，手工编辑 $G$ 后回到统一概率。

试取 $p=1$ 和 $p=0$，分别得到 $F$ 和它的补图。选完全图时，$\mathcal G_{K_n}(p)=\mathcal G(n,p)$。[定理 1 和 2](../Paper/main.pdf#page=2) 的时间界有不同的适用范围。齐次模型覆盖所有 $p$，一般固定图的结论要求 $D/n\le p\le 1-D/n$。论文还允许每个点对在该区间内使用各自的概率。

右侧可以选择以下方式。切换方式会立即构造 H。单独点“重建 H”保留 G。重抽 G 时会按当前方式更新 H，手动输入的 H 会保留。

| 方式 | 构造 |
| --- | --- |
| 随机重标号 | 随机置换 G 的顶点编号 |
| 独立随机图 | 独立抽取相同顶点数的 H，边概率可以单独设置 |
| 同边数重抽 | 在相同顶点数和边数的简单图中均匀抽取 |
| 保度换边 | 在四个不同顶点之间用两条新边替换两条原有边，仍可能同构 |
| 增删一条边 | 随机选一个无序点对，已有边就删除，否则添加 |
| G 的补图 | 取 G 缺少的全部边 |
| 自定义边表 | 编辑一边，保留另一边。允许输入不同阶的图 |

若无法换边或增删一条边，页面保留原图并给出提示。铅笔按钮支持粘贴和下载与 [Julia 原型](../Codes/README.md) 一致的简单无向图边表。首行写 `n` 或 `n m`，随后每行一条边，顶点从 0 开始编号。例如，下面是一条四点路径。

```text
4 3
0 1
1 2
2 3
```

默认 1× 每步约 1.3 秒，可以在 0.5× 至 4× 之间调整。顶点对齐和消息动画随倍速变化。空格播放或暂停，左右键单步，Home 回到开头，End 跳到结论。

拖动顶点仅改变位置。点击顶点固定查看，点击空白解除。键盘聚焦图中的顶点后，用上下键切换顶点，Enter 选中。Esc 关闭对话框、退出放大或清除选择。手机上可按每张图右上角的放大按钮。

## 算法与边界

[论文的时间界](../Paper/main.pdf#page=2)采用确定性 **word RAM** 模型，每个字有 $O(\log(n+2))$ 比特。例如，读写一个顶点编号计一步。回放中的一步可能包含对整张图的一轮细化，涉及许多次字操作。倍速只决定播放节奏。

- 求解器只读取两张图、选定的路线和搜索上限。它先完成 G 的规范标号和规范边表，再按记录检查 H。画布并排回放可比的阶段。固定图 F、抽样概率、构造方法、布局和生成 H 时的置换均不传给求解器。
- 度数、邻居度数和选色等步骤按共同签名配色。分量和试选步骤的颜色只表示大小。相同颜色本身不能证明同构。消息按入射弧接收，两条消息可以来自同一个种子。
- 在“查看证据”中可复查编号和边表，或下载 JSON。规范标号 `π_G` 和 `π_H` 从原编号映射到规范编号。若两表相同，页面合成 `σ = π_H⁻¹ ∘ π_G`，逐边验证。若 H 提前停止，仍保留 G 的完整规范结果，`canonicalH` 和 `mapping` 为 `null`。
- 按固定图取边时，下载的 JSON 另有 `sampling.F` 和 `sampling.p`，记录生成当前 G 时用的图和概率。
- `auto` 对工作图边数不超过 `6n` 的情形先试核分解，其余直接细化。`kernel` 和 `refine` 用于指定路线。`paper` 保留早期 Julia 原型的阈值，在当前演示规模不会选出种子。不同路线可给出不同的规范编号，应在同一路线下比较。
- 回放展示[比较与核验](../Paper/main.pdf#page=8)、[核分解](../Paper/main.pdf#page=13)和[种子传播](../Paper/main.pdf#page=14)的主要步骤。网页和 Julia 原型另用选色、单点传播和分量搜索。“算法说明”提供论文算法 4–7 的伪代码链接，分别介绍[分批发送颜色](../Paper/main.pdf#page=21)、[按度数的奇偶性分组](../Paper/main.pdf#page=24)、[稠密块变换](../Paper/main.pdf#page=29)和[分阶段排序](../Paper/main.pdf#page=35)。
- 网页采用比较排序和精确的个体化与细化搜索，后者最坏可能需要指数时间。论文的期望时间保证不适用于网页的搜索、布局和回放。初始搜索上限是每图 60,000 个搜索节点，重试可将上限提高到 1,000,000。停止或超限时显示“尚未判定”。

## 文件与核验

[设计和评审记录](DESIGN.md) 说明布局与算法展示的取舍。[source/solver.ts](source/solver.ts) 和 [source/samples.ts](source/samples.ts) 编译为 [engine.js](engine.js)。计算部分在浏览器的 Web Worker 中运行。[replay.js](replay.js) 合并检查记录，[drawing.js](drawing.js) 绘制 SVG，[app.js](app.js) 负责播放、交互和双语文字。

以下命令在本目录中运行。只有修改 TypeScript 后才需要用 TypeScript 5.9 重新编译。最初两项 Node.js 测试不依赖第三方包。

```sh
tsc -p tsconfig.json
node tests/verify.cjs --full
node tests/replay.cjs
```

`--full` 对 1 至 6 个顶点的全部有标号简单图用全排列独立分类，逐一核对四条路线。不带此参数时穷举到 5 个顶点。

另外两项测试分别需要本地 Julia 和 Playwright 的 Chromium。可以通过环境变量 `JULIA`、`PLAYWRIGHT_PATH`、`CHROMIUM_PATH` 指定非默认路径。

```sh
node tests/compare-julia.cjs
node tests/browser.cjs
```

Julia 对照检查结论、G 的规范边表、拒绝原因、路线及种子和传播计数。浏览器测试离线加载本目录，检查播放、回退、9 组示例、两种取边模型、7 种 H 构造、编辑、下载、输入边界和不同宽度下的中英文界面。
