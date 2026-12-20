#!/usr/bin/env julia
# Add two sizes using exactly the timing and generation code of the original run.
# julia --startup-file=no --threads=1 --gcthreads=1 extend.jl preflight|formal results
include("benchmark.jl")

function extension(stage,rootdir)
    stage in (:preflight,:formal) || error("expected preflight or formal")
    @assert Threads.nthreads()==1 && Threads.nthreads(:interactive)==0 &&
            Threads.ngcthreads()==1 && get(ENV,"OPENBLAS_NUM_THREADS","")=="1"
    prior = joinpath(rootdir,"formal")
    isfile(joinpath(prior,"COMPLETE")) || error("completed original grid required")
    @assert sort!(unique(parse(Int,d.n) for d in read_table(joinpath(prior,"design.csv")))) == 2 .^ (10:18)
    samples,reps = stage===:preflight ? (1,1) : (30,3)
    root = ROOTS[stage]
    rng = Xoshiro(gridseed(root))
    grid = stage===:preflight ?
        [(2^k,l) for k in 19:20 for l in shuffle(rng,collect(LEVELS))] :
        shuffle!(rng,[(2^k,l) for k in 19:20 for l in LEVELS])
    base = joinpath(rootdir,"extended")
    dir = joinpath(base,stage===:preflight ? "preflight" : "supplement")
    stage===:formal && !isfile(joinpath(base,"preflight","COMPLETE")) &&
        error("complete the large-size preflight first")
    ispath(dir) && error("refusing to overwrite $dir")
    mkpath(dir)
    mkdir(joinpath(dir,"inputs"))
    mkdir(joinpath(dir,"answers"))
    snapshot(dir)
    @assert read(joinpath(dir,"source.sha256")) == read(joinpath(prior,"source.sha256"))
    cp(@__FILE__,joinpath(dir,"snapshot","extend.jl"))
    open(joinpath(dir,"driver.sha256"),"w") do io
        println(io,bytes2hex(open(sha256,@__FILE__)),"  snapshot/extend.jl")
    end
    environment(dir,stage,root,20,samples,reps)
    batches = freeze_grid(dir,grid,stage,rootdir,reps,samples)
    @assert all(==(1),values(batches))
    println("Julia $VERSION, stage=$stage, added grid=$grid, warming up")
    flush(stdout)
    warmup()
    run_grid!(dir,stage,grid,root,reps,samples,batches)
end

if abspath(PROGRAM_FILE)==@__FILE__
    length(ARGS)==2 || error("usage: julia extend.jl preflight|formal ROOT")
    extension(Symbol(ARGS[1]),ARGS[2])
end
