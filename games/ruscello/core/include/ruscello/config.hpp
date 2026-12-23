#pragma once
#include "ruscello/types.hpp"
#include <cstdint>
namespace ruscello {
struct SimulationConfig {
    Real width_m{8.0};
    Real height_m{6.0};
    std::uint32_t nx{128};
    std::uint32_t ny{96};
    Real fixed_dt_s{1.0 / 60.0};
    Vec2 gravity_m_s2{0.0, -9.81};
};
[[nodiscard]] Status validate(const SimulationConfig& config) noexcept;
}
