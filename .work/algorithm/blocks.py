"""Shared deterministic ordering operations for the Graph-Linear prototype."""

try:
    from .exact import canonical_order
except ImportError:  # Running gi.py directly
    from exact import canonical_order


def ranks(values):
    """Rank mutually comparable, hashable records. Never use a hash as identity."""
    index = {key: i for i, key in enumerate(sorted(set(values.values())))}
    return {v: index[value] for v, value in values.items()}


def connected(vertices, adjacency):
    """Undirected support. The adjacency container may also be an arc dictionary."""
    remaining = set(vertices)
    for v in vertices:
        if v not in remaining:
            continue
        remaining.remove(v)
        part = [v]
        for u in part:
            for w in adjacency[u]:
                if w in remaining:
                    remaining.remove(w)
                    part.append(w)
        yield part


def complete(tags, relation, stats, check):
    """Canonize disconnected pieces of a vertex- and arc-colored relation.

    Its support must be symmetric, though opposite arcs can have different colors.
    Vertex tags already include the full attachment to any fixed outside vertices.
    """
    colors = ranks(tags)
    parts = list(connected(colors, relation))
    sizes = sorted(map(len, parts))
    check("component sizes", sizes)
    stats["residual"] = len(tags)
    stats["components"] = len(parts)
    stats["largest"] = sizes[-1] if sizes else 0
    records = []
    for part in parts:
        pos = {v: i for i, v in enumerate(part)}
        local_colors = [colors[v] for v in part]
        local_arcs = [{pos[w]: c for w, c in relation[v].items()} for v in part]
        if len(part) == 1:
            order = (0,)
        elif len(set(local_colors)) == len(part):
            order = sorted(range(len(part)), key=local_colors.__getitem__)
        else:
            stats["ir_calls"] = stats.get("ir_calls", 0) + 1
            order = canonical_order(local_colors, local_arcs, stats)
        label = {u: i for i, u in enumerate(order)}
        edges = tuple(tuple(sorted((label[w], c) for w, c in local_arcs[u].items()))
                      for u in order)
        code = (len(part), tuple(local_colors[u] for u in order), edges)
        records.append((code, [part[u] for u in order]))
    # A tie means equal full records, including all outside attachments.
    records.sort(key=lambda rec: rec[0])
    return [v for _, seq in records for v in seq]
