"""2-core compression, seed messages, decorated relations and restoration."""

from collections import Counter, defaultdict, deque

try:
    from .blocks import complete, connected, ranks
except ImportError:
    from blocks import complete, connected, ranks


def two_core(adj):
    deg = [len(row) for row in adj]
    queue = deque(v for v, d in enumerate(deg) if d < 2)
    alive = [True] * len(adj)
    while queue:
        v = queue.popleft()
        alive[v] = False
        for w in adj[v]:
            if alive[w]:
                deg[w] -= 1
                if deg[w] == 1:
                    queue.append(w)
    return {v: [w for w in adj[v] if alive[w]]
            for v, ok in enumerate(alive) if ok}


def centers(part, adj):
    """Return one center or the endpoints of the center edge of a free tree."""
    if len(part) <= 2:
        return part
    degree = {v: len(adj[v]) for v in part}
    layer = [v for v in part if degree[v] == 1]
    live = len(part)
    while live > 2:
        if not layer:
            raise AssertionError("exterior is not a forest")
        live -= len(layer)
        following = []
        for v in layer:
            degree[v] = 0
            for w in adj[v]:
                if degree[w] > 0:
                    degree[w] -= 1
                    if degree[w] == 1:
                        following.append(w)
        layer = following
    return layer


def rooted_forest(adj, core):
    """Rank all rooted trees at equal depths. Virtual bicenters have id >= n."""
    n = len(adj)
    children = [[] for _ in adj]
    attached = set(core)
    roots = list(core)
    free = []
    # Explore attached trees without ever using a core edge.
    scan = list(core)
    for v in scan:
        for w in adj[v]:
            if w not in attached:
                attached.add(w)
                children[v].append(w)
                scan.append(w)
    for part in connected([v for v in range(n) if v not in attached], adj):
        middle = centers(part, adj)
        if len(middle) == 1:
            root = middle[0]
        else:
            root = len(children)
            children.append(middle[:])
        roots.append(root)
        free.append(root)
        pending = [(v, middle[1 - i] if len(middle) == 2 else -1)
                   for i, v in enumerate(middle)]
        for v, parent in pending:
            for w in adj[v]:
                if w != parent:
                    children[v].append(w)
                    pending.append((w, v))

    levels = []
    row = roots
    while row:
        levels.append(row)
        row = [w for v in row for w in children[v]]
    color = [0] * len(children)
    for row in reversed(levels):
        tags = {}
        for v in row:
            children[v].sort(key=color.__getitem__)
            tags[v] = (v >= n, tuple(color[w] for w in children[v]))
        for v, c in ranks(tags).items():
            color[v] = c
    return children, color, sorted(free, key=color.__getitem__)


def chains(core):
    """Each record is (branch endpoint, branch endpoint, internal vertices)."""
    branch = [v for v in core if len(core[v]) >= 3]
    used = set()
    paths = []
    cycles = []
    for v in branch:
        for w in core[v]:
            if (v, w) in used:
                continue
            seq = []
            prev, u = v, w
            while True:
                used.add((prev, u))
                used.add((u, prev))
                if len(core[u]) != 2:
                    break
                seq.append(u)
                a, b = core[u]
                prev, u = u, (b if prev == a else a)
            paths.append((v, u, seq))
    for v, row in core.items():
        if len(row) != 2 or (v, row[0]) in used:
            continue
        seq = [v]
        prev, u = v, row[0]
        while True:
            used.add((prev, u))
            used.add((u, prev))
            if u == v:
                break
            seq.append(u)
            a, b = core[u]
            prev, u = u, (b if prev == a else a)
        cycles.append(seq)
    return branch, paths, cycles


def rotation(word):
    """Starting position of a least cyclic rotation, using two competing starts."""
    n = len(word)
    if n < 2:
        return 0
    double = word + word
    i, j, k = 0, 1, 0
    while i < n and j < n and k < n:
        a, b = double[i + k], double[j + k]
        if a == b:
            k += 1
            continue
        if a > b:
            i += k + 1
            if i == j:
                i += 1
        else:
            j += k + 1
            if i == j:
                j += 1
        k = 0
    return min(i, j)


def orient_cycle(seq, colors):
    candidates = []
    for walk in (seq, seq[::-1]):
        word = tuple(colors[v] for v in walk)
        pos = rotation(word)
        candidates.append((word[pos:] + word[:pos], walk[pos:] + walk[:pos]))
    return min(candidates, key=lambda r: r[0])


def multigraph(branch, paths):
    arcs = {v: [] for v in branch}
    dest = []
    for u, v, _ in paths:
        arcs[u].append(len(dest))
        arcs[v].append(len(dest) + 1)
        dest.extend((v, u))
    return arcs, dest


def marked_ball(root, radius, inspect, arcs, dest, bits):
    """Return the marked rooted type, or None if the induced inspection ball cycles."""
    queue = [(root, -1, 0)]
    seen = {root}
    kids = {}
    for v, incoming, distance in queue:
        if distance <= radius:
            kids[v] = []
        for arc in arcs[v]:
            if arc == (incoming ^ 1):
                continue
            w = dest[arc]
            if w in seen:
                return None
            if distance == inspect:
                # All vertices at this distance have already been discovered by BFS.
                continue
            seen.add(w)
            queue.append((w, arc, distance + 1))
            if distance < radius:
                kids[v].append(w)
    kind = {}
    for v, _, distance in reversed(queue):
        if distance <= radius:
            kind[v] = (bits[v], tuple(sorted(kind[w] for w in kids[v])))
    return kind[root]


def messages(arcs, dest, seeds, reach):
    """At most two arrivals at each vertex can supply a new outgoing minimum."""
    queue = deque()
    for v in sorted(seeds, key=seeds.get):
        queue.extend((a, 1, seeds[v]) for a in arcs[v])
    arrived = {v: [] for v in arcs}
    first = {}
    while queue:
        arc, depth, name = queue.popleft()
        v = dest[arc]
        if v in seeds or len(arrived[v]) == 2:
            continue
        arrived[v].append((depth, name))
        if depth >= reach:
            continue
        if v not in first:
            first[v] = arc
            for out in arcs[v]:
                if out != (arc ^ 1):
                    queue.append((out, depth + 1, name))
        else:
            queue.append((first[v] ^ 1, depth + 1, name))
    return {v: (0, seeds[v]) if v in seeds else (1, tuple(arrived[v])) for v in arcs}


def within_budget(count, base, power, limit):
    if not count:
        return True
    for _ in range(power):
        if count > limit // base:
            return False
        count *= base
    return count <= limit


def kernel_order(adj, m, ell, mode, stats, check):
    """Return the labeling order, or None for an invariant decline."""
    n = len(adj)
    core = two_core(adj)
    branch, paths, cycles = chains(core)
    arcs, dest = multigraph(branch, paths)
    degree = max(map(len, arcs.values()), default=0)
    leaves = {v: sum(len(adj[w]) == 1 for w in adj[v]) for v in branch}
    bits = {v: int(a > 0) for v, a in leaves.items()}
    paper = mode == "paper"
    if paper:
        radius, threshold, reach = ell**2, ell**5, ell**8
        inspect, budget = 3 * radius, n
    else:
        radius, threshold, reach = 2, 1, 12
        inspect, budget = radius, 256 * (n + m)
    candidates = [v for v in branch if leaves[v] >= threshold]
    stats.update(core=len(core), branches=len(branch), paths=len(paths),
                 cycles=len(cycles), candidates=len(candidates))
    check("kernel sizes", (len(core), len(branch), len(paths), len(cycles),
                           len(candidates), degree))
    permitted = within_budget(len(candidates), degree + 1,
                              inspect + (2 if paper else 1), budget)
    if not permitted and mode != "kernel":
        stats["decline"] = "ball budget"
        return None
    # Forced kernel mode skips the optional seed search on budget overflow.
    types = {}
    if permitted:
        for v in candidates:
            key = marked_ball(v, radius, inspect, arcs, dest, bits)
            if key is not None:
                types[v] = key
    counts = Counter(types.values())
    seeds = ranks({v: t for v, t in types.items() if counts[t] == 1})
    chi = messages(arcs, dest, seeds, reach)
    classes = Counter(chi.values())
    named = sorted((v for v in branch if classes[chi[v]] == 1), key=chi.get)
    anchor = {v: i for i, v in enumerate(named)}
    rest = [v for v in branch if v not in anchor]
    stats.update(seeds=len(seeds), kernel_residual=len(rest))
    check("kernel names", (len(seeds), len(rest)))
    if paper:
        passed = (len(rest).bit_length() <= ell**10 or
                  len(rest) <= 1 << (ell**10))
    else:
        passed = len(rest) <= max(64, n // 32)
    if not passed and mode != "kernel":
        stats["decline"] = "unresolved kernel"
        return None

    children, tree, free = rooted_forest(adj, core)
    stats.update(route="kernel", free_trees=len(free))
    # A loop is one word up to reversal. Every other path contributes one
    # word per direction. Absence is distinct from a path with no interior.
    words = defaultdict(list)
    decorated = []
    for u, v, inside in paths:
        word = tuple(tree[w] for w in inside)
        if u == v:
            if word[::-1] < word:
                word, inside = word[::-1], inside[::-1]
        else:
            words[v, u].append(word[::-1])
        words[u, v].append(word)
        decorated.append((u, v, inside, word))
    codes = ranks({pair: tuple(sorted(bag)) for pair, bag in words.items()})
    external = {v: [] for v in rest}
    relation = {v: {} for v in rest}
    for (u, v), code in codes.items():
        if u in anchor:
            continue
        if v in anchor:
            external[u].append((anchor[v], code + 1))
        else:
            relation[u][v] = code + 1
    tags = {v: (chi[v], tree[v], tuple(sorted(external[v]))) for v in rest}
    branch_order = named + complete(tags, relation, stats, check)
    number = {v: i for i, v in enumerate(branch_order)}
    path_order = []
    for u, v, inside, word in decorated:
        a, b = number[u], number[v]
        if a > b:
            a, b, inside, word = b, a, inside[::-1], word[::-1]
        path_order.append(((a, b, word), inside))
    path_order.sort(key=lambda rec: rec[0])
    cycle_order = sorted((orient_cycle(seq, tree) for seq in cycles),
                         key=lambda rec: rec[0])
    roots = branch_order[:]
    for _, seq in path_order:
        roots.extend(seq)
    for _, seq in cycle_order:
        roots.extend(seq)
    roots.extend(free)
    order = []
    # Explicit stacks also support a path deeper than Python's recursion limit.
    for root in roots:
        stack = [root]
        while stack:
            v = stack.pop()
            if v < n:
                order.append(v)
            stack.extend(reversed(children[v]))
    return order
