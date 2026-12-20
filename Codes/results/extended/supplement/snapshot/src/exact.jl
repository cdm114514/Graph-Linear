# Individualization / refinement fallback. Like the original Python prototype
# this is an exact search, with exponential worst case.
const Certificate = Tuple{Vector{Int},Relation}

function certificate(colors::Vector{Int}, out::Relation, order::Vector{Int})
    pos = invperm(order)
    rows = [sort!(Edge[(pos[w], c) for (w, c) in out[u]]) for u in order]
    return (colors[order], rows)
end

function arc_color(row, v)
    for (w, c) in row
        w == v && return c
    end
    return 0
end

# Compare the other columns of two sorted rows, skipping the two swapped
# vertices. We test both incoming and outgoing arcs, including the diagonal.
function same_outside(a, b, u, v)
    i = j = 1
    while true
        while i <= length(a) && (a[i][1] == u || a[i][1] == v)
            i += 1
        end
        while j <= length(b) && (b[j][1] == u || b[j][1] == v)
            j += 1
        end
        if i > length(a) || j > length(b)
            return i > length(a) && j > length(b)
        end
        a[i] == b[j] || return false
        i += 1
        j += 1
    end
end

function twins(u, v, succ, pred)
    return arc_color(succ[u], u) == arc_color(succ[v], v) &&
           arc_color(succ[u], v) == arc_color(succ[v], u) &&
           same_outside(succ[u], succ[v], u, v) &&
           same_outside(pred[u], pred[v], u, v)
end

function twin_classes(colors, succ, pred)
    tw = collect(eachindex(colors))
    for closed in (false, true)
        buckets = Dict{Tuple{Int,Vector{Int}},Vector{Int}}()
        for v in eachindex(colors)
            tw[v] == v || continue
            hood = Int[w for (w, _) in succ[v] if w != v]
            append!(hood, (w for (w, _) in pred[v] if w != v))
            closed && push!(hood, v)
            key = (colors[v], unique!(sort!(hood)))
            reps = get!(Vector{Int}, buckets, key)
            for r in reps
                if twins(r, v, succ, pred)
                    tw[v] = r
                    break
                end
            end
            tw[v] == v && push!(reps, v)
        end
    end
    return tw
end

function stable_colors(col, succ, pred)
    k = length(col)
    num = length(unique(col))
    while num < k
        keys = [(col[v], sort!(Edge[(c, col[w]) for (w, c) in succ[v]]),
                         sort!(Edge[(c, col[w]) for (w, c) in pred[v]])) for v in 1:k]
        col = ranks(keys)
        next = maximum(col)
        next == num && break
        num = next
    end
    return col
end

function worse_prefix(path, best)
    for i in eachindex(path)
        i > length(best) && return true
        path[i] == best[i] || return isless(best[i], path[i])
    end
    return false
end

"""Order a colored digraph. Internal ids are one based, absent arcs have color 0."""
function canonical_order(colors::Vector{Int}, out::Relation, stats::RunStats=RunStats())
    n = length(colors)
    n == 0 && return Int[]
    succ = [sort!(Edge[e for e in row if e[2] != 0]) for row in out]
    pred = [Edge[] for _ in 1:n]
    for u in 1:n, (v, c) in succ[u]
        push!(pred[v], (u, c))
    end
    tw = twin_classes(colors, succ, pred)
    best = nothing
    winner = Int[]
    stack = [(stable_colors(colors, succ, pred), Vector{Int}[])]
    while !isempty(stack)
        col, prefix = pop!(stack)
        stats.ir_nodes += 1
        perm = sortperm(col)
        # Cell ranges, including the case where the initial colors have gaps.
        path = copy(prefix)
        sizes = Int[]
        target = 1:0
        first = 1
        for last in 1:n
            if last == n || col[perm[last+1]] != col[perm[first]]
                size = last - first + 1
                push!(sizes, size)
                if size > 1 && (isempty(target) || size < length(target))
                    target = first:last
                end
                first = last + 1
            end
        end
        push!(path, sizes)
        best !== nothing && worse_prefix(path, best[1]) && continue
        if isempty(target)
            key = (path, certificate(colors, succ, perm))
            if best === nothing || isless(key, best)
                best = key
                winner = perm
            end
            continue
        end
        seen = falses(n)
        for i in target
            v = perm[i]
            seen[tw[v]] && continue
            seen[tw[v]] = true
            # The chosen vertex precedes the rest of its cell.
            child = 2 .* col
            child[v] -= 1
            push!(stack, (stable_colors(child, succ, pred), path))
        end
    end
    return winner
end

# Vertices are ids in the original graph. Relation, colors and all search
# data below use dense local indices. The support is undirected but the
# colors of opposite arcs may differ.
function complete(vertices::Vector{Int}, colors::Vector{Int}, relation::Relation,
                  stats::RunStats, check::Trace)
    k = length(vertices)
    parts = Vector{Int}[]
    seen = falses(k)
    for start in 1:k
        seen[start] && continue
        seen[start] = true
        part = [start]
        for u in part
            for (v, _) in relation[u]
                if !seen[v]
                    seen[v] = true
                    push!(part, v)
                end
            end
        end
        push!(parts, part)
    end
    sizes = sort!(length.(parts))
    check("component sizes", sizes)
    stats.residual = k
    stats.components = length(sizes)
    stats.largest = isempty(sizes) ? 0 : sizes[end]
    k == 0 && return Int[]

    pos = zeros(Int, k)
    records = Tuple{Int,Certificate,Vector{Int}}[]
    for part in parts
        for (i, u) in enumerate(part)
            pos[u] = i
        end
        labels = colors[part]
        arcs = [Edge[(pos[w], c) for (w, c) in relation[u]] for u in part]
        if length(part) == 1
            order = [1]
        elseif allunique(labels)
            order = sortperm(labels)
        else
            stats.ir_calls += 1
            order = canonical_order(labels, arcs, stats)
        end
        # Retain global ranks, not just a local ordering of the colors.
        push!(records, (length(part), certificate(labels, arcs, order), vertices[part[order]]))
    end
    sort!(records; by=r -> (r[1], r[2]))
    result = sizehint!(Int[], k)
    for (_, _, seq) in records
        append!(result, seq)
    end
    return result
end
