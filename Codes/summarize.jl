#!/usr/bin/env julia
# Summarize one completed stage. All statistics, including confidence intervals,
# are computed here, before plotting. No package installation is required.
include("src/GraphLinear.jl")
include("src/samples.jl")
include("src/records.jl")
using .Samples, .Records, Random
const B = 2000
const BS_SEED = 20261223
const Key = Tuple{Int,Int,Symbol,Symbol}
const SampleKey = Tuple{Int,Int,Symbol,Symbol,Int}
int(s) = parse(Int,s)
num(s) = parse(Float64,s)
level(s) = round(Int,2*num(s))
avg(v) = sum(v)/length(v)
function percentile(values,p)
    isempty(values) && return nothing
    a = sort(values)
    j = 1+(length(a)-1)*p
    lo,hi = floor(Int,j),ceil(Int,j)
    return a[lo]+(j-lo)*(a[hi]-a[lo])
end
ci(x) = (percentile(x,0.025),percentile(x,0.975))
function paired_ratio(x,y,indices)
    num = den = 0.0
    for i in indices
        if isfinite(x[i]) && isfinite(y[i])
            num += x[i]
            den += y[i]
        end
    end
    return den == 0.0 ? NaN : num/den
end

function collapse(raw,design,stage)
    formats = stage == "pilot" ? (:words,:text_json) : (:words,)
    first = Dict{SampleKey,Any}()
    groups = Dict{SampleKey,Vector{Int}}()
    jit = Dict{SampleKey,Int}()
    skipped = Set{SampleKey}()
    for (i,r) in enumerate(raw)
        @assert r.stage == stage && r.mode == "auto" && Symbol(r.format) in formats
        k = (int(r.n),level(r.c),Symbol(r.format),Symbol(r.group),int(r.id))
        if r.status=="jit"
            @assert int(r.compile_ns)>0 || int(r.recompile_ns)>0
            jit[k] = get(jit,k,0)+1
        elseif r.status=="no_switch"
            @assert r.group=="B" && !(k in skipped)
            push!(skipped,k)
        else
            @assert r.status=="ok" && int(r.compile_ns)==int(r.recompile_ns)==0
            @assert num(r.ns_per_call) == int(r.elapsed_ns)/int(r.batch) > 0
            @assert 0 <= int(r.gc_ns) && int(r.allocated_bytes)>=0
            @assert num(r.p) == num(r.c)/int(r.n)
            @assert r.group!="A" || r.isomorphic=="true"
            @assert r.group!="B" || (r.isomorphic=="false" && int(r.switch_delta)!=0)
            @assert (r.isomorphic=="true") == isempty(r.rejected_by)
            push!(get!(Vector{Int},groups,k),i)
            get!(first,k,r)
        end
    end
    stats = Dict{SampleKey,NamedTuple}()
    sizes = Dict{Tuple{Int,Int},Int}()
    expected = 0
    for d in design, f in formats
        n,l,g,N,R = int(d.n),level(d.c),Symbol(d.group),int(d.graphs),int(d.repetitions)
        @assert get!(sizes,(n,l),N)==N && g in GROUPS
        for id in 1:N
            expected += 1
            k = (n,l,f,g,id)
            if k in skipped
                @assert !haskey(groups,k)
                continue
            end
            rows = raw[groups[k]]
            r = first[k]
            @assert length(rows)==R && int.(getproperty.(rows,:repeat))==collect(1:R)
            @assert all(x->x.batch==d.batch && x.grid_index==d.grid_index,rows)
            @assert all(x->(x.isomorphic,x.rejected_by,x.g_route,x.h_route,x.g_ir_nodes,x.h_ir_nodes)==
                           (r.isomorphic,r.rejected_by,r.g_route,r.h_route,r.g_ir_nodes,r.h_ir_nodes),rows)
            calls = sum(x->int(x.batch),rows)
            times = [num(x.ns_per_call) for x in rows]
            stats[k] = (time=avg(times),lo=minimum(times),hi=maximum(times),
                        gc=sum(x->int(x.gc_ns),rows)/calls,
                        alloc=sum(x->int(x.allocated_bytes),rows)/calls,
                        draws=R,calls=calls,jit=get(jit,k,0),row=r)
        end
    end
    @assert expected==length(groups)+length(skipped)
    @assert length(stats)==length(groups)
    @assert all(k -> haskey(stats,k),keys(jit))
    return sizes,formats,stats,skipped
end

# Reuse exactly the same source-graph indices for A, B, C and both formats.
# Draw independently in every (n,c) cell. Missing B is never replaced by a new G.
function bootstrap!(values,boots,pairs,sizes,formats,stats)
    for (n,l) in sort!(collect(keys(sizes)))
        N = sizes[(n,l)]
        rng = Xoshiro(streams(BS_SEED,n,l,1).g)
        idx = rand(rng,1:N,N,B)
        for f in formats
            for g in GROUPS
                key = (n,l,f,g)
                v = [haskey(stats,(key...,id)) ? stats[(key...,id)].time : NaN for id in 1:N]
                values[key] = v
                estimates = fill(NaN,B)
                if N>1
                    for j in 1:B
                        total = 0.0
                        seen = 0
                        for i in view(idx,:,j)
                            if isfinite(v[i])
                                total += v[i]
                                seen += 1
                            end
                        end
                        seen>0 && (estimates[j] = total/seen)
                    end
                end
                boots[key] = estimates
                if g !== :A
                    a = values[(n,l,f,:A)]
                    paired = count(i->isfinite(v[i]) && isfinite(a[i]),1:N)
                    ratio = paired_ratio(v,a,1:N)
                    dist = N>1 ? filter(isfinite,[paired_ratio(v,a,view(idx,:,j)) for j in 1:B]) : Float64[]
                    csvrow(pairs,f,n,l/2,g,:A,paired,N,paired==0 ? nothing : ratio,ci(dist)...,length(dist))
                end
            end
        end
    end
end

function ratio_to_previous(values,boots,key)
    n,l,f,g = key
    prev = (n÷2,l,f,g)
    isempty(filter(isfinite,get(values,prev,Float64[]))) && return (nothing,nothing,nothing)
    ratio = avg(filter(isfinite,values[key]))/avg(filter(isfinite,values[prev]))
    dist = filter(isfinite,boots[key]./boots[prev])
    return (ratio,ci(dist)...)
end

function report_cell(out,obs,counts,anomalies,key,values,boots,stats)
    n,l,f,g = key
    times = values[key]
    ids = findall(isfinite,times)
    N,M = length(times),length(ids)
    if M==0
        csvrow(out,f,n,l/2,l/(2*n),g,0,N,N,0,0,0,fill(nothing,21)...)
        return
    end
    v = times[ids]
    records = [stats[(key...,i)] for i in ids]
    mean = avg(v)
    mid,upper = percentile(v,0.5),percentile(v,0.9)
    dist = filter(isfinite,boots[key])
    lo,hi = ci(dist)
    gc = avg([s.gc for s in records])
    alloc = avg([s.alloc for s in records])
    calls = sum(s->s.calls,records)
    draws = sum(s->s.draws,records)
    jits = sum(s->s.jit,records)
    positive = count(s->s.row.isomorphic=="true",records)
    max_part = maximum(s->max(int(s.row.g_largest),int(s.row.h_largest)),records)
    ir_nodes = [int(s.row.g_ir_nodes)+int(s.row.h_ir_nodes) for s in records]
    csvrow(out,f,n,l/2,l/(2*n),g,M,N,N-M,draws,calls,jits,
           mean,lo,hi,mid,upper,maximum(v),mean/n,lo===nothing ? nothing : lo/n,
           hi===nothing ? nothing : hi/n,ratio_to_previous(values,boots,key)...,
           length(dist),positive,gc,gc/mean,alloc,alloc/n,max_part,maximum(ir_nodes),count(>(0),ir_nodes))
    reasons = Dict{NTuple{5,String},Int}()
    for (i,s) in zip(ids,records)
        r = s.row
        why = (r.g_route,r.g_decline,r.h_route,r.h_decline,r.rejected_by)
        reasons[why] = get(reasons,why,0)+1
        csvrow(obs,f,n,l/2,g,i,r.m_g,r.m_h,r.isomorphic,r.rejected_by,
               s.draws,r.batch,s.calls,s.jit,s.time,s.lo,s.hi,s.time/n,s.gc,s.alloc,
               r.g_route,r.g_decline,r.h_route,r.h_decline,r.g_largest,r.h_largest,
               r.g_ir_nodes,r.h_ir_nodes)
        if s.time >= 1.5*mid || s.jit>0 || s.gc>=s.time/2
            csvrow(anomalies,f,n,l/2,g,i,s.time>=1.5*mid ? "slow" : s.jit>0 ? "jit" : "gc",
                   s.time,s.time/mid,s.gc/s.time,s.jit,why...)
        end
    end
    for why in sort!(collect(keys(reasons)))
        csvrow(counts,f,n,l/2,g,why...,reasons[why],M,reasons[why]/M)
    end
end

# Descriptive only. Fit log(mean wall time) on log(n), using *all* measured
# sizes with equal weight. The interval resamples the original graphs.
function slope(x,y)
    xc = x .- avg(x)
    return sum(xc .* (y .- avg(y)))/sum(abs2,xc)
end
function report_scaling(io,formats,values,boots)
    for f in formats, l in LEVELS, g in GROUPS
        sizes = sort!([k[1] for k in keys(values) if k[2:end] == (l,f,g) && any(isfinite,values[k])])
        length(sizes)<2 && continue
        keys_for = [(n,l,f,g) for n in sizes]
        means = [avg(filter(isfinite,values[k])) for k in keys_for]
        per_vertex = means./sizes
        x = log.(sizes)
        exponent = slope(x,log.(means))
        sims = Float64[]
        for i in 1:B
            t = Float64[boots[k][i] for k in keys_for]
            all(isfinite,t) && push!(sims,slope(x,log.(t)))
        end
        csvrow(io,f,l/2,g,length(sizes),sizes[1],sizes[end],means[1],means[end],
               means[end]/means[1],per_vertex[1],per_vertex[end],per_vertex[end]/per_vertex[1],
               minimum(per_vertex),maximum(per_vertex),exponent,ci(sims)...)
    end
end

function diagnostics(io,values,stats)
    csvrow(io,:format,:n,:c,:samples,:kernel,:refine,:full,:kernel_share,:mean_edges,
           :mean_ns_per_vertex,:gc_ns_per_vertex,:gc_fraction,:other_ns_per_vertex,
           :bytes_per_vertex,:max_component,:pairs_with_ir,:kernel_mean_ns,:refine_mean_ns)
    for key in sort!(collect(keys(values));by=k->(k[3],k[2],k[1],k[4]))
        n,l,f,g = key
        g===:A || continue
        rec = [stats[(key...,id)] for id in eachindex(values[key])]
        N = length(rec)
        sets = [[s for s in rec if s.row.g_route==path] for path in ("kernel","refine","full")]
        @assert sum(length,sets)==N
        mean_time(set) = isempty(set) ? nothing : avg([s.time for s in set])
        t = mean_time(rec)
        gc = avg([s.gc for s in rec])
        csvrow(io,f,n,l/2,N,length.(sets)...,length(sets[1])/N,
               avg([int(s.row.m_g) for s in rec]),t/n,gc/n,gc/t,(t-gc)/n,
               avg([s.alloc for s in rec])/n,maximum(s->int(s.row.g_largest),rec),
               count(s->int(s.row.g_ir_nodes)>0,rec),mean_time(sets[1]),mean_time(sets[2]))
    end
end

function summarize(dir)
    isfile(joinpath(dir,"COMPLETE")) || error("incomplete grid: $dir")
    raw = read_table(joinpath(dir,"raw.csv"))
    design = read_table(joinpath(dir,"design.csv"))
    stage = raw[1].stage
    sizes,formats,stats,skipped = collapse(raw,design,stage)
    values,boots = Dict{Key,Vector{Float64}}(),Dict{Key,Vector{Float64}}()
    open(joinpath(dir,"paired.csv"),"w") do io
        csvrow(io,:format,:n,:c,:group,:reference,:pairs,:planned,:ratio,:lo95,:hi95,:valid_draws)
        bootstrap!(values,boots,io,sizes,formats,stats)
    end
    out,obs,counts,anomalies = [open(joinpath(dir,x*".csv"),"w")
                                 for x in ("summary","pairs","routes","anomalies")]
    try
        csvrow(out,:format,:n,:c,:p,:group,:samples,:planned,:missing,:timings,:calls,:jit,
               :mean_ns,:lo95_ns,:hi95_ns,:median_ns,:p90_ns,:max_ns,:ns_per_vertex,
               :vertex_lo95,:vertex_hi95,:doubling,:doubling_lo95,:doubling_hi95,
               :valid_draws,:positive,:gc_ns,:gc_fraction,:alloc_bytes,:bytes_per_vertex,
               :max_component,:max_ir_nodes,:pairs_with_ir)
        csvrow(obs,:format,:n,:c,:group,:id,:m_g,:m_h,:isomorphic,:rejected_by,:repeats,:batch,
               :calls,:jit,:mean_ns,:fastest_ns,:slowest_ns,:ns_per_vertex,:gc_ns,:alloc_bytes,
               :g_route,:g_decline,:h_route,:h_decline,:g_largest,:h_largest,:g_ir_nodes,:h_ir_nodes)
        csvrow(counts,:format,:n,:c,:group,:g_route,:g_decline,:h_route,:h_decline,
               :rejected_by,:pairs,:total,:share)
        csvrow(anomalies,:format,:n,:c,:group,:id,:flag,:mean_ns,:ratio_to_median,
               :gc_fraction,:jit,:g_route,:g_decline,:h_route,:h_decline,:rejected_by)
        for k in sort!(collect(skipped))
            n,l,f,g,id = k
            csvrow(anomalies,f,n,l/2,g,id,"no_switch",fill(nothing,9)...)
        end
        for f in formats, l in LEVELS, g in GROUPS
            for n in sort!([n for (n,c) in keys(sizes) if c==l])
                report_cell(out,obs,counts,anomalies,(n,l,f,g),values,boots,stats)
            end
        end
    finally
        foreach(close,(out,obs,counts,anomalies))
    end
    open(joinpath(dir,"scaling.csv"),"w") do io
        csvrow(io,:format,:c,:group,:sizes,:first_n,:last_n,:first_ns,:last_ns,
               :time_ratio,:first_per_vertex,:last_per_vertex,:per_vertex_ratio,
               :min_per_vertex,:max_per_vertex,:log_log_slope,:slope_lo95,:slope_hi95)
        report_scaling(io,formats,values,boots)
    end
    open(joinpath(dir,"diagnostics.csv"),"w") do io
        diagnostics(io,values,stats)
    end
    tables = Dict(x=>read_table(joinpath(dir,x*".csv")) for x in
            ("summary","pairs","paired","routes","anomalies","scaling"))
    @assert length(tables["pairs"]) == length(stats)
    @assert sum(r->int(r.pairs),tables["routes"]) == length(stats)
    @assert length(tables["summary"])==length(design)*length(formats)
    @assert sum(r->int(r.timings),tables["summary"]) == count(r->r.status=="ok",raw)
    @assert sum(r->int(r.missing),tables["summary"]) == length(skipped)
    println("$stage: $(sum(Base.values(sizes))) sources, $(length(stats)) pair/format results, ",
            "$(count(r->r.status=="ok",raw)) valid measurements, $(count(r->r.status=="jit",raw)) JIT retries, ",
            "$(length(skipped)) missing, $(sum(r->int(r.calls),tables["summary"])) calls")
end

if abspath(PROGRAM_FILE)==@__FILE__
    isempty(ARGS) && error("usage: julia summarize.jl results/pilot [results/preflight results/formal]")
    foreach(summarize,ARGS)
end
