"""Independent finite checks. Run with python3 -B algorithm/test_gi.py --full."""

import argparse
from collections import deque
from io import StringIO
from itertools import combinations, permutations, product
import json
from pathlib import Path
import random
import subprocess
import sys
import tempfile

from exact import canonical_order
from gi import Graph, MODES, canonicalize, compare, read_graph, read_rows, verify_mapping
from kernel import messages, multigraph, rotation
from sample import binomial_edges, permuted, swap_edges, text_graph


def cycle(n, start=0):
    return [(start + i, start + (i + 1) % n) for i in range(n)]


def check_copy(graph, result):
    label = result["label"]
    assert result["n"] == graph.n and result["m"] == graph.m
    assert sorted(label) == list(range(graph.n))
    assert result["edges"] == sorted(tuple(sorted((label[u], label[v])))
                                     for u, v in graph.edges())


def check_pair(a, b, expected, mode):
    stats = {}
    ans = compare(a, b, mode, stats)
    check_copy(a, ans["canonical"])
    assert ans["isomorphic"] == expected, (mode, stats, ans)
    if expected:
        assert verify_mapping(a, b, ans["mapping"])
    else:
        assert ans["mapping"] is None
    return stats


def cli_cases():
    bad = ("", "-1\n", "2 2\n0 1\n1 0\n", "3\n1 1\n", "3 1\n",
           "4\n0 2\n2 0\n", "3\n-1 2\n", "3\n0 3\n", "3\n0 1 2\n")
    for text in bad:
        try:
            read_graph(StringIO(text))
        except ValueError:
            pass
        else:
            raise AssertionError(text)
    assert read_rows(StringIO("3\n2 2 1\n1 0\n1 0\n")) == Graph.build(3, [(0, 2), (1, 0)])
    for text in ("", "2\n1 1\n0\n", "1\n1 0\n", "1\n1 1\n",
                 "3\n0\n0\n", "2\n2 1 1\n1 0\n", "0\n0\n"):
        try:
            read_rows(StringIO(text))
        except ValueError:
            pass
        else:
            raise AssertionError(text)
    run = [sys.executable, "-B", str(Path(__file__).with_name("gi.py"))]
    with tempfile.TemporaryDirectory() as directory:
        other = Path(directory) / "other.txt"
        other.write_text(text_graph(6, cycle(6, 0)[::-1]), encoding="utf-8")
        for first, answer in ((cycle(6), True), (cycle(3) + cycle(3, 3), False)):
            proc = subprocess.run(run + ["compare", "-", str(other), "--stats"],
                                  input=text_graph(6, first, header=False), text=True,
                                  capture_output=True, check=True, timeout=10)
            data = json.loads(proc.stdout)
            assert data["isomorphic"] == answer
            assert json.loads(proc.stderr)["G"]["n"] == 6
        for header, reason in [(False, "excess edge"), (True, "order or declared size")]:
            other.write_text(text_graph(6, cycle(6), header), encoding="utf-8")
            proc = subprocess.run(run + ["compare", "-", str(other), "--early-stop", "--stats"],
                                  input="6\n0 2\n", text=True, capture_output=True,
                                  check=True, timeout=10)
            assert json.loads(proc.stderr)["rejected_by"] == reason
            answer = json.loads(proc.stdout)
            assert not answer["isomorphic"] and len(answer["canonical"]["edges"]) == 1
        bad_input = subprocess.run(run + ["canon", "-"], input="2\n0 0\n",
                                   capture_output=True, text=True, timeout=10)
        assert bad_input.returncode == 2 and not bad_input.stdout
        rows = "3\n2 1 2\n1 0\n1 0\n"
        other.write_text(rows, encoding="utf-8")
        for text, expected in ((rows, True), ("3\n0\n0\n0\n", False)):
            proc = subprocess.run(run + ["compare", "-", str(other), "--format", "rows",
                                         "--early-stop"], input=text, capture_output=True,
                                  text=True, check=True, timeout=10)
            assert json.loads(proc.stdout)["isomorphic"] == expected
        single = subprocess.run(run + ["canon", "-"], input="0 0\n",
                                capture_output=True, text=True, check=True, timeout=10)
        assert json.loads(single.stdout)["label"] == []
    print("PASS input validation, headerless edge count, CLI and JSON")


def examples():
    rng = random.Random(314159)
    regular = [(a, b) for a in range(3) for b in range(3, 6)]
    prism = cycle(3) + cycle(3, 3) + [(i, i + 3) for i in range(3)]
    path = [(i, i + 1) for i in range(5)]
    switched = [(0, 4), (1, 2), (2, 3), (1, 3), (4, 5)]
    # A pair of branching vertices with two returning cycles and three paths.
    loops = (cycle(4) + cycle(4, 4) + [(0, 4), (0, 8), (8, 4),
             (0, 9), (9, 10), (10, 4), (1, 11), (10, 12), (12, 13)])
    necklace = cycle(12) + [(i, 12 + i) for i in (1, 3, 5, 7, 9, 11)]
    # Two non-isomorphic, strongly regular, simple undirected graphs (16,6,2,2).
    rook = [(i, j) for i, j in combinations(range(16), 2)
            if i // 4 == j // 4 or i % 4 == j % 4]
    steps = {(1, 0), (3, 0), (0, 1), (0, 3), (1, 1), (3, 3)}
    shrikhande = [(i, j) for i, j in combinations(range(16), 2)
                  if ((i // 4 - j // 4) % 4, (i - j) % 4) in steps]
    cases = [(0, []), (1, []), (14, loops), (24, necklace), (6, prism),
             (6, regular), (6, path), (6, switched), (9, cycle(9)),
             (15, [(i, i + 1) for i in range(0, 14, 2)]), (16, shrikhande)]
    for mode in MODES:
        for n, edges in cases:
            g = Graph.build(n, edges)
            for _ in range(4):
                check_pair(g, Graph.build(n, permuted(n, edges, rng)), True, mode)
        for n, left, right in [(6, cycle(6), cycle(3) + cycle(3, 3)),
                               (6, prism, regular), (6, path, switched),
                               (16, rook, shrikhande)]:
            g, h = Graph.build(n, left), Graph.build(n, right)
            assert list(map(len, g.adjacency)) == list(map(len, h.adjacency))
            check_pair(g, h, False, mode)
        check_pair(Graph.build(5, []), Graph.build(4, []), False, mode)
        check_pair(Graph.build(4, []), Graph.build(4, [(0, 1)]), False, mode)
    # A large path must not use a recursive tree traversal.
    n = 5000
    edges = [(i, i + 1) for i in range(n - 1)]
    check_pair(Graph.build(n, edges), Graph.build(n, permuted(n, edges, rng)),
               True, "auto")
    print("PASS trees, bicenters, cycles, returning/parallel paths, regular pairs, P6 switch")


def orbit_numbers(n, edges):
    """Partition masks by direct action of all n! permutations, no canonizer."""
    where = {e: i for i, e in enumerate(edges)}
    transforms = [[1 << where[tuple(sorted((p[u], p[v])))] for u, v in edges]
                  for p in permutations(range(n))]
    orbit = [-1] * (1 << len(edges))
    count = 0
    for mask, owner in enumerate(orbit):
        if owner != -1:
            continue
        indices = [j for j in range(len(edges)) if (mask >> j) & 1]
        for transform in transforms:
            image = sum(transform[j] for j in indices)
            assert orbit[image] in (-1, count)
            orbit[image] = count
        count += 1
    return orbit, count


def exhaustive(largest):
    total = 0
    for n in range(largest + 1):
        edges = list(combinations(range(n), 2))
        orbit, count = orbit_numbers(n, edges)
        assert count == (1, 1, 2, 4, 11, 34, 156)[n]
        for mode in MODES:
            canonical = {}
            for mask, owner in enumerate(orbit):
                g = Graph.build(n, [e for i, e in enumerate(edges) if mask >> i & 1])
                result = canonicalize(g, mode)
                check_copy(g, result)
                code = tuple(result["edges"])
                assert canonical.setdefault(owner, code) == code, (mode, n, mask)
            assert len(set(canonical.values())) == count
            total += len(orbit)
        print(f"PASS all n={n} labeled={len(orbit)} classes={count} modes={len(MODES)}")
    print(f"PASS {total} exhaustive canonicalizations checked against permutation orbits")


def slow_messages(arcs, dest, seeds, reach):
    """Reference search on the full directed line graph, one search per seed."""
    best = {}
    for seed, name in seeds.items():
        q = deque((a, 1) for a in arcs[seed])
        visited = set()
        while q:
            a, depth = q.popleft()
            if a in visited:
                continue
            visited.add(a)
            value = (depth, name)
            best[a] = min(value, best.get(a, value))
            if depth < reach:
                for b in arcs[dest[a]]:
                    if b != (a ^ 1):
                        q.append((b, depth + 1))
    return {v: (0, seeds[v]) if v in seeds else
            (1, tuple(sorted(best[a ^ 1] for a in arcs[v] if (a ^ 1) in best)[:2]))
            for v in arcs}


def auxiliary(trials):
    rng = random.Random(1601)
    for size in range(1, 10):
        for word in product(range(3), repeat=size):
            start = rotation(word)
            assert word[start:] + word[:start] == min(word[i:] + word[:i]
                                                     for i in range(size))

    def relation_key(c, out):
        perm = canonical_order(c, out)
        assert sorted(perm) == list(range(len(c)))
        return (tuple(c[i] for i in perm),
                tuple(tuple(out[i].get(j, 0) for j in perm) for i in perm))

    for _ in range(trials):
        n = rng.randrange(1, 15)
        out = [{w: rng.randrange(4) for w in range(n) if rng.random() < 0.4}
               for _ in range(n)]
        colors = [rng.randrange(3) for _ in range(n)]
        p = rng.sample(range(n), n)
        assert relation_key(colors, out) == relation_key(
            [colors[i] for i in p],
            [{j: out[i][w] for j, w in enumerate(p) if w in out[i]} for i in p])
        paths = [(rng.randrange(n), rng.randrange(n), [])
                 for _ in range(rng.randrange(4 * n))]
        arcs, dest = multigraph(range(n), paths)
        seeds = {v: i for i, v in enumerate(rng.sample(range(n), rng.randrange(n + 1)))}
        reach = rng.randrange(1, 10)
        assert messages(arcs, dest, seeds, reach) == slow_messages(arcs, dest, seeds, reach)
    print(f"PASS ternary rotations up to length 9, {trials} colored relations, "
          f"{trials} multigraph message comparisons")


def random_cases(trials, oracle):
    rng = random.Random(20261219)
    checks = []
    inputs = []
    for i in range(trials):
        n = rng.randrange(6, 95)
        p = (0.0, 0.5 / n, 1 / n, 3 / n, 6 / n, 1/3,
             0.5, 1 - 3 / n, 1.0)[i % 9]
        g_edges = binomial_edges(n, p, rng)
        g = Graph.build(n, g_edges)
        label_copy = permuted(n, g_edges, rng)
        pairs = [(label_copy, True)]
        if i % 2:
            # A switch can produce an isomorphic graph, so no guessed negatives.
            pairs.append((swap_edges(label_copy, rng), None))
        else:
            extra = binomial_edges(n, p, rng)
            pairs.append((extra, None))
        for edges, known in pairs:
            h = Graph.build(n, edges)
            expected = known
            for mode in MODES:
                if expected is None:
                    expected = compare(g, h, mode)["isomorphic"]
                check_pair(g, h, expected, mode)
            if oracle:
                inputs.extend((text_graph(n, g_edges), text_graph(n, edges)))
            checks.append(expected)
    print(f"PASS {len(checks)} random pairs across four modes "
          f"({sum(checks)} positive, {len(checks)-sum(checks)} negative)")
    if oracle:
        proc = subprocess.run([oracle, "--edges"], input="".join(inputs), text=True,
                              capture_output=True, timeout=120, check=True)
        rows = [line.split()[0] for line in proc.stdout.splitlines()]
        assert all(row in ("YES", "NO") for row in rows)
        assert [row == "YES" for row in rows] == checks
        print(f"PASS {len(rows)} comparisons with independent --edges executable")


def exercise_routes():
    rng = random.Random(10561)
    observed = set()
    for n, p in ((1500, 3 / 1500), (2500, 3 / 2500), (2200, 6 / 2200),
                 (1600, 10 / 1600), (256, 1/3), (300, 1 - 1/300)):
        edges = binomial_edges(n, p, rng)
        g = Graph.build(n, edges)
        h = Graph.build(n, permuted(n, edges, rng))
        stats = check_pair(g, h, True, "auto")["G"]
        observed.add(stats["route"])
        if stats.get("complement"):
            observed.add("complement")
        if stats.get("seeds", 0) > 0:
            observed.add("seeds")
        if stats.get("selected_rounds", 0) > 0:
            observed.add("selection")
        if stats.get("decline"):
            observed.add("decline")
    assert observed == {"kernel", "refine", "complement", "decline", "seeds", "selection"}
    # Force the paper-mode first budget to fail and then exercise its general call.
    edges = list(combinations(range(4), 2)) + [(0, v) for v in range(4, 247)]
    left = Graph.build(250, edges)
    right = Graph.build(250, permuted(250, edges, rng))
    stats = check_pair(left, right, True, "paper")["G"]
    assert stats["decline"] == "ball budget" and stats["route"] == "full"
    assert stats["ir_calls"] > 0
    print("PASS kernel seeds, invariant decline, selected cells, refinement, complement, full")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--full", action="store_true")
    parser.add_argument("--oracle", help="optional separate GI executable with --edges")
    opt = parser.parse_args()
    if not __debug__:
        parser.error("assertions must be enabled")
    cli_cases()
    examples()
    auxiliary(2500 if opt.full else 250)
    exhaustive(6 if opt.full else 5)
    exercise_routes()
    random_cases(360 if opt.full else 36, opt.oracle)
    print("ALL CHECKS PASSED")


if __name__ == "__main__":
    main()
