"""Reproducible graph samples and serialization helpers used by the tests."""

from math import log1p


def binomial_edges(n, p, rng):
    """Use geometric gaps in the lower triangle, avoiding n^2 trials if sparse."""
    if not 0 <= p <= 1:
        raise ValueError("invalid probability")
    if p == 0 or n <= 1:
        return []
    if p == 1:
        return [(w, v) for v in range(1, n) for w in range(v)]
    denom = log1p(-p)
    v, w = 1, -1
    edges = []
    while v < n:
        w += 1 + int(log1p(-rng.random()) / denom)
        while v < n and w >= v:
            w -= v
            v += 1
        if v < n:
            edges.append((w, v))
    return edges


def permuted(n, edges, rng):
    labels = rng.sample(range(n), n)
    shuffled = [(labels[v], labels[u]) if rng.getrandbits(1)
                else (labels[u], labels[v]) for u, v in edges]
    rng.shuffle(shuffled)
    return shuffled


def text_graph(n, edges, header=True):
    first = f"{n} {len(edges)}" if header else str(n)
    return first + "\n" + "".join(f"{u} {v}\n" for u, v in edges)


def swap_edges(edges, rng):
    """Degree-preserving 2-switch if available. This need not change the type."""
    result = list(edges)
    known = {tuple(sorted(e)) for e in edges}
    if len(edges) >= 2:
        for _ in range(100):
            i, j = rng.sample(range(len(edges)), 2)
            a, b = edges[i]
            c, d = edges[j]
            if len({a, b, c, d}) < 4:
                continue
            if (tuple(sorted((a, c))) not in known and
                    tuple(sorted((b, d))) not in known):
                result[i], result[j] = (a, c), (b, d)
                return result
    return result
