#!/usr/bin/env julia
# julia --startup-file=no --threads=1 --gcthreads=1 benchmark.jl pilot|preflight|formal ROOT [MAX_EXP]
include("src/GraphLinear.jl")
include("src/samples.jl")
include("src/records.jl")
include("src/measure.jl")
using SHA, Dates

const ROOTS = (pilot=20261220,preflight=20261222,formal=20261221)
const TIMING_SOURCES = ["benchmark.jl"; joinpath.("src",["GraphLinear.jl","graphs.jl",
        "exact.jl","kernel.jl","solver.jl","io.jl","samples.jl","records.jl","measure.jl"])]
function snapshot(dir)
    top = joinpath(dir,"snapshot")
    mkpath(joinpath(top,"src"))
    open(joinpath(dir,"source.sha256"),"w") do io
        for file in TIMING_SOURCES
            path = joinpath(top,file)
            cp(joinpath(@__DIR__,file),path)
            println(io,bytes2hex(open(sha256,path)),"  snapshot/",file)
        end
    end
end
function environment(dir,stage,seed,maxexp,samples,reps)
    open(joinpath(dir,"environment.txt"),"w") do io
        println(io,"UTC start = ",now(UTC))
        println(io,"Julia = ",VERSION," (",Sys.BINDIR,")")
        println(io,"Julia threads = ",Threads.nthreads(),", interactive = ",Threads.nthreads(:interactive),
                ", GC = ",Threads.ngcthreads())
        println(io,"OPENBLAS_NUM_THREADS = ",ENV["OPENBLAS_NUM_THREADS"])
        println(io,"CPU = ",Sys.cpu_info()[1].model," / ",Sys.CPU_NAME)
        println(io,"OS = ",readchomp(`uname -sr`)," ",Sys.MACHINE)
        println(io,"RAM bytes = ",Sys.total_memory())
        if isfile("/proc/self/status")
            for line in eachline("/proc/self/status")
                startswith(line,"Cpus_allowed_list") && println(io,line)
            end
        end
        println(io,"Working directory = ",pwd())
        if isfile("/proc/self/cmdline")
            println(io,"Command = ",strip(replace(read("/proc/self/cmdline",String),'\0'=>' ')))
        end
        println(io,"stage = ",stage,", max exponent = ",maxexp,", G per cell = ",samples,", repeats = ",reps)
        println(io,"root seed = ",seed,", grid seed = ",gridseed(seed))
        println(io,"inputs and answers use unsigned 32-bit little-endian words, vertex ids start at 0")
    end
end

# Decide all formal batch sizes in advance, using only unbatched pilot calls.
# Interpolate in log time between neighboring pilot powers of four.
function freeze_grid(dir,grid,stage,rootdir,reps,samples)
    batches = Dict{Tuple{Int,Int,Symbol},Int}()
    times = Dict{Tuple{Int,Int,Symbol},Vector{Float64}}()
    if stage === :formal
        pilot = joinpath(rootdir,"pilot")
        isfile(joinpath(pilot,"COMPLETE")) || error("completed pilot required")
        read(joinpath(pilot,"source.sha256")) == read(joinpath(dir,"source.sha256")) ||
            error("benchmark source changed after pilot")
        for r in read_table(joinpath(pilot,"raw.csv"))
            r.status == "ok" && r.format == "words" || continue
            key = (parse(Int,r.n),round(Int,2*parse(Float64,r.c)),Symbol(r.group))
            push!(get!(Vector{Float64},times,key),parse(Float64,r.ns_per_call))
        end
    end
    function typical(n,l,g)
        t = get(times,(n,l,g),nothing)
        # No B instances in a pilot cell is possible for graphs without a switch.
        t === nothing && g === :B && return typical(n,l,:A)
        t === nothing && error("missing pilot cell")
        sort!(t)
        return (t[(length(t)+1)÷2]+t[(length(t)+2)÷2])/2
    end
    open(joinpath(dir,"design.csv"),"w") do io
        csvrow(io,:grid_index,:n,:c,:group,:graphs,:repetitions,:pilot_estimate_ns,:batch)
        for (i,(n,l)) in enumerate(grid), group in GROUPS
            est,batch = nothing,1
            if stage === :formal && n<=2^16
                est = iseven(trailing_zeros(n)) ? typical(n,l,group) :
                      sqrt(typical(n÷2,l,group)*typical(2*n,l,group))
                batch = max(1,ceil(Int,20_000_000/est))
            end
            csvrow(io,i,n,l/2,group,samples,reps,est,batch)
            batches[(n,l,group)] = batch
        end
    end
    return batches
end

function one_sample!(raw,index,inputs,outputs,key,batches,reps)
    (;stage,grid,n,level,root,id) = key
    data = sample_graphs(root,n,level,id)
    io_start = position(inputs)
    write_sample(inputs,data)
    csvrow(index,grid,n,level/2,id,stem(n,level),io_start,position(outputs),
           length(data.G.edges),length(data.H.A.edges),
           data.H.B===nothing ? nothing : length(data.H.B.edges),length(data.H.C.edges),
           values(data.seeds)...,values(data.switch)...)
    check_input(data)
    answers = Dict{Symbol,Any}()
    formats = stage === :pilot ? (isodd(grid+id) ? (:words,:text_json) :
                (:text_json,:words)) : (:words,)
    for fmt in formats
        order = shuffle(Xoshiro(groupseed(data.seeds,fmt)),collect(GROUPS))
        for (j,g) in enumerate(order)
            run_measurements!(raw,answers,data,key,fmt,g,j,batches[(n,level,g)],reps)
        end
    end
    write_answers(outputs,answers)
end

function run_grid!(dir,stage,grid,root,reps,samples,batches)
    start = time()
    open(joinpath(dir,"raw.csv"),"w") do raw
        raw_header(raw)
        open(joinpath(dir,"samples.csv"),"w") do index
            csvrow(index,:grid_index,:n,:c,:id,:file,:input_offset,:answer_offset,
                   :m_g,:m_a,:m_b,:m_c,seedfields...,:trial,:i,:j,:a,:b,:u,:v,:delta)
            for (i,(n,level)) in enumerate(grid)
                filename = stem(n,level)*".bin"
                tic = time()
                open(joinpath(dir,"inputs",filename),"w") do inputs
                    open(joinpath(dir,"answers",filename),"w") do outputs
                        for id in 1:samples
                            key = (stage=stage,grid=i,n=n,level=level,root=root,id=id)
                            try
                                one_sample!(raw,index,inputs,outputs,key,batches,reps)
                            catch err
                                open(joinpath(dir,"FAILED"),"w") do io
                                    println(io,key)
                                    showerror(io,err,catch_backtrace())
                                end
                                rethrow()
                            end
                        end
                    end
                end
                println(now(UTC),"  ",stage,"  ",i,"/",length(grid),"  n=",n,"  c=",level/2,
                    "  samples=",samples,"  seconds=",round(time()-tic;digits=2),
                    "  total=",round(time()-start;digits=2),"  peak_MiB=",round(Int,Sys.maxrss()/2^20))
                flush(stdout)
            end
        end
    end
    open(joinpath(dir,"COMPLETE"),"w") do io
        println(io,"UTC finish = ",now(UTC))
        println(io,"Grid wall time including generation, checks and storage (s) = ",time()-start)
        println(io,"Peak resident bytes = ",Sys.maxrss())
    end
end

function main(args)
    length(args) in 2:3 || error("usage: benchmark.jl pilot|preflight|formal ROOT [MAX_EXP]")
    stage,rootdir = Symbol(args[1]),args[2]
    stage in keys(ROOTS) || error("unknown stage")
    maxexp = length(args)==3 ? parse(Int,args[3]) : (stage === :pilot ? 16 : 18)
    @assert (stage === :pilot && maxexp==16) || (stage === :preflight && 17<=maxexp<=18) ||
            (stage === :formal && 10<=maxexp<=18)
    @assert Threads.nthreads() == 1 && Threads.nthreads(:interactive) == 0 &&
            Threads.ngcthreads() == 1 && get(ENV,"OPENBLAS_NUM_THREADS","") == "1"
    samples,reps = stage===:pilot ? (3,3) : stage===:preflight ? (1,1) : (30,3)
    root = ROOTS[stage]
    rng = Xoshiro(gridseed(root))
    if stage===:preflight
        grid = [(2^k,l) for k in 17:maxexp for l in shuffle(rng,collect(LEVELS))]
    else
        powers = stage===:pilot ? (10:2:16) : (10:maxexp)
        grid = shuffle!(rng,[(2^k,l) for k in powers for l in LEVELS])
    end
    dir = joinpath(rootdir,String(stage))
    ispath(dir) && error("$dir already exists, use a fresh output root")
    mkpath(rootdir)
    mkdir(dir)
    mkdir(joinpath(dir,"inputs"))
    mkdir(joinpath(dir,"answers"))
    snapshot(dir)
    environment(dir,stage,root,maxexp,samples,reps)
    batches = freeze_grid(dir,grid,stage,rootdir,reps,samples)
    println("Julia $VERSION, stage=$stage, grid=$(length(grid)), warming up")
    flush(stdout)
    warmup()
    run_grid!(dir,stage,grid,root,reps,samples,batches)
end

if abspath(PROGRAM_FILE) == @__FILE__
    main(ARGS)
end
