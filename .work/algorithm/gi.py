"""Dependency-free Graph-Linear prototype. See ../ALGORITHM.md for its limits."""

from __future__ import annotations

import argparse
from collections import Counter
from dataclasses import dataclass
import json
import sys
import time

try:
    from .blocks import complete, ranks
    from .kernel import kernel_order
except ImportError:
    from blocks import complete, ranks
    from kernel import kernel_order


@dataclass
class Graph:
    adjacency: list[set[int]]
    m: int

    @property
    def n(self):
        return len(self.adjacency)

    @classmethod
    def build(cls, n, edges):
        if n < 0:
            raise ValueError("negative vertex count")
        graph = cls([set() for _ in range(n)], 0)
        for u, v in edges:
            graph.add(u, v)
        return graph

    def add(self, u, v):
        if u == v or not (0 <= u < self.n and 0 <= v < self.n):
            raise ValueError(f"loop or invalid endpoint: {u} {v}")
        if v in self.adjacency[u]:
            raise ValueError(f"repeated edge: {u} {v}")
        self.adjacency[u].add(v)
        self.adjacency[v].add(u)
        self.m += 1

    def edges(self):
        for v, row in enumerate(self.adjacency):
            for w in row:
                if v < w:
                    yield v, w


def read_graph(stream, *, match=None):
    """Header 'n' or 'n m'. One undirected edge per nonblank line thereafter."""
    lines = (line.split() for line in stream if line.strip())
    head = next(lines, [])
    if len(head) not in (1, 2):
        raise ValueError("expected graph header: n or n m")
    n = int(head[0])
    declared = int(head[1]) if len(head) == 2 else None
    if declared is not None and not (0 <= declared <= n * (n - 1) // 2):
        raise ValueError("invalid edge count")
    if n < 0:
        raise ValueError("negative vertex count")
    if match is not None and (n != match.n or
                              (declared is not None and declared != match.m)):
        raise Different("order or declared size")
    graph = Graph.build(n, ())
    for row in lines:
        if len(row) != 2:
            raise ValueError("each edge must occupy one line")
        graph.add(*map(int, row))
        if match is not None and graph.m > match.m:
            raise Different("excess edge")
    if declared is not None and declared != graph.m:
        raise ValueError("header edge count disagrees with records")
    return graph


def read_rows(stream, *, match=None):
    """n alone on the first line, then n rows: degree followed by neighbors."""
    header = stream.readline().split()
    if len(header) != 1:
        raise ValueError("expected the order alone before adjacency rows")
    n = int(header[0])
    if n < 0:
        raise ValueError("negative vertex count")
    if match is not None and n != match.n:
        raise Different("order")
    adjacency = []
    count = 0
    for i in range(n):
        line = stream.readline().split()
        if not line or int(line[0]) != len(line) - 1:
            raise ValueError(f"wrong degree or missing row {i}")
        count += len(line) - 1
        if match is not None and count > 2 * match.m:
            raise Different("excess neighbor entries")
        row = set(map(int, line[1:]))
        if len(row) != len(line) - 1 or i in row or any(not 0 <= w < n for w in row):
            raise ValueError(f"invalid neighbors in row {i}")
        adjacency.append(row)
    if any(line.strip() for line in stream):
        raise ValueError("input after last row")
    if any(i not in adjacency[j] for i in range(n) for j in adjacency[i]):
        raise ValueError("asymmetric adjacency")
    return Graph(adjacency, count // 2)


class Different(Exception):
    """An invariant mismatch is the only way to stop the second run early."""


class Trace:
    """Save only invariant sizes, then check them before expensive stages."""
    def __init__(self, reference=None):
        self.reference = reference
        self.values = []

    def __call__(self, label, value):
        entry = (label, value)
        idx = len(self.values)
        if self.reference is not None:
            if idx >= len(self.reference) or entry != self.reference[idx]:
                raise Different(label)
        self.values.append(entry)


def split(adj, old, selected):
    """Refine active vertices by counts of neighbors in each selected cell."""
    bag = {v: [] for v in old}
    for v in selected:
        for w in adj[v]:
            if w in bag:
                bag[w].append(old[v])
    return ranks({v: (old[v], tuple(sorted(bag[v]))) for v in old})


def sizes(color):
    hist = Counter(color.values())
    return tuple(hist[i] for i in range(len(hist)))


def refine_order(adj, m, b, ell, mode, stats, check):
    """Two full rounds, restricted selections and permanent singleton names."""
    n = len(adj)
    color = ranks({v: len(row) for v, row in enumerate(adj)})
    color = split(adj, color, color)
    stats.update(route="refine", selected_rounds=0, batches=0)
    check("two rounds", sizes(color))
    # Relative size checks are exact integer inequalities in paper mode.
    paper = mode == "paper"
    z = min(n, ell**6 if paper else max(2, ell))
    length = sizes(color)
    while True:
        large = sum(a for a in length if a * z > n)
        if large * (10**10 if paper else 4) > n:
            if paper:
                stats["route"] = "full"
                check("selection", False)
                tags = {v: 0 for v in range(n)}
                relation = {v: {w: 1 for w in row} for v, row in enumerate(adj)}
                return complete(tags, relation, stats, check)
            break
        if z == n or len(length) == n:
            break
        cells = [[] for _ in length]
        for v, c in color.items():
            cells[c].append(v)
        selected = []
        for cell in cells:
            if len(cell) * z <= n and len(adj[cell[0]]) * n <= 4 * m:
                selected.extend(cell)
                if len(selected) * ell >= n:
                    break
        if len(selected) * ell < n:
            if paper:
                check("selection", False)
                stats["route"] = "full"
                return complete({v: 0 for v in range(n)},
                                {v: {w: 1 for w in row} for v, row in enumerate(adj)},
                                stats, check)
            break
        color = split(adj, color, selected)
        stats["selected_rounds"] += 1
        z = min(n, z * z)
        length = sizes(color)
        check("selected cells", length)
    check("selection", True)
    permanent = []
    for i in range(b + 1):
        count = Counter(color.values())
        batch = sorted((v for v, c in color.items() if count[c] == 1),
                       key=color.get)
        check("active cells", tuple(count[j] for j in range(len(count))))
        if not batch:
            break
        permanent.extend(batch)
        stats["batches"] += 1
        old = {v: c for v, c in color.items() if count[c] > 1}
        if i == b or not old:
            color = old
            break
        bag = {v: [] for v in old}
        for j, v in enumerate(batch):
            for w in adj[v]:
                if w in bag:
                    bag[w].append(j)
        color = ranks({v: (c, tuple(bag[v])) for v, c in old.items()})
    names = {v: i for i, v in enumerate(permanent)}
    tags = {v: (color[v], tuple(sorted(names[w] for w in adj[v] if w in names)))
            for v in color}
    relation = {v: {w: 1 for w in adj[v] if w in color} for v in color}
    return permanent + complete(tags, relation, stats, check)


MODES = ("auto", "kernel", "refine", "paper")


def _canon(g, mode, stats, check):
    if mode not in MODES:
        raise ValueError(f"mode must be one of {MODES}")
    n, m = g.n, g.m
    check("order and size", (n, m))
    stats.update(n=n, m=m, mode=mode, ir_nodes=0, ir_calls=0)
    total = n * (n - 1) // 2
    complement = 2 * m > total
    stats["complement"] = complement
    if complement:
        vertices = set(range(n))
        adj = [(vertices - row) - {v} for v, row in enumerate(g.adjacency)]
        m = total - m
    else:
        adj = g.adjacency
    # b = ceil(log2(n+2)), ell = max(2, ceil(log2 b)).
    b = (n + 1).bit_length()
    ell = max(2, (b - 1).bit_length())
    check("degree histogram", sorted(Counter(map(len, adj)).items()))
    order = None
    if mode in ("kernel", "paper") or (mode == "auto" and m <= 6 * n):
        order = kernel_order(adj, m, ell, mode, stats, check)
        check("kernel accepted", order is not None)
    if order is None:
        order = refine_order(adj, m, b, ell, mode, stats, check)
    if len(order) != n or set(order) != set(range(n)):
        raise AssertionError("restoration did not produce a permutation")
    label = [0] * n
    for i, v in enumerate(order):
        label[v] = i
    edges = sorted((min(label[u], label[v]), max(label[u], label[v]))
                   for u, v in g.edges())
    return {"n": n, "m": g.m, "label": label, "edges": edges}


def canonicalize(graph, mode="auto", stats=None):
    """Return the original graph's labeled edge list and old -> canonical map."""
    return _canon(graph, mode, {} if stats is None else stats, Trace())


def verify_mapping(g, h, mapping):
    return (g.n == h.n and g.m == h.m and len(mapping) == g.n
            and set(mapping) == set(range(g.n))
            and all(mapping[v] in h.adjacency[mapping[u]] for u, v in g.edges()))


def compare(g, h, mode="auto", stats=None):
    """Always return G's canonical copy, even when H fails a cheap test."""
    if stats is None:
        stats = {}
    stats["G"], stats["H"] = {}, {}
    trace = Trace()
    first = _canon(g, mode, stats["G"], trace)
    answer = {"canonical": first, "isomorphic": False, "mapping": None}
    second_trace = Trace(trace.values)
    try:
        other = _canon(h, mode, stats["H"], second_trace)
    except Different as mismatch:
        stats["rejected_by"] = str(mismatch)
        return answer
    if len(second_trace.values) != len(trace.values):
        raise AssertionError("incomplete invariant trace")
    if first["edges"] != other["edges"]:
        stats["rejected_by"] = "canonical edges"
        return answer
    inverse = [0] * h.n
    for vertex, label in enumerate(other["label"]):
        inverse[label] = vertex
    mapping = [inverse[k] for k in first["label"]]
    if not verify_mapping(g, h, mapping):
        raise AssertionError("witness verification failed")
    answer.update(isomorphic=True, mapping=mapping)
    return answer


def load_graph(path, fmt, *, match=None):
    reader = read_rows if fmt == "rows" else read_graph
    if path == "-":
        return reader(sys.stdin, match=match)
    with open(path, encoding="utf-8") as stream:
        return reader(stream, match=match)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("canon", "compare"))
    parser.add_argument("first", help="graph file or - for stdin")
    parser.add_argument("second", nargs="?")
    parser.add_argument("--mode", choices=MODES, default="auto")
    parser.add_argument("--format", choices=("edges", "rows"), default="edges",
                        help="raw edge list (default) or adjacency rows")
    parser.add_argument("--stats", action="store_true", help="write counters to stderr")
    parser.add_argument("--early-stop", action="store_true",
                        help="allow an unread suffix of a promised valid second graph")
    args = parser.parse_args()
    if args.command != "compare" and args.early_stop:
        parser.error("--early-stop applies only to compare")
    if (args.command == "compare") != (args.second is not None):
        parser.error("canon takes one graph, compare takes two")
    if args.first == args.second == "-":
        parser.error("at most one input may come from stdin")
    stats = {}
    start = time.perf_counter()
    try:
        g = load_graph(args.first, args.format)
        if args.command == "canon":
            result = canonicalize(g, args.mode, stats)
        else:
            try:
                h = load_graph(args.second, args.format, match=g if args.early_stop else None)
            except Different as mismatch:
                stats.update(G={}, H={}, rejected_by=str(mismatch))
                result = {"canonical": canonicalize(g, args.mode, stats["G"]),
                          "isomorphic": False, "mapping": None}
            else:
                result = compare(g, h, args.mode, stats)
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
    json.dump(result, sys.stdout, separators=(",", ":"))
    sys.stdout.write("\n")
    sys.stdout.flush()
    if args.stats:
        stats["seconds_including_io"] = time.perf_counter() - start
        print(json.dumps(stats, sort_keys=True), file=sys.stderr)


if __name__ == "__main__":
    main()
