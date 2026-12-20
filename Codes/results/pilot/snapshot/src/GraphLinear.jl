module GraphLinear

export Graph, MODES, RunStats, read_graph, read_rows, canonicalize, compare,
       verify_mapping, solve, write_json, json_bytes, edge_list

const Edge = NTuple{2,Int}
const Adjacency = Vector{Vector{Int}}
const Relation = Vector{Vector{Edge}}   # rows of (target, positive arc color)
const MODES = (:auto, :kernel, :refine, :paper)

"""Diagnostic counters for one graph. Fields set to -1 denote stages not reached."""
Base.@kwdef mutable struct RunStats
    n::Int = -1
    m::Int = -1
    mode::Symbol = :auto
    complement::Bool = false
    route::Symbol = :none
    decline::String = ""
    core::Int = -1
    branches::Int = -1
    paths::Int = -1
    cycles::Int = -1
    candidates::Int = -1
    seeds::Int = -1
    kernel_residual::Int = -1
    free_trees::Int = -1
    selected_rounds::Int = -1
    batches::Int = -1
    residual::Int = -1
    components::Int = -1
    largest::Int = -1
    ir_calls::Int = 0
    ir_nodes::Int = 0
end

struct Different <: Exception
    reason::String
end

# The first run records only isomorphism invariants. Replay them on the second
# input before allowing it to continue to an expensive stage.
const Checks = Vector{Tuple{String,Vector{Int}}}
mutable struct Trace
    entries::Checks
    replay::Bool
    position::Int
end
Trace() = Trace(Checks(), false, 0)
Trace(first::Trace) = Trace(first.entries, true, 0)

function (t::Trace)(name::String, value::Vector{Int})
    t.position += 1
    if t.replay
        if t.position > length(t.entries) || t.entries[t.position] != (name, value)
            throw(Different(name))
        end
    else
        push!(t.entries, (name, value))
    end
end
(t::Trace)(name::String, values::Integer...) = t(name, Int[values...])

include("graphs.jl")
include("exact.jl")
include("kernel.jl")
include("solver.jl")
include("io.jl")

end # module
