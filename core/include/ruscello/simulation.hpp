#pragma once
#include "ruscello/config.hpp"
#include <cstdint>
namespace ruscello {
struct Diagnostics {
    Real time_s{0.0};
    std::uint64_t completed_steps{0};
    bool solver_available{false};
    // Future physical metrics must carry availability flags, never invented zeros.
};
class Simulation final {
public:
    [[nodiscard]] Status reset(const SimulationConfig& config) noexcept;
    [[nodiscard]] Status advance(Real requested_dt_s) noexcept;
    [[nodiscard]] const Diagnostics& diagnostics() const noexcept { return diagnostics_; }
private:
    SimulationConfig config_{};
    Diagnostics diagnostics_{};
    bool initialized_{false};
};
}
