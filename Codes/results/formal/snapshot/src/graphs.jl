# Public edges and permutations are zero based. Internally all adjacency lists,
# vertex ids, colors and positions are one based.
struct Graph
    n::Int
    m::Int
    adj::Adjacency
end

function empty_rows(n::Int)
    n >= 0 || throw(ArgumentError("negative vertex count"))
    return [Int[] for _ in 1:n]
end

function add_edge!(adj::Adjacency, a::Int, b::Int)
    (0 <= a < length(adj) && 0 <= b < length(adj) && a != b) ||
        throw(ArgumentError("loop or invalid endpoint: $a $b"))
    push!(adj[a+1], b+1)
    push!(adj[b+1], a+1)
    return nothing
end

function check_rows!(adj::Adjacency)
    for row in adj
        length(row) < 2 && continue
        sort!(row)
        for j in 2:length(row)
            row[j] == row[j-1] && throw(ArgumentError("repeated edge or neighbor"))
        end
    end
end

"""Build an undirected simple graph from pairs of distinct ids in 0:n-1."""
function Graph(n::Int, edges)
    adj = empty_rows(n)
    m = 0
    for (u, v) in edges
        add_edge!(adj, u, v)
        m += 1
    end
    check_rows!(adj)
    return Graph(n, m, adj)
end

# A replayable array lets us size each row exactly. Both passes over the raw
# records, the sort and the duplicate checks are inside the timed operation.
function Graph(n::Int, edges::Vector{Edge})
    n >= 0 || throw(ArgumentError("negative vertex count"))
    remaining = zeros(Int,n)
    for (u,v) in edges
        (0 <= u < n && 0 <= v < n && u != v) ||
            throw(ArgumentError("loop or invalid endpoint: $u $v"))
        remaining[u+1] += 1
        remaining[v+1] += 1
    end
    adj = [Vector{Int}(undef,d) for d in remaining]
    for (a,b) in edges
        u, v = a+1, b+1
        adj[u][remaining[u]] = v
        adj[v][remaining[v]] = u
        remaining[u] -= 1
        remaining[v] -= 1
    end
    check_rows!(adj)
    return Graph(n,length(edges),adj)
end

edge_list(g::Graph) = Edge[(u-1, v-1) for u in 1:g.n for v in g.adj[u] if u < v]

function complement(adj::Adjacency)
    n = length(adj)
    out = empty_rows(n)
    marked = zeros(Int, n)
    for u in 1:n
        marked[u] = u
        for v in adj[u]
            marked[v] = u
        end
        sizehint!(out[u], n - 1 - length(adj[u]))
        for v in 1:n
            marked[v] == u || push!(out[u], v)
        end
    end
    return out
end

"""Check the zero-based permutation and every mapped edge in O(n + m)."""
function verify_mapping(g::Graph, h::Graph, mapping)
    mapping === nothing && return false
    g.n == h.n && g.m == h.m && length(mapping) == g.n || return false
    marked = zeros(Int, g.n)
    for w in mapping
        (0 <= w < g.n && marked[w+1] == 0) || return false
        marked[w+1] = -1
    end
    for u in 1:g.n
        for w in h.adj[mapping[u]+1]
            marked[w] = u
        end
        for v in g.adj[u]
            marked[mapping[v]+1] == u || return false
        end
    end
    return true
end

# Ordered, dense ranks of full records. A hash is never used as a certificate.
function ranks(keys::AbstractVector)
    out = Vector{Int}(undef, length(keys))
    order = sortperm(keys)
    k = 0
    for i in eachindex(order)
        if i == 1 || keys[order[i]] != keys[order[i-1]]
            k += 1
        end
        out[order[i]] = k
    end
    return out
end

function histogram(colors::Vector{Int})
    sizes = zeros(Int, maximum(colors; init=0))
    for c in colors
        sizes[c] += 1
    end
    return sizes
end

# Rank (old color, word) records. Colors are dense. Bucket by the integer
# first, then lexicographically compare words only in nonsingleton cells.
function rank_words(old::Vector{Int}, words::Adjacency)
    sizes = histogram(old)
    next = cumsum(sizes)
    order = Vector{Int}(undef,length(old))
    for (v,c) in enumerate(old)
        order[next[c]] = v
        next[c] -= 1
    end
    out = similar(old)
    k = 0
    for c in eachindex(sizes)
        lo, hi = next[c]+1, next[c]+sizes[c]
        if lo < hi
            sort!(view(order,lo:hi); by=i -> words[i])
        end
        for i in lo:hi
            if i == lo || words[order[i]] != words[order[i-1]]
                k += 1
            end
            out[order[i]] = k
        end
    end
    return out
end
