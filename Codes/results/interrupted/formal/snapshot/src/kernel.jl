# Compression of the 2-core and reconstruction of the original numbering.
const PathRecord = Tuple{Int,Int,Vector{Int}}

function two_core(adj::Adjacency)
    degree = length.(adj)
    pending = findall(<(2), degree)
    alive = trues(length(adj))
    for u in pending
        alive[u] = false
        for v in adj[u]
            if alive[v]
                degree[v] -= 1
                degree[v] == 1 && push!(pending, v)
            end
        end
    end
    # Subsequent stages only read these rows.
    empty = Int[]
    core = [!alive[u] ? empty : degree[u]==length(row) ? row :
            Int[v for v in row if alive[v]] for (u,row) in enumerate(adj)]
    return alive, core
end

# Internal degree-two vertices identify maximal paths uniquely. Direct edges
# have no such vertex and are taken in increasing endpoint order.
function chains(core::Adjacency)
    branch = findall(row -> length(row) >= 3, core)
    used = falses(length(core))
    paths = sizehint!(PathRecord[],sum((length(core[v]) for v in branch);init=0)÷2)
    cycles = Vector{Int}[]
    direct = Int[]
    for v in branch, w in core[v]
        if length(core[w]) != 2
            v < w && push!(paths, (v, w, direct))
            continue
        end
        used[w] && continue
        prev, u = v, w
        inside = Int[]
        while length(core[u]) == 2
            used[u] = true
            push!(inside, u)
            a, b = core[u]
            prev, u = u, prev == a ? b : a
        end
        push!(paths, (v, u, inside))
    end
    for v in eachindex(core)
        (length(core[v]) == 2 && !used[v]) || continue
        seq = Int[]
        prev, u = core[v][2], v
        while !used[u]
            used[u] = true
            push!(seq, u)
            a, b = core[u]
            prev, u = u, prev == a ? b : a
        end
        push!(cycles, seq)
    end
    return branch, paths, cycles
end

function multigraph(n::Int, paths::Vector{PathRecord})
    arcs = empty_rows(n)
    dest = sizehint!(Int[], 2 * length(paths))
    for (u,v,_) in paths
        push!(dest, v)
        push!(arcs[u], length(dest))
        push!(dest, u)
        push!(arcs[v], length(dest))
    end
    return arcs, dest
end

opposite(a::Int) = isodd(a) ? a + 1 : a - 1

# A rooted type is encoded in preorder. Marks use 1 and 2, and 0 closes a
# child list, so vector comparison is lexicographic comparison of rooted types.
# Each root is tested once and doubles as a timestamp in the shared seen array.
function marked_ball(root, radius, inspect, arcs, dest, bits, seen)
    queue = [(root, 0, 0)]
    seen[root] = root
    children = UnitRange{Int}[]
    for (v, back, depth) in queue
        start = length(queue) + 1
        for a in arcs[v]
            a == back && continue
            u = dest[a]
            seen[u] == root && return nothing
            depth == inspect && continue
            seen[u] = root
            push!(queue, (u, opposite(a), depth + 1))
        end
        depth <= radius && push!(children, start:length(queue))
    end
    kinds = Vector{Vector{UInt8}}(undef, length(children))
    for i in reverse(eachindex(children))
        v, _, depth = queue[i]
        word = UInt8[1 + bits[v]]
        if depth < radius
            for child in sort!(kinds[children[i]])
                append!(word, child)
            end
        end
        push!(word, 0)
        kinds[i] = word
    end
    return kinds[1]
end

# Names and depths start at 1. Zero pads the lists of length less than two.
# A seed has tag 0 and is ordered before any nonseed (tag 1).
function messages(arcs, dest, ordered_seeds::Vector{Int}, reach::Int)
    colors = fill((1,0,0,0,0), length(arcs))
    isempty(ordered_seeds) && return colors
    reverse_first = zeros(Int, length(arcs))
    queue = sizehint!(NTuple{3,Int}[], length(dest))
    for (name,s) in enumerate(ordered_seeds)
        colors[s] = (0,name,0,0,0)
        for a in arcs[s]
            push!(queue, (a,1,name))
        end
    end
    for (a,depth,name) in queue
        v = dest[a]
        tag, t1, s1, t2, _ = colors[v]
        (tag == 0 || t2 > 0) && continue
        if t1 == 0
            colors[v] = (1,depth,name,0,0)
            depth >= reach && continue
            reverse_first[v] = opposite(a)
            for arc in arcs[v]
                arc == reverse_first[v] || push!(queue, (arc,depth + 1,name))
            end
        else
            colors[v] = (1,t1,s1,depth,name)
            depth >= reach && continue
            push!(queue, (reverse_first[v],depth + 1,name))
        end
    end
    return colors
end

function within_budget(count, base, power, limit)
    count == 0 && return true
    for _ in 1:power
        count > limit ÷ base && return false
        count *= base
    end
    return count <= limit
end

# Rank each free tree from its center, inserting a virtual root when the
# center is an edge. No recursive traversals are needed, even on long paths.
function centers!(part, adj, degree)
    length(part) <= 2 && return copy(part)
    layer = Int[v for v in part if degree[v] == 1]
    next = Int[]
    live = length(part)
    while live > 2
        isempty(layer) && error("a free component was not a tree")
        live -= length(layer)
        empty!(next)
        for v in layer
            degree[v] = 0
            for w in adj[v]
                if degree[w] > 0
                    degree[w] -= 1
                    degree[w] == 1 && push!(next, w)
                end
            end
        end
        layer, next = next, layer
    end
    return layer
end

function rooted_forest(adj, alive)
    n = length(adj)
    children = empty_rows(n)
    seen = copy(alive)
    roots = findall(alive)
    scan = copy(roots)
    for v in scan, w in adj[v]
        if !seen[w]
            seen[w] = true
            push!(children[v], w)
            push!(scan, w)
        end
    end
    free = Int[]
    degree = length.(adj)
    part, pending = Int[], Edge[]
    for start in 1:n
        seen[start] && continue
        if isempty(adj[start])
            push!(roots, start)
            push!(free, start)
            continue
        end
        empty!(part)
        push!(part, start)
        seen[start] = true
        for v in part, w in adj[v]
            if !seen[w]
                seen[w] = true
                push!(part, w)
            end
        end
        middle = centers!(part, adj, degree)
        empty!(pending)
        if length(middle) == 1
            root = only(middle)
            push!(pending, (root,0))
        else
            a, b = middle
            push!(children, middle)
            root = length(children)
            push!(pending, (a,b), (b,a))
        end
        push!(roots, root)
        push!(free, root)
        for (v,parent) in pending, w in adj[v]
            if w != parent
                push!(children[v], w)
                push!(pending, (w,v))
            end
        end
    end
    # Collect level boundaries once. Ranks are shared across all trees at
    # a given depth, including trees attached to vertices of the core.
    levels = UnitRange{Int}[]
    lo = 1
    while lo <= length(roots)
        hi = length(roots)
        push!(levels, lo:hi)
        for i in lo:hi
            append!(roots, children[roots[i]])
        end
        lo = hi + 1
    end
    colors = zeros(Int, length(children))
    empty = Int[]
    for level in reverse(levels)
        tags = Vector{Tuple{Bool,Vector{Int}}}(undef,length(level))
        for (j,i) in enumerate(level)
            v = roots[i]
            kids = children[v]
            length(kids) > 1 && sort!(kids; by=w -> colors[w])
            tags[j] = (v > n, isempty(kids) ? empty : colors[kids])
        end
        for (i,c) in zip(level, ranks(tags))
            colors[roots[i]] = c
        end
    end
    sort!(free; by=v -> colors[v])
    return children, colors, free
end

"""One-based index of a lexicographically least cyclic shift."""
function rotation(word)
    n = length(word)
    n < 2 && return 1
    i, j, k = 1, 2, 0
    while i <= n && j <= n && k < n
        a, b = word[mod1(i+k,n)], word[mod1(j+k,n)]
        if a == b
            k += 1
        else
            if a > b
                i += k + 1
                i == j && (i += 1)
            else
                j += k + 1
                i == j && (j += 1)
            end
            k = 0
        end
    end
    return min(i,j)
end

function orient_cycle(seq, colors)
    function orient(walk)
        word = colors[walk]
        offset = 1 - rotation(word)
        return (circshift(word, offset), circshift(walk, offset))
    end
    forward = orient(seq)
    backward = orient(reverse(seq))
    return isless(backward[1], forward[1]) ? backward : forward
end

# Indices of keys occurring exactly once, in increasing key order.
function singles(keys)
    order = sortperm(keys)
    return Int[order[i] for i in eachindex(order)
               if (i == 1 || keys[order[i-1]] != keys[order[i]]) &&
                  (i == length(order) || keys[order[i+1]] != keys[order[i]])]
end

function finish_kernel(adj, alive, paths, cycles, chi, named, rest, stats, check)
    n = length(adj)
    children, tree, free = rooted_forest(adj, alive)
    stats.route = :kernel
    stats.free_trees = length(free)
    number = zeros(Int,n)
    for (i,v) in enumerate(named)
        number[v] = i
    end
    # A word represents the ordered tree types along a suppressed path.
    # Keep parallel paths with multiplicity and loops up to reversal.
    buckets = Dict{Edge,Vector{Vector{Int}}}()
    decorated = Tuple{Int,Int,Vector{Int},Vector{Int}}[]
    for (u,v,seq) in paths
        # Edges between two fixed endpoints never enter the residual
        # relation. Only their nonempty interiors need restoration.
        residual = number[u] == 0 || number[v] == 0
        isempty(seq) && !residual && continue
        word = tree[seq]
        if u == v
            if isless(reverse(word), word)
                word, seq = reverse(word), reverse(seq)
            end
        elseif residual
            push!(get!(Vector{Vector{Int}}, buckets, (v,u)), reverse(word))
        end
        if residual
            push!(get!(Vector{Vector{Int}}, buckets, (u,v)), word)
        end
        isempty(seq) || push!(decorated, (u,v,seq,word))
    end
    pairs = collect(keys(buckets))
    codes = ranks([sort!(buckets[p]) for p in pairs])
    pos = zeros(Int,n)
    for (i,v) in enumerate(rest)
        pos[v] = i
    end
    external = [Edge[] for _ in rest]
    relation = [Edge[] for _ in rest]
    for ((u,v),code) in zip(pairs,codes)
        number[u] > 0 && continue
        if number[v] > 0
            push!(external[pos[u]], (number[v],code))
        else
            push!(relation[pos[u]], (pos[v],code))
        end
    end
    tags = [(chi[v], tree[v], sort!(external[i])) for (i,v) in enumerate(rest)]
    branch_order = vcat(named, complete(rest, ranks(tags), relation, stats, check))
    for (i,v) in enumerate(branch_order)
        number[v] = i
    end
    for (i,(u,v,seq,word)) in enumerate(decorated)
        a, b = number[u], number[v]
        decorated[i] = a <= b ? (a,b,seq,word) : (b,a,reverse(seq),reverse(word))
    end
    sort!(decorated; by=r -> (r[1],r[2],r[4]))
    necklaces = sort!([orient_cycle(seq, tree) for seq in cycles]; by=first)
    roots = branch_order
    for (_,_,seq,_) in decorated
        append!(roots, seq)
    end
    for (_,seq) in necklaces
        append!(roots, seq)
    end
    append!(roots, free)
    order = sizehint!(Int[], n)
    stack = Int[]
    for root in roots
        push!(stack, root)
        while !isempty(stack)
            v = pop!(stack)
            v <= n && push!(order, v)
            for child in Iterators.reverse(children[v])
                push!(stack, child)
            end
        end
    end
    return order
end

function kernel_order(adj, m, ell, mode, stats, check)
    n = length(adj)
    alive, core = two_core(adj)
    branch, paths, cycles = chains(core)
    paper = mode === :paper
    radius, threshold, reach = paper ? (ell^2, ell^5, ell^8) : (2,1,12)
    inspect, budget = paper ? (3 * radius, n) : (radius, 256 * (n + m))
    candidates = Int[]
    bits = falses(n)
    degree = 0
    for v in branch
        degree = max(degree, length(core[v]))
        leaves = count(w -> length(adj[w]) == 1, adj[v])
        bits[v] = leaves > 0
        leaves >= threshold && push!(candidates,v)
    end
    stats.core, stats.branches = count(alive), length(branch)
    stats.paths, stats.cycles, stats.candidates = length(paths), length(cycles), length(candidates)
    check("kernel sizes", stats.core, stats.branches, stats.paths, stats.cycles,
          stats.candidates, degree)
    permitted = within_budget(length(candidates), degree + 1,
                              inspect + (paper ? 2 : 1), budget)
    if !permitted && mode !== :kernel
        stats.decline = "ball budget"
        return nothing
    end
    arcs, dest = multigraph(n, paths)
    tested, kinds = Int[], Vector{UInt8}[]
    if permitted && !isempty(candidates)
        seen = zeros(Int,n)
        for v in candidates
            word = marked_ball(v, radius, inspect, arcs, dest, bits, seen)
            if word !== nothing
                push!(tested,v)
                push!(kinds,word)
            end
        end
    end
    seeds = tested[singles(kinds)]
    chi = messages(arcs, dest, seeds, reach)
    named = branch[singles(chi[branch])]
    fixed = falses(n)
    fixed[named] .= true
    rest = Int[v for v in branch if !fixed[v]]
    stats.seeds, stats.kernel_residual = length(seeds), length(rest)
    check("kernel names", length(seeds), length(rest))
    # Compare to 2^(ell^10) without materializing a huge power.
    passed = paper ? (ell^10 >= 8*sizeof(Int)-1 || length(rest) <= 1 << (ell^10)) :
                     length(rest) <= max(64, n ÷ 32)
    if !passed && mode !== :kernel
        stats.decline = "unresolved kernel"
        return nothing
    end
    return finish_kernel(adj, alive, paths, cycles, chi, named, rest, stats, check)
end
