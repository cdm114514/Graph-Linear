"""End-to-end in-memory smoke benchmark. No graph data or solver is downloaded."""

import argparse
import csv
import gc
import io
import json
import math
import random
import statistics
import sys
import time

from gi import MODES, compare, read_graph, verify_mapping
from sample import binomial_edges, permuted, text_graph


def trial(n, p, rng, mode):
    # Sampling and formatting the task instance are outside the solver's time.
    edges = binomial_edges(n, p, rng)
    text_g = text_graph(n, edges, header=False)
    text_h = text_graph(n, permuted(n, edges, rng), header=False)
    del edges
    gc.collect()
    start = time.perf_counter_ns()
    g = read_graph(io.StringIO(text_g))
    h = read_graph(io.StringIO(text_h))
    stats = {}
    answer = compare(g, h, mode, stats)
    payload = json.dumps(answer, separators=(",", ":"))
    elapsed = (time.perf_counter_ns() - start) / 1_000_000
    decoded = json.loads(payload)
    if not decoded["isomorphic"] or not verify_mapping(g, h, decoded["mapping"]):
        raise AssertionError("wrong witness")
    st = stats["G"]
    return (g.m, elapsed, st["route"], int(st["complement"]), st.get("seeds", 0),
            st.get("selected_rounds", 0), st["residual"], st["largest"],
            st["ir_nodes"] + stats["H"]["ir_nodes"])


def cases():
    for n in (1000, 4000, 16000):
        for c in (0.5, 1, 3, 6):
            yield n, f"{c}/n", c / n
        yield n, "log(n)/n", math.log(n) / n
    for n in (200, 400, 800):
        for tag, p in (("1/3", 1/3), ("1/2", 0.5), ("1-3/n", 1-3/n)):
            yield n, tag, p


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repeat", type=int, default=3)
    parser.add_argument("--seed", type=int, default=20261219)
    parser.add_argument("--mode", choices=MODES, default="auto")
    opt = parser.parse_args()
    if opt.repeat < 1:
        parser.error("need at least one trial per setting")
    rng = random.Random(opt.seed)
    rows = csv.writer(sys.stdout, lineterminator="\n")
    rows.writerow(("n", "p", "runs", "median_m", "median_ms", "max_ms",
                   "G_kernel_runs", "G_refine_runs", "G_full_runs", "complements",
                   "median_seeds", "max_selected_rounds", "max_residual",
                   "largest_component", "max_pair_ir_nodes"))
    for n, tag, p in cases():
        values = [trial(n, p, rng, opt.mode) for _ in range(opt.repeat)]
        m, times, routes, flip, seeds, rounds, residual, largest, nodes = zip(*values)
        rows.writerow((n, tag, opt.repeat, statistics.median(m),
                       f"{statistics.median(times):.3f}", f"{max(times):.3f}",
                       routes.count("kernel"), routes.count("refine"),
                       routes.count("full"), sum(flip), statistics.median(seeds),
                       max(rounds), max(residual), max(largest), max(nodes)))
        sys.stdout.flush()


if __name__ == "__main__":
    main()
