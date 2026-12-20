"""Exact individualization/refinement fallback for the Graph-Linear prototype.

The initial implementation of canonical_order was drafted by Claude Fable 5.2.
This is an exponential search and has no quasipolynomial guarantee.
"""


def canonical_order(colors, out, stats=None):
    """Canonical labelling of a vertex-coloured, edge-coloured digraph.

    colors[v] is a non-negative int; out[u][v] is a positive edge colour
    (missing or 0 means no edge; loops and asymmetric pairs are allowed).
    Returns a tuple of the original vertex ids in canonical order: the
    colour sequence and the edge-colour matrix read in that order are the
    same for every relabelling of the input.

    Invariants:
      * refine() and the target-cell choice depend only on the isomorphism
        type of (graph, ordered partition), so the search tree, its traces
        and its leaf certificates are isomorphism-invariant.
      * The result is the leaf minimising (trace, certificate), where trace
        is the tuple of cell-size vectors along the root-to-leaf path.
      * A subtree is skipped only if its trace prefix is already larger than
        the best one, or if its root individualises a vertex that is a
        proven twin of an explored sibling (the transposition is then an
        automorphism fixing the partition, so both subtrees hold the same
        set of (trace, certificate) pairs).
    """
    k = len(colors)
    if k == 0:
        return ()
    count = isinstance(stats, dict)
    # Sparse adjacency with zero-coloured (absent) edges dropped.
    succ = [{v: c for v, c in out[u].items() if c} for u in range(k)]
    pred = [{} for _ in range(k)]
    for u in range(k):
        for v, c in succ[u].items():
            pred[v][u] = c

    def twin(u, v):
        # True iff swapping u and v (same vertex colour) is an automorphism.
        if succ[u].get(u, 0) != succ[v].get(v, 0):
            return False
        if succ[u].get(v, 0) != succ[v].get(u, 0):
            return False
        for adj in (succ, pred):
            a = {w: c for w, c in adj[u].items() if w != u and w != v}
            b = {w: c for w, c in adj[v].items() if w != u and w != v}
            if a != b:
                return False
        return True

    # Twin classes: tw[v] is the representative of v's class.  Candidates are
    # bucketed by open (non-adjacent twins) or closed (adjacent twins)
    # neighbourhoods and then verified exactly; classes that come out finer
    # than the truth only reduce pruning, never correctness.
    tw = list(range(k))
    for closed in (False, True):
        buckets = {}
        for v in range(k):
            if tw[v] != v:
                continue
            nb = set(succ[v]) | set(pred[v])
            nb.discard(v)
            if closed:
                nb.add(v)
            reps = buckets.setdefault((colors[v], frozenset(nb)), [])
            for r in reps:
                if twin(r, v):
                    tw[v] = r
                    break
            else:
                reps.append(v)

    def refine(col):
        # Deterministic colour refinement to the coarsest equitable partition.
        # New colours are ranks of label-free signatures led by the old
        # colour, so cells only split and their relative order is preserved.
        n = len(set(col))
        while n < k:
            sig = [(col[v],
                    tuple(sorted((c, col[w]) for w, c in succ[v].items())),
                    tuple(sorted((c, col[w]) for w, c in pred[v].items())))
                   for v in range(k)]
            rank = {s: i for i, s in enumerate(sorted(set(sig)))}
            col = [rank[s] for s in sig]
            if len(rank) == n:
                break
            n = len(rank)
        return col

    best = None  # (trace, certificate, order) of the best leaf so far
    stack = [(refine(list(colors)), ())]  # explicit DFS stack: (colouring, trace)
    while stack:
        col, trace = stack.pop()
        if count:
            stats['ir_nodes'] = stats.get('ir_nodes', 0) + 1
        cells = {}
        for v in range(k):
            cells.setdefault(col[v], []).append(v)
        keys = sorted(cells)
        trace = trace + (tuple(len(cells[c]) for c in keys),)
        # Every leaf below has this trace as a prefix, so it cannot win.
        if best is not None and trace > best[0][:len(trace)]:
            continue
        if len(keys) == k:
            # Discrete partition: read off the order and its certificate.
            order = tuple(cells[c][0] for c in keys)
            pos = {v: i for i, v in enumerate(order)}
            cert = (tuple(colors[v] for v in order),
                    tuple(tuple(sorted((pos[w], c) for w, c in succ[v].items()))
                          for v in order))
            if best is None or (trace, cert) < best[:2]:
                best = (trace, cert, order)
            continue
        # Target cell: the first among the smallest non-singleton cells.
        target = min((len(cells[c]), c) for c in keys if len(cells[c]) > 1)[1]
        seen = set()
        for v in cells[target]:
            if tw[v] in seen:
                continue  # twin of an explored sibling: equivalent subtree
            seen.add(tw[v])
            child = [2 * x + 1 for x in col]
            child[v] -= 1  # individualise v just ahead of the rest of its cell
            stack.append((refine(child), trace))
    return best[2]
