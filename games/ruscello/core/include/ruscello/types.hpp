#pragma once
#include <cstdint>
namespace ruscello {
using Real = double;
struct Vec2 { Real x{0.0}; Real y{0.0}; };
struct Bounds2 { Vec2 min{}; Vec2 max{}; };
enum class Status : std::int32_t { ok = 0, invalid_argument = 1, not_implemented = 2,
                                 invalid_state = 3, internal_error = 4,
                                 pressure_not_converged = 5, transport_limit = 6 };
}
