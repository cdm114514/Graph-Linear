using .GraphLinear
using .Samples
using .Records
using Random

# Exactly these kernels are timed. The word path materializes all output
# arrays. The text path also materializes all bytes of the JSON response.
function run_pair(g::RawGraph,h::RawGraph)
    st = GraphLinear.PairStats()
    result = compare(Graph(g),Graph(h);stats=st)
    return (result=result,stats=st,bytes=nothing)
end
function run_pair(g::Vector{UInt8},h::Vector{UInt8})
    st = GraphLinear.PairStats()
    result = solve(IOBuffer(g),IOBuffer(h);stats=st)
    return (result=result,stats=st,bytes=json_bytes(result))
end
@noinline run_batch(g,h,batch) = [run_pair(g,h) for _ in 1:batch]
measure(g,h,batch) = @timed run_batch(g,h,batch)
ns(t) = round(Int,t*1e9)
asinput(g,fmt) = fmt === :words ? g : text_input(g)

function warmup()
    # Disjoint from the pilot, the preflight and the formal grid.
    rng = Xoshiro(764183)
    for (n,p) in ((128,0.0),(128,0.5/128),(128,1/128),(512,3/512),(512,6/512),
                  (128,1/3),(60,0.98),(60,1.0),(16,-1.0),(24,-1.0))
        edges = p >= 0 ? binomial_edges(n,p,rng) :
            (n == 16 ? [(i,j) for i in 0:15 for j in i+1:15 if i÷4 == j÷4 || i%4 == j%4] :
            [(i,mod(i+1,n)) for i in 0:n-1])
        g = RawGraph(n,edges)
        other = first(shuffled(n,edges,rng))
        b,_ = switch_pair(g,rng)
        cases = RawGraph[other, RawGraph(n,binomial_edges(n,1/n,rng))]
        b !== nothing && push!(cases,RawGraph(n,b))
        for h in cases, fmt in (:words,:text_json)
            t = measure(asinput(g,fmt),asinput(h,fmt),1)
            check_result(g,h,t.value[1].result,h===other ? :A : :unknown)
        end
    end
    GC.gc()
end

function check_batch!(answers,group,g,h,t)
    first = t.value[1]
    if haskey(answers,group)
        @assert first.result == answers[group]
    else
        check_result(g,h,first.result,group)
        answers[group] = first.result
    end
    if first.bytes !== nothing
        @assert first.bytes == json_bytes(answers[group])
    end
    for v in t.value
        @assert v.result == answers[group] && v.bytes == first.bytes
        @assert v.stats.rejected_by == first.stats.rejected_by
    end
end

function raw_header(io)
    csvrow(io,:stage,:format,:mode,:grid_index,:n,:c,:p,:id,:group,:group_order,
           :root_seed,seedfields...,:group_order_seed,:m_g,:m_h,:switch_delta,
           :repeat,:attempt,:batch,:status,:elapsed_ns,:ns_per_call,:gc_ns,
           :compile_ns,:recompile_ns,:allocated_bytes,:maxrss_bytes,:json_bytes,
           :isomorphic,:rejected_by,statfields(:g)...,statfields(:h)...)
end

function run_measurements!(raw,answers,data,key,fmt,group,order,batch,replications)
    g,h = data.G,data.H[group]
    prefix = (key.stage,fmt,:auto,key.grid,key.n,key.level/2,key.level/(2*key.n),
              key.id,group,order,key.root,values(data.seeds)...,groupseed(data.seeds,fmt),
              length(g.edges),h===nothing ? nothing : length(h.edges),data.switch.delta)
    blank = (nothing for _ in 1:(10+2*length(Records.STATS)))
    if h === nothing
        @assert group == :B
        csvrow(raw,prefix...,0,0,0,:no_switch,blank...)
        return
    end
    x,y = asinput(g,fmt),asinput(h,fmt)
    for rep in 1:replications
        attempt = 0
        while true
            attempt += 1
            t = try
                timed = measure(x,y,batch)
                check_batch!(answers,group,g,h,timed)
                timed
            catch
                csvrow(raw,prefix...,rep,attempt,batch,:error,blank...)
                rethrow()
            end
            v = t.value[1]
            jit = t.compile_time>0 || t.recompile_time>0
            elapsed = ns(t.time)
            csvrow(raw,prefix...,rep,attempt,batch,jit ? :jit : :ok,
                   elapsed,elapsed/batch,ns(t.gctime),ns(t.compile_time),ns(t.recompile_time),
                   t.bytes,Sys.maxrss(),v.bytes === nothing ? nothing : length(v.bytes),
                   v.result.isomorphic,v.stats.rejected_by,
                   statvalues(v.stats.G)...,statvalues(v.stats.H)...)
            jit || break
            attempt < 10 || error("repeated JIT, inspect raw.csv")
        end
    end
end
