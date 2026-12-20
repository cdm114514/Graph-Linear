module Records
using ..Samples
export csvrow, read_table, stem, write_answers, read_answers, write_sample, read_sample,
       statfields, statvalues, seedfields, status

stem(n,level) = "n$(n)_c2_$(level)"
const seedfields = (:seed_g,:seed_shuffle_g,:seed_a,:seed_switch,:seed_b,:seed_independent,:seed_c,:seed_order)
const STATS = (:route,:decline,:complement,:core,:branches,:paths,:cycles,:candidates,
               :seeds,:kernel_residual,:free_trees,:selected_rounds,:batches,:residual,
               :components,:largest,:ir_calls,:ir_nodes)
statfields(prefix) = (string(prefix,"_",f) for f in STATS)
statvalues(st) = (getfield(st,f) for f in STATS)

# Internal table dialect. All fields in the schema are simple numbers, ASCII
# tokens or controlled short diagnostic strings, never quoted free-form text.
function csvrow(io,fields...)
    for (i,x) in enumerate(fields)
        i>1 && print(io,',')
        if x isa AbstractString && any(c->c in (',','\r','\n','"'),x)
            error("unexpected CSV delimiter")
        end
        x === nothing || print(io,x)
    end
    println(io)
    flush(io)
end
function read_table(file)
    open(file) do io
        names = Tuple(Symbol.(split(readline(io),',')))
        @assert allunique(names)
        return [NamedTuple{names}(Tuple(String.(split(line,',';keepempty=true)))) for line in eachline(io)]
    end
end

function write_sample(io,data)
    for g in (data.G,data.H.A,data.H.B,data.H.C)
        write_record(io,g)
    end
    flush(io)
end
function read_sample(io)
    g,a,b,c = ntuple(_ -> read_record(io),4)
    return (G=g,H=(A=a,B=b,C=c))
end

status(r) = r === nothing ? 2 : Int(r.isomorphic)
function write_answers(io,answers)
    first = answers[:A].canonical
    write_record(io,RawGraph(first.n,first.edges))
    write(io,htol.(UInt32.(first.label)))
    for group in GROUPS
        r = get(answers,group,nothing)
        write(io,htol(UInt32(status(r))))
        if r !== nothing
            @assert r.canonical == first
            r.isomorphic && write(io,htol.(UInt32.(r.mapping)))
        end
    end
    flush(io)
end

function read_answers(io)
    g = read_record(io)
    permutation() = Int.(ltoh.(read!(io,Vector{UInt32}(undef,g.n))))
    can = (n=g.n,m=length(g.edges),label=permutation(),edges=g.edges)
    result = Dict{Symbol,Any}()
    for group in GROUPS
        flag = Int(ltoh(read(io,UInt32)))
        @assert flag in 0:2
        flag == 2 && continue
        result[group] = (canonical=can,isomorphic=flag==1,mapping=flag==1 ? permutation() : nothing)
    end
    return result
end
end # module
