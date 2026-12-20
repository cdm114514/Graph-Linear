# Julia 单线程图同构实验

本目录包含一个可运行的简单无向图规范标号与同构判定程序，以及 $G\sim\mathcal G(n,c/n)$ 的计时实验。直接查看[实验结果和图表](results/REPORT.md)、[正式汇总表](results/formal/summary.csv)、[逐次计时](results/formal/raw.csv)或[预先制定的方案](EXPERIMENT-PLAN.md)。原方案沿用当时的记号 $G(n,c/n)$。

[论文第 12 节和图 3](../Paper/main.pdf#page=41) 只使用齐次模型下的同构正例。每个点汇总 30 张独立源图与各自随机重标号副本的比较，每对测量三次。保度换边和独立抽样的结果另见实验报告。论文中一般固定图 $\mathcal G_F(p)$ 的时间界没有在这里做数值实验。

[两条主定理](../Paper/main.pdf#page=2)采用确定性 **word RAM** 模型。一个机器字有 $O(\log(n+2))$ 比特，访问一个字计一步。这里记录 Julia 原型预热后的单线程实际用时，原始单位为纳秒，论文图 3 用毫秒表示。

生成器使用 $p$，求解器不读取 $p$、参考答案、预生成的标号或度数表。程序沿用 [Python 原型](../.work/ALGORITHM.md) 的四种模式。它用选色、单点传播和分量搜索处理核分解未解决的情形，没有实现论文算法 4–7。部分记录用比较排序，精确的个体化与细化搜索最坏可需指数时间。论文的期望时间界不适用于这份实现。

## 运行一个例子

从项目根目录进入 `Codes` 后运行以下命令。Julia 部分只使用标准库。计时采用 Linux 上的 Julia 1.13.5。程序中的顶点编号和输出标号都从 0 开始。

```sh
cd Codes
julia --startup-file=no gi.jl compare ../.work/examples/path.txt ../.work/examples/renamed.txt --stats
julia --startup-file=no gi.jl compare ../.work/examples/path.txt ../.work/examples/switched.txt
julia --startup-file=no gi.jl canon ../.work/examples/path.rows --format rows
```

边表第一行写 `n` 或 `n m`，以后每行一条边 `u v`，每条无向边只写一次。邻接表第一行写 `n`，随后按点号依次写 `n` 行，每行先写度数，再写全部邻点。命令行的 `-` 表示标准输入，最多可用一次。默认检查两份完整输入。只有保证第二张图合法时才能使用 `--early-stop`，此时发现不变量不符后可以跳过尾部。正式实验采用完整读取。

- `canon` 输出 `n, m, label, edges`。`label[u+1]` 是原顶点 $u$ 的新编号，`edges` 是重标号后按字典序排列的无向边表。
- `compare` 总是返回第一张图的 `canonical`，以及 `isomorphic` 和 `mapping`。同构时 `mapping[u+1]` 是 $u$ 在第二张图中的像。不同构时该字段为 `null`。
- `--mode auto|kernel|refine|paper` 选择确定性的求解路径。`auto` 是正式实验使用的唯一模式。`paper` 保留早期原型的阈值和分支，仍使用原型的精确搜索。不同模式的规范编号可以不同。
- `--stats` 把求解路径和诊断计数写到标准错误。单独运行命令行会发生启动和编译，不能用它替代预热后的正式计时。

直接调用 Julia 的例子如下。

```julia
include("src/GraphLinear.jl")
using .GraphLinear
g = Graph(4, [(0,1), (1,2), (2,3)])
h = Graph(4, [(3,1), (1,0), (0,2)])
r = compare(g,h)
@assert r.isomorphic && verify_mapping(g,h,r.mapping)
@assert r.canonical.edges == canonicalize(h).edges
```

## 从汇总表重画论文图 3

在 `Codes` 目录运行 `python3 plot_runtime.py results/formal --out new-figures`。[绘图脚本](plot_runtime.py) 使用 Matplotlib，只读取 [summary.csv](results/formal/summary.csv) 中 `format=words`、`group=A` 的 36 行，写出 [runtime.pdf](results/formal/figures/runtime.pdf) 和 [runtime.png](results/formal/figures/runtime.png)。重画无需 Julia 或原始二进制输入。

## 读取原始数据

Git 仓库保留计时记录、种子和校验值。可在 `Codes` 目录运行 `sha256sum --check --quiet --ignore-missing results/SHA256SUMS` 核对现有文件。大体积的 `.bin` 文件单独保存。复查单个样本前，先按下节说明恢复相应参数格，或使用已有的完整数据目录。

[归档格式与字段说明](results/FORMAT.md)记录了输入、规范图、标号和同构见证的二进制布局。[样本索引](results/formal/samples.csv)给出每个样本的文件名、字节偏移和各用途种子。使用 `replay.jl` 可以直接读取存档，无须重新抽样。下面的命令复核 $c=3$ 最大规模的第一张源图，也展示如何把一个小样本导出为文本和 JSON。导出目录必须尚不存在。

```sh
julia --startup-file=no replay.jl results/formal 262144 3 1
julia --startup-file=no replay.jl results/formal 1024 3 1 exported-example
sha256sum --check --quiet results/SHA256SUMS
```

### 用小型压缩包恢复某个参数格

[精简归档](results/Graph-Linear-measurements.zip)保留实验当时的文档、代码、全部正式计时表、试跑与预检、图表、种子、换边记录和二进制文件的 SHA-256。归档早于论文图 3，重画该图请使用当前仓库中的 `plot_runtime.py`。解压后在 `Codes` 中执行下面两行即可从种子重建一格，可将 `1024 3` 换成其他网格点。恢复时会重新求解并核对两个二进制文件的校验值。这个过程不计时。要逐字节复现，请使用 Julia 1.13.5 和压缩包内的源代码。

```sh
julia --startup-file=no --threads=1 --gcthreads=1 restore.jl results/formal restored-cell 1024 3
julia --startup-file=no --threads=1 --gcthreads=1 replay.jl restored-cell 1024 3 1
```

## 复现实验

完整运行将另写数 GiB 数据。脚本拒绝覆盖已有阶段。使用新的目录名可保留历史记录。原实验固定使用逻辑 CPU 4。如果系统限制了绑核，请换成本机可用的核心。各阶段串行执行，每一阶段只启动一个 Julia 进程。

```sh
export OPENBLAS_NUM_THREADS=1
run_julia_once() {
    taskset -c 4 julia --startup-file=no --threads=1 --gcthreads=1 "$@"
}

run_julia_once --check-bounds=yes test/runtests.jl
run_julia_once benchmark.jl pilot rerun
run_julia_once benchmark.jl preflight rerun
run_julia_once benchmark.jl formal rerun 18
run_julia_once summarize.jl rerun/pilot rerun/preflight rerun/formal
run_julia_once test/check_statistics.jl rerun/pilot rerun/preflight rerun/formal
run_julia_once audit.jl rerun/pilot rerun/preflight rerun/formal
python3 plot.py rerun/formal
```

`test/runtests.jl` 可再接一个兼容 `--edges` 的独立求解器路径。归档的验证使用了 `/data/projects/Combination/gi/solver/.build/solve`。该程序只核对小图判定，不参与正式计时。测试还通过全排列独立划分 $n\le6$ 的全部简单图，检查每种模式对同一同构类给出相同规范图。

`benchmark.jl` 在正式运行前读取同一输出目录下的试跑，核对计时代码的 SHA-256，并写出固定的抽样网格和每段计时的调用次数。它不会根据正式样本速度增删参数格。`summarize.jl` 读取完成标志和原始记录，生成统计表。`test/check_statistics.jl` 通过 Julia 的 Statistics 标准库独立复算均值、分位数和区间。`audit.jl` 从种子再生输入并检查存档、证明和计时记录，随机流复现建议使用原 Julia 版本。

`plot.py` 仅用 Python 读取汇总表画图，依赖 Matplotlib，原图使用 Matplotlib 3.11.2 和 Noto Sans。需要重画现有图表时可运行 `python3 plot.py results/formal --out new-figures`。同一批图的实际耗时会随硬件、内存状态和 Julia 版本变化。

## 实现位置

| 文件 | 功能 |
| --- | --- |
| [GraphLinear.jl](src/GraphLinear.jl)、[graphs.jl](src/graphs.jl)、[io.jl](src/io.jl) | 图、输入检查、不变量记录、见证检查、文本与 JSON |
| [kernel.jl](src/kernel.jl) | 2-核、链压缩、种子消息、挂树和环的还原 |
| [solver.jl](src/solver.jl)、[exact.jl](src/exact.jl) | 细化与传播、剩余分量的精确规范化、完整结果 |
| [samples.jl](src/samples.jl)、[measure.jl](src/measure.jl)、[records.jl](src/records.jl) | 抽样、保度交换、计时边界、数据与答案读写 |
| [测试](test/runtests.jl)、[计时](benchmark.jl)、[汇总](summarize.jl)、[报告插图](plot.py)、[论文图 3](plot_runtime.py) | 可独立运行的实验步骤 |
| [复跑](replay.jl)、[数据核验](audit.jl)、[统计复核](test/check_statistics.jl) | 读取任意样本、验证归档、从原始记录复算统计 |
