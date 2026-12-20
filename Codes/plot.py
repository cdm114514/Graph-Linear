"""Plot Julia summary tables. No graph generation, timing or statistical fits."""
import argparse
import csv
from math import ceil, floor, log2
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.ticker import FuncFormatter, MaxNLocator, NullLocator

INK = "#142B3F"
MUTED = "#496177"
RULE = "#DCE4EB"
DENSITY = {
    0.5: ("#007A70", "o"),
    1: ("#996323", "s"),
    3: ("#235EB0", "D"),
    6: ("#A23867", "^"),
}
GROUPS = {
    "A": ("#235EB0", "o", "A   Relabeled copy"),
    "B": ("#BB501A", "s", "B   Degree-preserving switch"),
    "C": ("#007A70", "^", "C   Independent graph"),
}
plt.rcParams.update({
    "font.family": "sans-serif", "font.sans-serif": ["Noto Sans", "DejaVu Sans"],
    "font.size": 10, "mathtext.fontset": "dejavusans",
    "axes.labelsize": 10, "axes.labelcolor": INK, "axes.titlecolor": INK,
    "axes.titleweight": "bold", "axes.titlesize": 11,
    "text.color": INK, "xtick.color": MUTED, "ytick.color": MUTED,
    "axes.spines.right": False, "axes.spines.top": False, "axes.spines.left": False,
    "axes.edgecolor": "#9AAFBF", "axes.linewidth": 0.8, "axes.axisbelow": True,
    "xtick.major.size": 3, "ytick.major.size": 0, "xtick.major.pad": 5,
    "ytick.major.pad": 5, "legend.frameon": False, "legend.fontsize": 9.5,
    "lines.solid_capstyle": "round", "pdf.fonttype": 42, "ps.fonttype": 42,
    "savefig.facecolor": "white", "figure.facecolor": "white",
})


def get_data(stage):
    with (stage / "summary.csv").open(encoding="utf-8", newline="") as f:
        data = [r for r in csv.DictReader(f) if r["format"] == "words"]
    return {(c, g): sorted((r for r in data if float(r["c"]) == c and
                            r["group"] == g and int(r["samples"]) > 0),
                           key=lambda r: int(r["n"])) for c in DENSITY for g in GROUPS}


def line_handle(color, marker, label):
    return Line2D([], [], color=color, lw=1.8, marker=marker, ms=5.7,
                  mec="white", mew=0.8, label=label)


def draw_band(ax, rows, y, lo, hi, color, marker, scale=1, lw=1.8):
    rows = [r for r in rows if r[y]]
    if not rows:
        return
    xs = [int(r["n"]) for r in rows]
    ys = [float(r[y]) * scale for r in rows]
    if all(r[lo] and r[hi] for r in rows):
        low, high = ([float(r[k]) * scale for r in rows] for k in (lo, hi))
        ax.fill_between(xs, low, high, color=color, alpha=0.14, linewidth=0)
        ax.vlines(xs, low, high, color=color, linewidth=0.8, alpha=0.7)
    ax.plot(xs, ys, color=color, lw=lw, marker=marker, ms=5.1,
            mec="white", mew=0.7, zorder=3)


def configure_x(ax, sizes, labels=True):
    ax.set_xscale("log", base=2)
    ax.set_xlim(min(sizes) * 2**-0.15, max(sizes) * 2**0.15)
    ax.set_xticks(sizes, [rf"$2^{{{int(log2(n))}}}$" for n in sizes])
    ax.tick_params(axis="x", labelsize=9, labelbottom=labels)
    ax.tick_params(axis="y", labelsize=9)
    ax.xaxis.set_minor_locator(NullLocator())
    ax.grid(axis="y", color=RULE, lw=0.75)
    if labels:
        ax.set_xlabel(r"Vertices $n$", labelpad=5)


def save(fig, path):
    for extension in (".pdf", ".png"):
        fig.savefig(path.with_suffix(extension), dpi=210, metadata={"Creator": "Graph-Linear"})
    plt.close(fig)


def main_figure(data, folder):
    rows = data[3, "A"]
    sizes = [int(r["n"]) for r in rows]
    fig, (left, right) = plt.subplots(1, 2, figsize=(11, 5.05))
    fig.subplots_adjust(left=.071, right=.982, wspace=.245, top=.755, bottom=.20)
    fig.text(.03, .921, "Time to compare a graph with a relabeled copy", size=15.6, weight="bold")
    fig.text(.03, .861, r"$G\sim G(n,c/n)$    ·    " + rows[0]["samples"] +
             " independent source graphs per point    ·    Single-threaded Julia", size=9.5, color=MUTED)
    handles = [line_handle(color, m, rf"$c={c:g}$") for c, (color, m) in DENSITY.items()]
    fig.legend(handles=handles, ncol=4, bbox_to_anchor=(.987, .975), loc="upper right",
               columnspacing=1.15, handlelength=1.65, handletextpad=.45)
    for ax, title in zip((left, right), ("a    Mean time per pair", "b    Mean time per vertex")):
        configure_x(ax, sizes)
        ax.set_title(title, loc="left", pad=11)
    left.set_yscale("log")
    left.yaxis.set_minor_locator(NullLocator())
    left.yaxis.set_major_formatter(FuncFormatter(lambda y, _: f"{y:g} ms"))
    right.yaxis.set_major_formatter(FuncFormatter(lambda y, _: f"{y:,.0f} ns"))
    right.yaxis.set_major_locator(MaxNLocator(6, steps=[1, 2, 2.5, 5, 10]))
    # A scale guide with a fixed vertical offset, never a fitted trend line.
    left.plot(sizes, [n / 8192 for n in sizes], color=MUTED, ls=(0, (4, 3)), lw=1.3,
              label=r"$T\propto n$")
    for c, (color, marker) in DENSITY.items():
        rows = data[c, "A"]
        draw_band(left, rows, "mean_ns", "lo95_ns", "hi95_ns", color, marker, 1e-6)
        draw_band(right, rows, "ns_per_vertex", "vertex_lo95", "vertex_hi95", color, marker)
    right.set_ylim(bottom=0)
    left.set_ylim(bottom=0.09)
    left.legend(loc="upper left", handlelength=2.7, borderaxespad=.3)
    fig.text(.03, .033, "Bands show 95% bootstrap intervals over source graphs. "
             "The dashed line is a linear reference, with an arbitrary vertical offset.",
             color=MUTED, size=9)
    save(fig, folder / "isomorphic")


def comparison(data, folder):
    sizes = [int(r["n"]) for r in data[3, "A"]]
    ratios = [float(r[k]) for rows in data.values() for r in rows
              for k in ("doubling_lo95", "doubling_hi95") if r[k]]
    if not ratios:
        return
    lo = min(1.5, floor(4 * min(ratios)) / 4)
    hi = max(2.5, ceil(4 * max(ratios)) / 4)
    fig, axes = plt.subplots(4, 2, figsize=(11, 9.7))
    fig.subplots_adjust(left=.122, right=.98, bottom=.106, top=.85, wspace=.186, hspace=.28)
    fig.text(.03, .95, "How the second graph changes comparison time", size=15.6, weight="bold")
    handles = [line_handle(*entry) for entry in GROUPS.values()]
    fig.legend(handles=handles, ncol=3, loc="upper left", bbox_to_anchor=(.02, .933),
               columnspacing=2.3, handlelength=1.8)
    axes[0, 0].set_title("a    Mean time per vertex (ns)", loc="left", pad=13)
    axes[0, 1].set_title(r"b    Doubling ratio  $T(n)/T(n/2)$", loc="left", pad=13)
    for j, (c, (left, right)) in enumerate(zip(DENSITY, axes)):
        left.text(-.17, .5, rf"$c={c:g}$", ha="right", va="center",
                  transform=left.transAxes, fontsize=11, color=INK)
        configure_x(left, sizes, j == 3)
        configure_x(right, sizes[1:], j == 3)
        right.axhline(2, lw=1.15, ls=(0, (4, 3)), color=MUTED)
        for g, (color, marker, _) in GROUPS.items():
            rows = data[c, g]
            draw_band(left, rows, "ns_per_vertex", "vertex_lo95", "vertex_hi95", color, marker, lw=1.55)
            draw_band(right, rows, "doubling", "doubling_lo95", "doubling_hi95", color, marker, lw=1.55)
        left.set_ylim(bottom=0)
        left.yaxis.set_major_locator(MaxNLocator(4, steps=[1, 1.5, 2, 2.5, 5, 10]))
        left.yaxis.set_major_formatter(FuncFormatter(lambda y, _: f"{y:,.0f}"))
        right.set_ylim(lo, hi)
        right.yaxis.set_major_locator(MaxNLocator(5, steps=[1, 2, 2.5, 5, 10]))
    fig.text(.03, .028, "The three comparisons share each source graph. "
             "Bands show 95% bootstrap intervals. The dashed line marks a doubling ratio of 2.",
             color=MUTED, size=9)
    save(fig, folder / "comparison")


def diagnostics(stage, folder):
    with (stage / "diagnostics.csv").open(encoding="utf-8", newline="") as f:
        data = [r for r in csv.DictReader(f) if r["format"] == "words"]
    sizes = sorted({int(r["n"]) for r in data})
    fig, axes = plt.subplots(1, 3, figsize=(11.6, 4.3))
    fig.subplots_adjust(left=.061, right=.984, wspace=.255, top=.744, bottom=.23)
    fig.text(.025, .91, "Execution paths and memory on isomorphic pairs", size=15.5, weight="bold")
    handles = [line_handle(color, m, rf"$c={c:g}$") for c, (color, m) in DENSITY.items()]
    fig.legend(handles=handles, ncol=4, loc="upper right", bbox_to_anchor=(.99, .977),
               columnspacing=1.15, handlelength=1.65, handletextpad=.45)
    settings = [("kernel_share", 100, "a    Kernel route", "%"),
                ("bytes_per_vertex", 1, "b    Bytes allocated per vertex", ""),
                ("gc_fraction", 100, "c    GC share of mean time", "%")]
    simple = all(float(r["kernel_share"]) == 1 for r in data if float(r["c"]) in (0.5, 1))
    for ax, (measure, factor, title, suffix) in zip(axes, settings):
        ticks = sizes if len(sizes) <= 5 else sorted(set(sizes[::2] + [sizes[-1]]))
        configure_x(ax, ticks)
        ax.set_title(title, loc="left", pad=11)
        for c, (color, marker) in DENSITY.items():
            rows = sorted((r for r in data if float(r["c"]) == c), key=lambda r: int(r["n"]))
            vals = [factor * float(r[measure]) for r in rows]
            if measure == "kernel_share" and c in (0.5, 1) and simple:
                continue
            ax.plot(sizes, vals, color=color, marker=marker, lw=1.65, ms=5.2, mec="white", mew=.7)
        ax.yaxis.set_major_formatter(FuncFormatter(lambda y, _, unit=suffix: f"{y:,.0f}{unit}"))
        if measure == "kernel_share":
            ax.set_ylim(-4, 104)
            ax.set_yticks([0, 25, 50, 75, 100])
        else:
            ax.set_ylim(bottom=0)
            ax.yaxis.set_major_locator(MaxNLocator(5))
    note = (r"At $c=0.5$ and $c=1$, every pair took the kernel route.  " if simple else "")
    fig.text(.025, .036, note + "Allocations count cumulative bytes per call. GC time is included in all measurements.",
             color=MUTED, size=9)
    save(fig, folder / "diagnostics")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", type=Path, help="directory containing summary.csv")
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    graphs = get_data(args.stage)
    output = args.out or args.stage / "figures"
    output.mkdir(parents=True, exist_ok=True)
    main_figure(graphs, output)
    comparison(graphs, output)
    diagnostics(args.stage, output)
