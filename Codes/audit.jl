#!/usr/bin/env julia
# Audit the archive after timing. No performance statistics are taken here.
# Regeneration requires the same Julia RNG version. replay.jl needs no RNG.
include("replay.jl")
using Random, SHA

asint(x) = parse(Int,x)
function verify_source(dir)
    for row in eachline(joinpath(dir,"source.sha256"))
        digest,path = split(row,"  ";limit=2)
        @assert bytes2hex(open(sha256,joinpath(dir,path)))==digest
    end
end

function verify_sample(r,data,saved,timings)
    n,l,id = asint(r.n),round(Int,2*parse(Float64,r.c)),asint(r.id)
    root = asint(first(timings).root_seed)
    stage = first(timings).stage
    @assert stem(n,l)==r.file
    generated = sample_graphs(root,n,l,id)
    @assert Tuple(asint(r[k]) for k in seedfields) == values(generated.seeds)
    @assert Tuple(asint(r[k]) for k in keys(generated.switch)) == values(generated.switch)
    @assert data.G.n==n && data.G.edges==generated.G.edges && length(data.G.edges)==asint(r.m_g)
    check_input(generated)
    seen = Set{Tuple{Symbol,Symbol,Int}}()
    for group in GROUPS
        actual,reference = data.H[group],generated.H[group]
        if actual===nothing
            @assert group===:B && reference===nothing && !haskey(saved,group) && isempty(r.m_b)
            continue
        end
        @assert actual.n==n && actual.edges==reference.edges && haskey(saved,group)
        @assert length(actual.edges) == asint(r[Symbol("m_",lowercase(string(group)))])
        check_result(data.G,actual,saved[group],group)
        @assert saved[group].canonical == saved[:A].canonical
    end
    for t in timings
        @assert (t.n,t.c,t.id,t.grid_index,t.m_g,t.switch_delta)==(r.n,r.c,r.id,r.grid_index,r.m_g,r.delta)
        @assert all(k->t[k]==r[k],seedfields)
        group,fmt = Symbol(t.group),Symbol(t.format)
        seed = groupseed(generated.seeds,fmt)
        @assert asint(t.group_order_seed)==seed
        @assert shuffle(Xoshiro(seed),collect(GROUPS))[asint(t.group_order)]==group
        if data.H[group]===nothing
            @assert t.status=="no_switch" && group==:B
            continue
        end
        @assert t.status in ("jit","ok") && string(saved[group].isomorphic)==t.isomorphic
        @assert asint(t.m_h)==length(data.H[group].edges)
        if t.status=="ok"
            k = (fmt,group,asint(t.repeat))
            @assert !(k in seen)
            push!(seen,k)
        end
    end
    formats = stage=="pilot" ? (:words,:text_json) : (:words,)
    repeats = stage=="preflight" ? 1 : 3
    @assert seen==Set((f,g,i) for f in formats for g in keys(saved) for i in 1:repeats)
    # Independent C draws can be isomorphic. For negatives, count how often
    # edge counts or sorted degrees alone furnish an independent certificate.
    cg,ch = data.G,data.H.C
    by_size = length(cg.edges)!=length(ch.edges)
    by_degree = !by_size && sort!(length.(Graph(cg).adj))!=sort!(length.(Graph(ch).adj))
    if by_size || by_degree
        @assert !saved[:C].isomorphic
    end
    return length(saved),count(x->x.isomorphic,values(saved)),by_size,by_degree,!saved[:C].isomorphic
end

function audit(dir)
    isfile(joinpath(dir,"COMPLETE")) || error("incomplete stage: $dir")
    verify_source(dir)
    rows = read_table(joinpath(dir,"samples.csv"))
    raw = read_table(joinpath(dir,"raw.csv"))
    ids = Dict{Tuple{String,String,String},Vector{Int}}()
    for (i,r) in enumerate(raw)
        push!(get!(Vector{Int},ids,(r.n,r.c,r.id)),i)
    end
    @assert length(ids)==length(rows) && allunique(r->(r.n,r.c,r.id),rows)
    @assert allunique([r[k] for r in rows for k in seedfields])
    count_pairs = count_yes = 0
    size_proofs = degree_proofs = independent_no = 0
    files = unique(getproperty.(rows,:file))
    @assert Set(readdir(joinpath(dir,"inputs"))) == Set(files.*".bin") ==
            Set(readdir(joinpath(dir,"answers")))
    for file in files
        open(joinpath(dir,"inputs",file*".bin")) do inp
            open(joinpath(dir,"answers",file*".bin")) do ans
                next = 1
                for r in rows
                    r.file==file || continue
                    @assert asint(r.id)==next && position(inp)==asint(r.input_offset)
                    @assert position(ans)==asint(r.answer_offset)
                    data,saved = read_sample(inp),read_answers(ans)
                    nr,yes,size_no,degree_no,no = verify_sample(r,data,saved,raw[ids[(r.n,r.c,r.id)]])
                    count_pairs += nr
                    count_yes += yes
                    size_proofs += size_no
                    degree_proofs += degree_no
                    independent_no += no
                    next += 1
                end
                @assert eof(inp) && eof(ans)
            end
        end
    end
    println("PASS $(basename(dir)) Julia $VERSION, source checksums and all input bytes regenerated from $(length(rows)) source seeds")
    println("PASS $count_pairs saved answers, $count_yes positive witnesses, all labels, negative switch certificates, offsets and $(length(raw)) timing rows")
    println("C negatives independently certified: $size_proofs by size, $degree_proofs by degree sequence, $(size_proofs+degree_proofs) of $independent_no total")
    flush(stdout)
end
if abspath(PROGRAM_FILE)==@__FILE__
    !isempty(ARGS) || error("usage: julia audit.jl STAGE_DIR ...")
    foreach(audit,ARGS)
end
