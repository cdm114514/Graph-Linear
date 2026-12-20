module Samples
using Random
using ..GraphLinear
using ..GraphLinear: Edge

export RawGraph, binomial_edges, shuffled, switch_pair, streams, sample_graphs,
       check_input, check_result, text_input, write_record, read_record, groupseed,
       GROUPS, LEVELS, gridseed

const GROUPS = (:A,:B,:C)
const LEVELS = (1,2,6,12)   # twice c, to keep filenames and stream ids integral

struct RawGraph
    n::Int
    edges::Vector{Edge}
end
GraphLinear.Graph(r::RawGraph) = Graph(r.n,r.edges)

# Disjoint integer slots, independent of the order of the grid or the presence
# of a valid switch. The low two decimal digits identify the RNG's purpose.
function streams(root::Int, n::Int, level::Int, sample::Int)
    @assert 0 < root < 100_000_000 && ispow2(n) && 0 <= trailing_zeros(n) < 99
    @assert 1 <= level <= 99 && 1 <= sample <= 999
    base = (((root*100+trailing_zeros(n))*100+level)*1000+sample)*100
    return (g=base+1, shuffle_g=base+2, a=base+3, switch=base+4, b=base+5,
            independent=base+6, c=base+7, order=base+8)
end
gridseed(root) = root * 1_000_000_000 + 999_999_999
groupseed(s,fmt) = s.order + (fmt == :words ? 0 : 1)

# Geometric skipping through the strict lower triangle, without conditioning
# on the number of edges, degrees or connectivity.
function binomial_edges(n::Int, p::Real, rng)
    n >= 0 && 0 <= p <= 1 || throw(ArgumentError("invalid G(n,p) parameters"))
    (p == 0 || n < 2) && return Edge[]
    p == 1 && return Edge[(i,j) for j in 1:n-1 for i in 0:j-1]
    edges = sizehint!(Edge[],ceil(Int,p*n*(n-1)/2))
    denom = log1p(-Float64(p))
    v, w = 1, -1
    while v < n
        gap = log1p(-rand(rng)) / denom
        gap >= n*(n-1)÷2 && break
        w += 1 + floor(Int,gap)
        while v < n && w >= v
            w -= v
            v += 1
        end
        v < n && push!(edges,(w,v))
    end
    return edges
end

function shuffled(n,edges,rng; relabel=true)
    perm = relabel ? randperm(rng,n) .- 1 : collect(0:n-1)
    out = Vector{Edge}(undef,length(edges))
    for (i,(u,v)) in enumerate(edges)
        a, b = perm[u+1], perm[v+1]
        out[i] = rand(rng,Bool) ? (b,a) : (a,b)
    end
    shuffle!(rng,out)
    return RawGraph(n,out), perm
end

function switch_pair(g::RawGraph,rng; attempts=100)
    edges = g.edges
    if length(edges) >= 2
        adj = Graph(g).adj
        for trial in 1:attempts
            i = rand(rng,eachindex(edges))
            j = rand(rng,1:length(edges)-1)
            j >= i && (j += 1)
            a,b = rand(rng,Bool) ? edges[i] : reverse(edges[i])
            u,v = rand(rng,Bool) ? edges[j] : reverse(edges[j])
            (a == u || a == v || b == u || b == v) && continue
            (u+1 in adj[a+1] || v+1 in adj[b+1]) && continue
            delta = (length(adj[a+1])-length(adj[v+1])) *
                    (length(adj[u+1])-length(adj[b+1]))
            delta == 0 && continue
            changed = copy(edges)
            changed[i], changed[j] = (a,u),(b,v)
            return changed, (trial=trial,i=i,j=j,a=a,b=b,u=u,v=v,delta=delta)
        end
    end
    return nothing, (trial=length(edges)<2 ? 0 : attempts,i=0,j=0,a=-1,b=-1,u=-1,v=-1,delta=0)
end

function sample_graphs(root,n,level,id)
    s = streams(root,n,level,id)
    p = level/(2*n)
    original = binomial_edges(n,p,Xoshiro(s.g))
    g, _ = shuffled(n,original,Xoshiro(s.shuffle_g);relabel=false)
    a, witness = shuffled(n,g.edges,Xoshiro(s.a))
    changed, cert = switch_pair(g,Xoshiro(s.switch))
    b = changed === nothing ? nothing : first(shuffled(n,changed,Xoshiro(s.b)))
    other = binomial_edges(n,p,Xoshiro(s.independent))
    c, _ = shuffled(n,other,Xoshiro(s.c))
    return (G=g,H=(A=a,B=b,C=c),seeds=s,switch=cert,witness=witness)
end

function degree_product(g::Graph)
    return sum((length(g.adj[u])*length(g.adj[v])
               for u in 1:g.n for v in g.adj[u] if v>u);init=0)
end

# Outside the timer. In particular, recompute the invariant on the permuted
# graphs from scratch, independently of the formula used to choose the switch.
function check_input(data)
    g = Graph(data.G)
    @assert verify_mapping(g, Graph(data.H.A),data.witness)
    if data.H.B !== nothing
        b = Graph(data.H.B)
        @assert b.n == g.n && b.m == g.m
        @assert sort!(length.(b.adj)) == sort!(length.(g.adj))
        @assert degree_product(b)-degree_product(g) == data.switch.delta != 0
    else
        @assert data.switch.delta == 0
    end
    @assert Graph(data.H.C).n == g.n
    return nothing
end

# Independent comparison by sorting the relabeled input, not the counting
# passes from the solver. For a YES, also compare the entire mapped edge set.
function check_result(g::RawGraph,h::RawGraph,result,group)
    can = result.canonical
    @assert can.n == g.n && can.m == length(g.edges) && length(can.label) == g.n
    @assert isperm(can.label .+ 1)
    mapped(e,p) = minmax(p[e[1]+1],p[e[2]+1])
    @assert sort!([mapped(e,can.label) for e in g.edges]) == can.edges
    group == :A && @assert result.isomorphic
    group == :B && @assert !result.isomorphic
    if result.isomorphic
        f = result.mapping
        @assert h.n == g.n && length(f) == g.n && isperm(f .+ 1)
        @assert sort!([mapped(e,f) for e in g.edges]) == sort!([minmax(e...) for e in h.edges])
    else
        @assert result.mapping === nothing
    end
    return nothing
end

function text_input(g::RawGraph; size_header=false)
    io = IOBuffer()
    size_header ? println(io,g.n,' ',length(g.edges)) : println(io,g.n)
    for (u,v) in g.edges
        println(io,u,' ',v)
    end
    return take!(io)
end

# Archive exact ordered, oriented inputs independently of the Julia RNG.
# Four records per sample, always G, A, B, C. A missing B has two 0xffffffff
# words. The byte order is explicitly little endian.
function write_record(io,g::Union{Nothing,RawGraph})
    if g === nothing
        write(io,typemax(UInt32),typemax(UInt32))
        return
    end
    write(io,htol(UInt32(g.n)),htol(UInt32(length(g.edges))))
    buf = Vector{UInt32}(undef,2*length(g.edges))
    for (i,(u,v)) in enumerate(g.edges)
        buf[2*i-1],buf[2*i] = htol(UInt32(u)),htol(UInt32(v))
    end
    write(io,buf)
    return nothing
end

function read_record(io)
    n = ltoh(read(io,UInt32))
    m = ltoh(read(io,UInt32))
    n == m == typemax(UInt32) && return nothing
    m <= UInt64(n)*(Int(n)-1)÷2 || error("invalid archive record")
    buf = read!(io,Vector{UInt32}(undef,2*Int(m)))
    edges = Edge[(Int(ltoh(buf[2*i-1])),Int(ltoh(buf[2*i]))) for i in 1:Int(m)]
    return RawGraph(Int(n),edges)
end
end # module
