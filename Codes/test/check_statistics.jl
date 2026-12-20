#!/usr/bin/env julia
# Rebuild the estimates from integer elapsed times without importing summarize.jl.
include("../src/GraphLinear.jl")
include("../src/samples.jl")
include("../src/records.jl")
using .Records, .Samples, Statistics, Random
pint(x) = parse(Int,x)
pfloat(x) = parse(Float64,x)
function check(dir)
    raw = read_table(joinpath(dir,"raw.csv"))
    summary = read_table(joinpath(dir,"summary.csv"))
    paired = read_table(joinpath(dir,"paired.csv"))
    rows = filter(r->r.status=="ok",raw)
    times = Dict{Tuple{String,Int,Float64,String,Int},Vector{Float64}}()
    for r in rows
        key = (r.format,pint(r.n),pfloat(r.c),r.group,pint(r.id))
        push!(get!(Vector{Float64},times,key),pint(r.elapsed_ns)/pint(r.batch))
    end
    avgs = Dict(k=>mean(t) for (k,t) in times)
    means = Dict{Tuple{String,Int,Float64,String},Float64}()
    boot = Dict{Tuple{String,Int,Float64,String},Vector{Float64}}()
    total = 0
    for r in summary
        fmt,n,c,group,N = r.format,pint(r.n),pfloat(r.c),r.group,pint(r.planned)
        key = (fmt,n,c,group)
        ids = [id for id in 1:N if haskey(avgs,(key...,id))]
        @assert length(ids)==pint(r.samples)
        total += length(ids)
        isempty(ids) && continue
        t = [avgs[(key...,id)] for id in ids]
        means[key] = mean(t)
        @assert mean(t) ≈ pfloat(r.mean_ns)
        @assert median(t) ≈ pfloat(r.median_ns)
        @assert quantile(t,0.9) ≈ pfloat(r.p90_ns)
        @assert maximum(t) ≈ pfloat(r.max_ns)
        @assert mean(t)/n ≈ pfloat(r.ns_per_vertex)
        if N==1
            @assert isempty(r.lo95_ns) && isempty(r.hi95_ns)
            continue
        end
        rng = Xoshiro(streams(20261223,n,round(Int,2*c),1).g)
        idx = rand(rng,1:N,N,2000)
        distribution = [mean([avgs[(key...,id)] for id in column if id in ids])
                        for column in eachcol(idx)]
        boot[key] = distribution
        draws = filter(isfinite,distribution)
        @assert length(draws)==pint(r.valid_draws)
        @assert quantile(draws,0.025) ≈ pfloat(r.lo95_ns)
        @assert quantile(draws,0.975) ≈ pfloat(r.hi95_ns)
    end
    @assert total==length(times)
    for r in summary
        isempty(r.doubling) && continue
        n = pint(r.n)
        key_at(v) = (r.format,v,pfloat(r.c),r.group)
        @assert means[key_at(n)]/means[key_at(n÷2)] ≈ pfloat(r.doubling)
        if !isempty(r.doubling_lo95)
            draws = filter(isfinite,boot[key_at(n)]./boot[key_at(n÷2)])
            @assert quantile(draws,0.025) ≈ pfloat(r.doubling_lo95)
            @assert quantile(draws,0.975) ≈ pfloat(r.doubling_hi95)
        end
    end
    for r in paired
        idx = 1:pint(r.planned)
        sample(g,i) = (r.format,pint(r.n),pfloat(r.c),g,i)
        ids = filter(i->haskey(avgs,sample(r.group,i)),idx)
        @assert length(ids)==pint(r.pairs)
        isempty(ids) && continue
        pairmean(g) = mean(avgs[sample(g,i)] for i in ids)
        @assert pairmean(r.group)/pairmean("A") ≈ pfloat(r.ratio)
    end
    println("PASS $(basename(dir))  $(length(rows)) valid timings, $(length(summary)) cells, ",
            "$(length(paired)) paired ratios and all available mean / doubling intervals")
end
isempty(ARGS) && error("usage: julia test/check_statistics.jl STAGE_DIR ...")
foreach(check,ARGS)
