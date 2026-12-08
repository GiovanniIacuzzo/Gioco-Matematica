#include "ruscello/simulation.hpp"
#include "../grid/mac_grid.hpp"
#include "../linear/pressure_solver.hpp"
#include "../particles/particle_transfer.hpp"
#include <algorithm>
#include <cmath>
#include <limits>

namespace ruscello {
struct Simulation::State {
    SimulationConfig config;
    detail::MacGrid grid;
    std::vector<detail::Particle> particles;
    std::vector<unsigned char> diggable;
    std::uint32_t geometryRevision{0};

    explicit State(const SimulationConfig& c) : config(c), grid(c), diggable(grid.solid.size()) {}

    void classifyLiquid() {
        std::fill(grid.wet.begin(), grid.wet.end(), 0);
        for (const auto& p : particles) {
            const int x = int(p.position.x/grid.hx), y = int(p.position.y/grid.hy);
            grid.wet[std::size_t(grid.cell(x,y))] = 1;
        }
    }
};

Simulation::Simulation() noexcept = default;
Simulation::~Simulation() = default;

Status Simulation::reset(const SimulationConfig& config) noexcept {
    const auto status = validate(config);
    if (status != Status::ok) return status;
    try {
        state_ = std::make_unique<State>(config);
    } catch (...) {
        return Status::internal_error;
    }
    diagnostics_ = {};
    diagnostics_.solver_available = true;
    return Status::ok;
}

Status Simulation::setSolid(int col, int row, bool solid) noexcept {
    if (!state_ || diagnostics_.completed_steps > 0) return Status::invalid_state;
    auto& grid = state_->grid;
    const int index = grid.cell(col,row);
    if (index < 0 || (solid && grid.liquid(col,row))) return Status::invalid_argument;
    if (grid.solid[std::size_t(index)] != solid) {
        grid.solid[std::size_t(index)] = solid;
        state_->diggable[std::size_t(index)] = 0;
        ++state_->geometryRevision;
    }
    return Status::ok;
}

Status Simulation::setDiggable(int col, int row) noexcept {
    if (!state_ || diagnostics_.completed_steps > 0) return Status::invalid_state;
    const auto index = state_->grid.cell(col,row);
    if (index < 0 || state_->grid.wall(col,row) || state_->grid.liquid(col,row))
        return Status::invalid_argument;
    state_->diggable[std::size_t(index)] = 1;
    state_->grid.solid[std::size_t(index)] = 1;
    ++state_->geometryRevision;
    return Status::ok;
}

Status Simulation::excavate(std::span<const std::uint32_t> cells) noexcept {
    if (!state_) return Status::invalid_state;
    auto& grid = state_->grid;
    for (const auto i : cells)
        if (i >= state_->diggable.size() || !state_->diggable[i]) return Status::invalid_argument;
    bool changed = false;
    for (const auto i : cells) {
        if (!grid.solid[i]) continue;
        grid.solid[i] = 0;
        grid.wet[i] = 0;
        grid.pressure[i] = 0;
        changed = true;
    }
    if (changed) {
        grid.classifyFaces();
        ++state_->geometryRevision;
    }
    return Status::ok;
}

std::uint32_t Simulation::geometryRevision() const noexcept {
    return state_ ? state_->geometryRevision : 0;
}

Status Simulation::setMovingBarrier(std::uint32_t id, int row, int left, int width,
                                    int travel, Real interval, int phaseSteps) noexcept {
    if (!state_ || diagnostics_.completed_steps > 0) return Status::invalid_state;
    constexpr std::size_t maximumBarriers = 8;
    auto& g = state_->grid;
    if (id == 0 || g.movingBarriers.size() >= maximumBarriers ||
        ( !g.movingBarriers.empty() && id <= g.movingBarriers.back().id) ||
        row <= 1 || row >= g.ny - 1 || left <= 0 || width <= 0 || travel <= 0 ||
        left + travel + width >= g.nx - 1 ||
        !std::isfinite(interval) || interval < state_->config.fixed_dt_s ||
        phaseSteps < 0 || phaseSteps >= 2 * travel)
        return Status::invalid_argument;

    for (const auto& other : g.movingBarriers) {
        if (other.row != row) continue;
        const int a0 = left, a1 = left + travel + width;
        const int b0 = other.initial, b1 = other.initial + other.travel + other.width;
        if (a0 < b1 && b0 < a1) return Status::invalid_argument;
    }
    // A prescribed barrier may share the editable earth layer: that is how a
    // player can excavate a crossing. It cannot be embedded in permanent rock.
    for (int x = left; x < left + travel + width; ++x) {
        for (const int y : {row - 1, row}) {
            const auto cell = g.cell(x,y);
            if (cell < 0) return Status::invalid_argument;
            const auto i = std::size_t(cell);
            if (g.solid[i] && !state_->diggable[i]) return Status::invalid_argument;
        }
    }
    try {
        g.movingBarriers.push_back({id,row,left,width,travel,phaseSteps,left,interval});
    } catch (...) {
        return Status::internal_error;
    }
    ++state_->geometryRevision;
    return Status::ok;
}

std::size_t Simulation::movingBarrierCount() const noexcept {
    return state_ ? state_->grid.movingBarriers.size() : 0;
}

MovingBarrierState Simulation::movingBarrier(std::size_t index) const noexcept {
    if (!state_ || index >= state_->grid.movingBarriers.size()) return {};
    const auto& barrier = state_->grid.movingBarriers[index];
    return {barrier.id,barrier.row,barrier.left,barrier.width};
}

Status Simulation::seed(int left, int bottom, int right, int top) noexcept {
    if (!state_ || !state_->particles.empty() || diagnostics_.completed_steps > 0)
        return Status::invalid_state;
    auto& grid = state_->grid;
    auto& particles = state_->particles;
    if (left < 0 || bottom < 0 || right > grid.nx || top > grid.ny ||
        right <= left || top <= bottom) return Status::invalid_argument;
    for (int y = bottom; y < top; ++y)
        for (int x = left; x < right; ++x)
            if (grid.wall(x,y)) return Status::invalid_argument;
    try {
        particles.reserve(std::size_t(4 * (right-left) * (top-bottom)));
        for (int y = bottom; y < top; ++y)
            for (int x = left; x < right; ++x)
                for (Real dy : {0.25, 0.75})
                    for (Real dx : {0.25, 0.75})
                        particles.push_back({{(x+dx)*grid.hx, (y+dy)*grid.hy}, {}});
    } catch (...) {
        return Status::internal_error;
    }
    state_->classifyLiquid();
    return Status::ok;
}

Status Simulation::advance(Real dt) noexcept {
    if (!state_) return Status::invalid_state;
    const auto& config = state_->config;
    auto& grid = state_->grid;
    auto& particles = state_->particles;
    if (!std::isfinite(dt) || dt <= 0 || dt > config.fixed_dt_s)
        return Status::invalid_argument;
    if (particles.empty()) return Status::invalid_state;
    grid.updateBarriers(diagnostics_.time_s);
    grid.classifyFaces();
    detail::deposit(grid, particles, {dt*config.gravity_m_s2.x, dt*config.gravity_m_s2.y});
    Real divergence = 0;
    if (!detail::project(grid, dt, divergence)) return Status::pressure_not_converged;
    const auto withinCfl = [dt](const detail::Faces& f, Real h) {
        return std::all_of(f.value.begin(), f.value.end(),
                           [=](Real v) { return std::abs(v)*dt <= 0.9*h; });
    };
    if (!withinCfl(grid.u,grid.hx) || !withinCfl(grid.v,grid.hy))
        return Status::transport_limit;
    detail::transport(grid, particles, dt);
    state_->classifyLiquid();
    diagnostics_.time_s += dt;
    ++diagnostics_.completed_steps;
    if (grid.updateBarriers(diagnostics_.time_s)) ++state_->geometryRevision;
    diagnostics_.max_divergence_s_inv = divergence;
    Real sum = 0, maximum = 0;
    for (const auto& p : particles) {
        const Real squared = p.velocity.x*p.velocity.x + p.velocity.y*p.velocity.y;
        sum += squared;
        maximum = std::max(maximum,squared);
    }
    diagnostics_.rms_speed_m_s = std::sqrt(sum / Real(particles.size()));
    diagnostics_.max_speed_m_s = std::sqrt(maximum);
    return Status::ok;
}

std::span<const unsigned char> Simulation::solids() const noexcept {
    return state_ ? std::span<const unsigned char>(state_->grid.solid) : std::span<const unsigned char>{};
}

std::span<const unsigned char> Simulation::liquid() const noexcept {
    return state_ ? std::span<const unsigned char>(state_->grid.wet) : std::span<const unsigned char>{};
}

Real Simulation::area(Bounds2 bounds) const noexcept {
    if (!state_) return std::numeric_limits<Real>::quiet_NaN();
    std::size_t count = 0;
    for (const auto& p : state_->particles) {
        const auto [x,y] = p.position;
        if (x >= bounds.min.x && x < bounds.max.x && y >= bounds.min.y && y < bounds.max.y)
            ++count;
    }
    return Real(count) * state_->grid.hx * state_->grid.hy / 4;
}

std::size_t Simulation::markerCount() const noexcept { return state_ ? state_->particles.size() : 0; }

Vec2 Simulation::marker(std::size_t i) const noexcept {
    if (i < markerCount()) return state_->particles[i].position;
    const auto nan = std::numeric_limits<Real>::quiet_NaN();
    return {nan,nan};
}
}
