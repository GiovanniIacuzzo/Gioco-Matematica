#include "ruscello/config.hpp"
#include <cmath>
#include <cstdint>
namespace ruscello {
Status validate(const SimulationConfig& c) noexcept {
    if (!std::isfinite(c.width_m) || c.width_m <= 0.0 ||
        !std::isfinite(c.height_m) || c.height_m <= 0.0 ||
        !std::isfinite(c.fixed_dt_s) || c.fixed_dt_s <= 0.0 ||
        !std::isfinite(c.gravity_m_s2.x) || !std::isfinite(c.gravity_m_s2.y) ||
        c.nx < 2 || c.ny < 2 || c.nx > 4096 || c.ny > 4096 ||
        std::uint64_t(c.nx) * c.ny > 4194304ULL) return Status::invalid_argument;
    // Allocation limits are engineering safeguards, not validated numerical resolution limits.
    return Status::ok;
}
}
