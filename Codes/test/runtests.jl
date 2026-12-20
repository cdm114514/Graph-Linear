# No Julia packages needed. Optional argument is a separate --edges oracle.
include("../src/GraphLinear.jl")
using .GraphLinear
include("../src/samples.jl")
using .Samples
using Random
const GL = GraphLinear
const Edge = GL.Edge

function check_pair(g,h,answer,mode)
    stats = GL.PairStats()
    r = compare(g,h;mode,stats)
    @assert answer === nothing || answer == r.isomorphic
    @assert r.isomorphic == (r.mapping !== nothing)
    @assert !r.isomorphic || verify_mapping(g,h,r.mapping)
    check_result(RawGraph(g.n,edge_list(g)),RawGraph(h.n,edge_list(h)),r,:unknown)
    @assert canonicalize(g;mode) == r.canonical
    @assert (canonicalize(h;mode).edges == r.canonical.edges && g.n == h.n) == r.isomorphic
    return r.isomorphic,stats
end

function bad_input(f,s)
    try
        f(IOBuffer(s))
    catch err
        err isa ArgumentError || rethrow()
        return
    end
    error("unexpectedly accepted $(repr(s))")
end

function interfaces()
    root = normpath(joinpath(@__DIR__,"..",".."))
    examples = joinpath(root,".work","examples")
    isdir(examples) || (examples = joinpath(root,"examples"))
    input(file) = IOBuffer(read(joinpath(examples,file)))
    path = read_graph(input("path.txt"))
    @assert edge_list(path) == edge_list(read_rows(input("path.rows")))
    @assert read_graph(IOBuffer("\n2 1\n\n0 1\n\n")).m == 1
    for mode in MODES
        r = solve(input("path.txt"),input("renamed.txt");mode)
        @assert r.isomorphic && verify_mapping(path,read_graph(input("renamed.txt")),r.mapping)
        @assert r.canonical == canonicalize(path;mode)
        @assert !solve(input("path.txt"),input("switched.txt");mode).isomorphic
        @assert solve(input("path.rows"),input("path.rows");fmt=:rows,mode).isomorphic
    end
    @assert String(json_bytes((v=[(0,1)],ok=true,mapping=nothing))) ==
        "{\"v\":[[0,1]],\"ok\":true,\"mapping\":null}"
    for s in ("","\n","-1\n","0 1\n","5 -1\n","2 0 1","3\n1", "2\nx 0",
              "2\n1 1","2\n-1 0","2\n1 2","2\n0 1\n1 0","3 1\n","3 0\n0 1")
        bad_input(read_graph,s)
    end
    for s in ("", "0 0", "-1", "3\n0\n", "1\n1 0", "2\n1 1\n0",
              "2\n0\n1 2","2\n2 1 1\n1 0","2\n1 1\n1 0\nx","1\n2")
        bad_input(read_rows,s)
    end
    for (fmt,g,h,reason) in [
        (:edges,"2\n","3\n0 1\n","order or declared size"),
        (:edges,"2\n","2 1\n0 1\n","order or declared size"),
        (:edges,"3\n","3\n0 1\n1 2\n","excess edge"),
        (:rows,"2\n0\n0\n","2\n1 1\n1 0\n","excess neighbor entries"),
        (:rows,"1\n0\n","2\n0\n0\n","order")]
        st, buf = GL.PairStats(),IOBuffer(h)
        r = solve(IOBuffer(g),buf;fmt,early_stop=true,stats=st)
        @assert !r.isomorphic && r.mapping === nothing && !eof(buf)
        @assert st.rejected_by == reason && r.canonical.n == parse(Int,g[1:1])
        @assert r == solve(IOBuffer(g),IOBuffer(h);fmt)
    end
    @assert !verify_mapping(path,path,[0,1,2,3,4,4])
    @assert !verify_mapping(path,path,[0,1,2,4,3,5])
    @assert !verify_mapping(path,path,[0,1,2,3,4,6])
    println("PASS file formats, examples, invalid inputs, early stop, JSON and witness rejection")
end

function orbits(n,edges)
    # Enumerate the symmetric group directly, and propagate one representative
    # to all its labeled copies. No canonical labels are used here.
    p = collect(0:n-1)
    bit = Dict(e=>1<<(i-1) for (i,e) in enumerate(edges))
    transforms = Vector{Int}[]
    function visit(i)
        if i>n
            push!(transforms,[bit[minmax(p[u+1],p[v+1])] for (u,v) in edges])
        else
            for j in i:n
                p[i],p[j] = p[j],p[i]
                visit(i+1)
                p[i],p[j] = p[j],p[i]
            end
        end
    end
    visit(1)
    @assert length(transforms)==factorial(n)
    owner = zeros(Int,1<<length(edges))
    classes = 0
    for mask in 0:length(owner)-1
        owner[mask+1] == 0 || continue
        classes += 1
        indices = findall(i->isodd(mask>>(i-1)),eachindex(edges))
        for t in transforms
            image = sum((t[i] for i in indices);init=0)
            @assert owner[image+1] in (0,classes)
            owner[image+1] = classes
        end
    end
    return owner,classes
end

function exhaustive()
    total = 0
    for n in 0:6
        all = Edge[(u,v) for v in 1:n-1 for u in 0:v-1]
        owner,k = orbits(n,all)
        @assert k == (1,1,2,4,11,34,156)[n+1]
        for mode in MODES
            codes = Dict{Int,Vector{Edge}}()
            for (index,id) in enumerate(owner)
                es = Edge[e for (i,e) in enumerate(all) if isodd((index-1)>>(i-1))]
                c = canonicalize(Graph(n,es);mode)
                @assert isperm(c.label .+ 1) && c.n == n && c.m == length(es)
                @assert c.edges == sort!([minmax(c.label[u+1],c.label[v+1]) for (u,v) in es])
                @assert get!(codes,id,c.edges) == c.edges (mode,n,index)
                total += 1
            end
            @assert length(unique(collect(values(codes)))) == k
        end
        println("PASS n=$n labeled=$(length(owner)) classes=$k all four modes")
        flush(stdout)
    end
    println("PASS $total exhaustive canonicalizations")
end

cycle(n,b=0) = Edge[(b+i,b+mod(i+1,n)) for i in 0:n-1]
clique(n) = Edge[(i,j) for i in 0:n-1 for j in i+1:n-1]
function examples()
    rng = Xoshiro(314159)
    prism = [cycle(3);cycle(3,3);[(i,i+3) for i in 0:2]]
    bipart = [(a,b) for a in 0:2 for b in 3:5]
    loops = [cycle(4);cycle(4,4);[(0,4),(0,8),(8,4),(0,9),(9,10),(10,4),(1,11),(10,12),(12,13)]]
    necklace = [cycle(12);[(i,12+i) for i in 1:2:11]]
    rook = [(i,j) for (i,j) in clique(16) if i÷4==j÷4 || i%4==j%4]
    steps = [(1,0),(3,0),(0,1),(0,3),(1,1),(3,3)]
    shr = [(i,j) for (i,j) in clique(16) if (mod(i÷4-j÷4,4),mod(i-j,4)) in steps]
    for mode in MODES
        for (n,es) in [(0,Edge[]),(1,Edge[]),(6,prism),(6,bipart),(14,loops),
                (24,necklace),(9,cycle(9)),(11,clique(11)),(16,shr),
                (15,[(i,i+1) for i in 0:2:13])]
            for _ in 1:3
                check_pair(Graph(n,es),Graph(first(shuffled(n,es,rng))),true,mode)
            end
        end
        for (n,x,y) in [(6,cycle(6),[cycle(3);cycle(3,3)]),(6,prism,bipart),(16,rook,shr)]
            g,h = Graph(n,x),Graph(n,y)
            @assert length.(g.adj)==length.(h.adj)
            check_pair(g,h,false,mode)
        end
        check_pair(Graph(5,[]),Graph(4,[]),false,mode)
        check_pair(Graph(4,[]),Graph(4,[(0,1)]),false,mode)
    end
    es = [(i,i+1) for i in 0:4998]
    check_pair(Graph(5000,es),Graph(first(shuffled(5000,es,rng))),true,:auto)
    println("PASS long path, bicenters, cycles with trees, loops and parallel paths, regular pairs and complements")
end

function routes()
    rng = Xoshiro(10561)
    seen = Set{Symbol}()
    for (n,p) in ((1500,3/1500),(2500,3/2500),(2200,6/2200),(1600,10/1600),
                  (256,1/3),(300,1-1/300),(700,1/700))
        edges = binomial_edges(n,p,rng)
        _,st = check_pair(Graph(n,edges),Graph(first(shuffled(n,edges,rng))),true,:auto)
        x = st.G
        push!(seen,x.route)
        x.complement && push!(seen,:complement)
        !isempty(x.decline) && push!(seen,:decline)
        x.seeds>0 && push!(seen,:seeds)
        x.selected_rounds>0 && push!(seen,:selection)
    end
    @assert seen == Set((:kernel,:refine,:complement,:decline,:seeds,:selection)) seen
    es = [clique(4); [(0,v) for v in 4:246]]
    _,st = check_pair(Graph(250,es),Graph(first(shuffled(250,es,rng))),true,:paper)
    @assert st.G.route == :full && st.G.decline == "ball budget" && st.G.ir_calls>0
    println("PASS all routes including forced full search")
end

function slow_messages(arcs,dest,seeds,reach)
    inf = (typemax(Int),0)
    best = fill(inf,length(dest))
    for (name,root) in enumerate(seeds)
        seen = falses(length(dest))
        q = [(a,1) for a in arcs[root]]
        for (a,d) in q
            seen[a] && continue
            seen[a] = true
            best[a] = min(best[a],(d,name))
            d >= reach && continue
            for b in arcs[dest[a]]
                b == GL.opposite(a) || push!(q,(b,d+1))
            end
        end
    end
    out = fill((1,0,0,0,0),length(arcs))
    for i in eachindex(arcs)
        values = sort!([best[GL.opposite(a)] for a in arcs[i] if best[GL.opposite(a)] != inf])
        append!(values,[(0,0),(0,0)])
        out[i] = (1,values[1]...,values[2]...)
    end
    for (name,v) in enumerate(seeds)
        out[v] = (0,name,0,0,0)
    end
    return out
end

function aux(trials)
    rng = Xoshiro(1601)
    for size in 1:9, i in 0:3^size-1
        word = digits(i;base=3,pad=size)
        @assert circshift(word,1-GL.rotation(word)) == minimum(circshift(word,k) for k in 1:size)
    end
    function key(colors,mat)
        rel = [Edge[(j,mat[i,j]) for j in axes(mat,2) if mat[i,j]>0] for i in axes(mat,1)]
        p = GL.canonical_order(colors,rel)
        @assert isperm(p)
        return (colors[p],mat[p,p])
    end
    for _ in 1:trials
        n = rand(rng,1:14)
        mat = [rand(rng)<0.4 ? rand(rng,1:4) : 0 for _ in 1:n,_ in 1:n]
        c = rand(rng,1:3,n)
        p = randperm(rng,n)
        @assert key(c,mat) == key(c[p],mat[p,p])
        paths = GL.PathRecord[(rand(rng,1:n),rand(rng,1:n),Int[]) for _ in 1:rand(rng,0:4*n)]
        arcs,dest = GL.multigraph(n,paths)
        seeds,reach = randperm(rng,n)[1:rand(rng,0:n)],rand(rng,1:9)
        @assert GL.messages(arcs,dest,seeds,reach) == slow_messages(arcs,dest,seeds,reach)
    end
    println("PASS ternary rotations through length 9, $trials colored relations, $trials multigraph message checks")
end

function randomized(trials,oracle)
    rng = Xoshiro(83209)
    buf = IOBuffer()
    answers = Bool[]
    switched = 0
    for i in 1:trials
        n = rand(rng,6:94)
        p = (0.0,0.5/n,1/n,3/n,6/n,1/3,0.5,1-3/n,1.0)[mod1(i,9)]
        g = first(shuffled(n,binomial_edges(n,p,rng),rng))
        a = first(shuffled(n,g.edges,rng))
        b,cert = switch_pair(g,rng)
        c = first(shuffled(n,binomial_edges(n,p,rng),rng))
        cases = [(a,true,:A),(c,nothing,:C)]
        if b !== nothing
            h = first(shuffled(n,b,rng))
            @assert Samples.degree_product(Graph(h))-Samples.degree_product(Graph(g)) == cert.delta != 0
            push!(cases,(h,false,:B))
            switched += 1
        end
        for (h,known,group) in cases
            expected = known
            for mode in MODES
                ok,_ = check_pair(Graph(g),Graph(h),expected,mode)
                expected = ok
            end
            push!(answers,expected)
            if oracle !== nothing
                write(buf,text_input(g;size_header=true),text_input(h;size_header=true))
            end
        end
    end
    println("PASS $(length(answers)) random pairs in four modes, $(count(answers)) positives and $switched certified switches")
    if oracle !== nothing
        lines = readlines(pipeline(`$oracle --edges`;stdin=seekstart(buf)))
        replies = [first(split(line)) for line in lines]
        @assert all(x -> x in ("YES","NO"),replies)
        @assert (replies .== "YES") == answers
        println("PASS all $(length(answers)) decisions independently confirmed by --edges")
    end
    for level in LEVELS, id in 1:3
        data = sample_graphs(20261219,1024,level,id)
        check_input(data)
        buf = IOBuffer()
        for g in (data.G,values(data.H)...,nothing)
            write_record(buf,g)
        end
        seekstart(buf)
        for g in (data.G,values(data.H)...,nothing)
            raw = read_record(buf)
            @assert g === nothing ? raw === nothing : (g.n == raw.n && g.edges == raw.edges)
        end
        @assert eof(buf)
    end
    println("PASS generation, switch certificates, exact input archive and missing-switch sentinel")
end

println("Julia $VERSION, threads=$(Threads.nthreads()), GC=$(Threads.ngcthreads())")
interfaces()
examples()
routes()
aux(1000)
exhaustive()
randomized(360,isempty(ARGS) ? nothing : only(ARGS))
println("ALL CHECKS PASSED")
