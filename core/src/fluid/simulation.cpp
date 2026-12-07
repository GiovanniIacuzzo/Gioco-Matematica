#include "ruscello/simulation.hpp"
#include <cmath>
namespace ruscello {
Status Simulation::reset(const SimulationConfig& config) noexcept {
    const auto status = validate(config);
    if (status != Status::ok) return status;
    config_ = config;
    diagnostics_ = {};
    initialized_ = true;
    return Status::ok;
}
Status Simulation::advance(Real dt) noexcept {
    if (!initialized_) return Status::invalid_state;
    if (!std::isfinite(dt) || dt <= 0.0) return Status::invalid_argument;
    // S04: implement the verified time integrator. Never advance a fake simulation clock.
    return Status::not_implemented;
}
}
