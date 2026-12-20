"""Single logarithmic running-time figure for isomorphic relabelings.

Run python3 plot_runtime.py to redraw Figure 3 from the completed formal grid.
Only the isomorphic-pair rows from the integer input interface are read.
"""
import argparse
import csv
import math
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import NullLocator

HERE = Path(__file__).resolve().parent
DPI = 400
# Match the serif labels, CM math and convergence plots of Poisson-Overdamped.
STYLE = {0.5: ("#4C72B0", "o"), 1: ("#DD8452", "D"),
         3: ("#55A868", "s"), 6: ("#C44E52", "v")}
plt.rcParams.update({
    "font.size": 10, "axes.labelsize": 11, "axes.titlesize": 10,
    "legend.fontsize": 9, "xtick.labelsize": 9, "ytick.labelsize": 9,
    "mathtext.fontset": "cm", "font.family": "serif",
    "pdf.fonttype": 42, "ps.fonttype": 42,
})


def read_curves(path):
    curves = {c: {} for c in STYLE}
    with path.open(encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file):
            if row["group"] != "A" or row["format"] != "words":
                continue
            c, n = float(row["c"]), int(row["n"])
            if c not in curves or n in curves[c] or n <= 0 or n & (n - 1):
                raise ValueError(f"Unexpected grid point n={n}, c={c}")
            if int(row["samples"]) != 30 or int(row["positive"]) != 30:
                raise ValueError(f"Expected 30 verified isomorphic pairs for n={n}, c={c}")
            low, mean, high = [float(row[k]) / 1e6 for k in ("lo95_ns", "mean_ns", "hi95_ns")]
            if not 0 < low <= mean <= high:
                raise ValueError(f"Invalid interval at n={n}, c={c}")
            curves[c][n] = (low, mean, high)
    sizes = sorted(curves[0.5])
    if (not sizes or sizes != [2**k for k in range(10, sizes[-1].bit_length())]
            or any(sorted(v) != sizes for v in curves.values())):
        raise ValueError("Each curve needs the same consecutive powers of two")
    return sizes, curves


def plot(stage, out):
    sizes, series = read_curves(stage / "summary.csv")
    fig, ax = plt.subplots(figsize=(4.5, 3.8))
    ax.set_xscale("log", base=2)
    ax.set_yscale("log", base=10)
    ax.set_xticks(sizes, [rf"$2^{{{n.bit_length()-1}}}$" for n in sizes])
    ax.yaxis.set_minor_locator(NullLocator())
    ax.xaxis.set_minor_locator(NullLocator())
    ax.set_xlabel(r"number of vertices $n$")
    ax.set_ylabel("mean running time (ms)")
    ax.set_axisbelow(True)
    ax.grid(True, which="major", alpha=.25, linewidth=.6)

    # Same scale guide as the original left panel. Its offset is arbitrary.
    a, b = sizes[0], sizes[-1]
    ax.plot([a, b], [a/8192, b/8192], color="0.5", linestyle="--",
            linewidth=1.0, zorder=1)
    for c, (color, marker) in STYLE.items():
        points = [series[c][n] for n in sizes]
        y = [m for _, m, _ in points]
        errors = [[m-lo for lo, m, _ in points], [hi-m for _, m, hi in points]]
        line = ax.errorbar(sizes, y, yerr=errors, color=color, marker=marker,
                           markersize=3.8, linewidth=1.5, capsize=1.7,
                           capthick=.8, elinewidth=.8, zorder=3)
        # The endpoints are exactly on the spines. Keep the full markers visible.
        for artist in (line.lines[0], *line.lines[1], *line.lines[2]):
            artist.set_clip_on(False)
        line.lines[0].set_label(rf"$c = {c:g}$")
    ax.legend(loc="upper left", framealpha=.95)
    ax.margins(y=.058)
    ax.set_xlim(a, b)
    assert ax.get_xlim() == (a, b)
    fig.tight_layout()
    fig.canvas.draw()
    (x0, y0), (x1, y1) = ax.transData.transform([(a, a/8192), (b, b/8192)])
    angle = math.degrees(math.atan2(y1-y0, x1-x0))
    x = a * (b/a)**.77
    ax.annotate(r"slope $=1$", xy=(x, x/8192),
                xytext=(10*math.sin(math.radians(angle)), -10*math.cos(math.radians(angle))),
                textcoords="offset points", rotation=angle, rotation_mode="anchor",
                color="0.35", fontsize=9, ha="center", va="center")

    out.mkdir(parents=True, exist_ok=True)
    fig.savefig(out / "runtime.pdf", dpi=DPI, metadata={"CreationDate": None})
    fig.savefig(out / "runtime.png", dpi=DPI)
    plt.close(fig)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", nargs="?", type=Path, default=HERE / "results" / "formal")
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    plot(args.stage, args.out or args.stage / "figures")
