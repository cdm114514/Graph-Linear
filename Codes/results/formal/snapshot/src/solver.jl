# Two rounds followed by refinement from selected whole cells and then
# propagation of singleton names. Colors are consecutive within the active set.
function split_colors(adj::Adjacency, old::Vector{Int}, selected)
    bag = empty_rows(length(old))
    for v in selected, w in adj[v]
        push!(bag[w], old[v])
    end
    foreach(sort!,bag)
    return rank_words(old,bag)
end

function split_colors(adj::Adjacency, old::Vector{Int}, ::Colon)
    return rank_words(old,[sort!(old[row]) for row in adj])
end

function full_order(adj, stats, check)
    check("selection", false)
    stats.route = :full
    relation = [Edge[(w,1) for w in row] for row in adj]
    return complete(collect(eachindex(adj)), ones(Int,length(adj)), relation, stats, check)
end

function propagate(adj, color, b, stats, check)
    n = length(adj)
    active = collect(1:n)
    permanent = sizehint!(Int[],n)
    pos = zeros(Int,n)
    for i in 0:b
        counts = histogram(color)
        check("active cells", counts)
        batch = zeros(Int,length(counts))
        for (v,c) in enumerate(color)
            counts[c] == 1 && (batch[c] = v)
        end
        filter!(!iszero,batch)
        isempty(batch) && break
        named = active[batch]
        append!(permanent, named)
        stats.batches += 1
        keep = Int[v for v in eachindex(active) if counts[color[v]] > 1]
        for v in named
            pos[v] = 0
        end
        active = active[keep]
        color = color[keep]
        for (j,v) in enumerate(active)
            pos[v] = j
        end
        (i == b || isempty(active)) && break
        bag = empty_rows(length(active))
        for (rank,v) in enumerate(named), w in adj[v]
            pos[w] == 0 || push!(bag[pos[w]],rank)
        end
        color = rank_words(color,bag)
    end
    if isempty(active)
        check("component sizes", Int[])
        stats.residual = stats.components = stats.largest = 0
        return permanent
    end
    # The first batch may be empty. Create local indices also in that case.
    for (j,v) in enumerate(active)
        pos[v] = j
    end
    for (j,v) in enumerate(permanent)
        pos[v] = -j
    end
    outside = empty_rows(length(active))
    relation = [Edge[] for _ in active]
    for (i,v) in enumerate(active)
        for w in adj[v]
            if pos[w] < 0
                push!(outside[i], -pos[w])
            else
                push!(relation[i], (pos[w],1))
            end
        end
        sort!(outside[i])
    end
    tags = [(color[i],outside[i]) for i in eachindex(active)]
    append!(permanent, complete(active, ranks(tags), relation, stats, check))
    return permanent
end

function refine_order(adj, m, b, ell, mode, stats, check)
    n = length(adj)
    color = split_colors(adj, ranks(length.(adj)), :)
    stats.route = :refine
    stats.selected_rounds = stats.batches = 0
    sizes = histogram(color)
    check("two rounds", sizes)
    paper = mode === :paper
    z = min(n, paper ? ell^6 : max(2,ell))
    while true
        large = sum((a for a in sizes if a*z > n); init=0)
        if large * (paper ? 10^10 : 4) > n
            paper && return full_order(adj, stats, check)
            break
        end
        (z == n || length(sizes) == n) && break
        # Colors refine degrees. Select whole eligible cells in color order.
        eligible = falses(length(sizes))
        for v in 1:n
            eligible[color[v]] = length(adj[v])*n <= 4*m
        end
        total = 0
        for (i,size) in enumerate(sizes)
            if eligible[i] && size*z <= n && total*ell < n
                total += size
            else
                eligible[i] = false
            end
        end
        if total*ell < n
            paper && return full_order(adj, stats, check)
            break
        end
        color = split_colors(adj, color, findall(c->eligible[c], color))
        stats.selected_rounds += 1
        z = min(n, z*z)
        sizes = histogram(color)
        check("selected cells", sizes)
    end
    check("selection", true)
    return propagate(adj, color, b, stats, check)
end

# Stable counting passes in endpoint order, retaining the original graph
# even when the internal working graph is its complement.
function canonical_edges(g::Graph, label)
    edges = Vector{Edge}(undef, g.m)
    k = 0
    for u in 1:g.n, v in g.adj[u]
        u < v || continue
        k += 1
        edges[k] = minmax(label[u],label[v])
    end
    temp = similar(edges)
    offsets = zeros(Int, g.n)
    for column in (2,1)
        fill!(offsets,0)
        for edge in edges
            offsets[edge[column]+1] += 1
        end
        s = 0
        for v in eachindex(offsets)
            offsets[v], s = s, s + offsets[v]
        end
        for edge in edges
            i = edge[column]+1
            offsets[i] += 1
            temp[offsets[i]] = edge
        end
        edges, temp = temp, edges
    end
    return edges
end

function canon(g::Graph, mode::Symbol, stats::RunStats, check::Trace)
    mode in MODES || throw(ArgumentError("unknown mode $mode"))
    n, m = g.n, g.m
    check("order and size", n, m)
    stats.n, stats.m, stats.mode = n, m, mode
    total = n*(n-1) ÷ 2
    stats.complement = 2*m > total
    if stats.complement
        adj = complement(g.adj)
        m = total - m
    else
        adj = g.adj
    end
    b = ndigits(n + 1; base=2)
    ell = max(2, ndigits(b - 1; base=2))
    degree_counts = zeros(Int, maximum(length, adj; init=0)+1)
    for row in adj
        degree_counts[length(row)+1] += 1
    end
    check("degree histogram", degree_counts)
    order = nothing
    if mode in (:kernel, :paper) || (mode === :auto && m <= 6*n)
        order = kernel_order(adj, m, ell, mode, stats, check)
        check("kernel accepted", order !== nothing)
    end
    if order === nothing
        order = refine_order(adj, m, b, ell, mode, stats, check)
    end
    length(order) == n && isperm(order) || error("invalid restored permutation")
    label = invperm(order)
    label .-= 1
    return (n=n, m=g.m, label=label, edges=canonical_edges(g,label))
end

"""Return the canonical graph and the zero-based old-to-new numbering of G."""
canonicalize(g::Graph; mode=:auto, stats=RunStats()) = canon(g, mode, stats, Trace())

mutable struct PairStats
    G::RunStats
    H::RunStats
    rejected_by::String
end
PairStats() = PairStats(RunStats(),RunStats(),"")

function reject!(stats, first, reason)
    stats.rejected_by = reason
    return (canonical=first, isomorphic=false, mapping=nothing)
end

"""Compare two simple graphs. The complete canonical copy of G is always returned."""
function compare(g::Graph, h::Graph; mode=:auto, stats=PairStats())
    trace = Trace()
    first = canon(g,mode,stats.G,trace)
    replay = Trace(trace)
    other = try
        canon(h,mode,stats.H,replay)
    catch e
        e isa Different || rethrow()
        return reject!(stats,first,e.reason)
    end
    trace.position == replay.position || error("incomplete invariant trace")
    first.edges == other.edges || return reject!(stats,first,"canonical edges")
    inverse = Vector{Int}(undef,h.n)
    for (i,c) in enumerate(other.label)
        inverse[c+1] = i-1
    end
    mapping = Int[inverse[c+1] for c in first.label]
    verify_mapping(g,h,mapping) || error("invalid isomorphism witness")
    return (canonical=first, isomorphic=true, mapping=mapping)
end
