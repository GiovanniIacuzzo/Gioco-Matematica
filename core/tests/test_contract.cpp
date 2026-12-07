#include "ruscello/simulation.hpp"
#include <iostream>
#include <limits>
#define CHECK(expr) do { if (!(expr)) { std::cerr << "Failed: " #expr << '\n'; return 1; } } while (false)
int main() {
    using namespace ruscello;
    Simulation sim;
    CHECK(sim.advance(0.01) == Status::invalid_state);
    CHECK(sim.reset({}) == Status::ok);
    CHECK(sim.advance(0.01) == Status::not_implemented);
    CHECK(sim.diagnostics().time_s == 0.0);
    CHECK(sim.diagnostics().completed_steps == 0);
    CHECK(!sim.diagnostics().solver_available);
    CHECK(sim.advance(-1.0) == Status::invalid_argument);
    SimulationConfig c;
    c.width_m = std::numeric_limits<double>::quiet_NaN();
    CHECK(sim.reset(c) == Status::invalid_argument);
    c = {}; c.nx = 0; CHECK(validate(c) == Status::invalid_argument);
    c = {}; c.nx = 4096; c.ny = 4096; CHECK(validate(c) == Status::invalid_argument);
    c = {}; c.gravity_m_s2.y = std::numeric_limits<double>::infinity();
    CHECK(validate(c) == Status::invalid_argument);
    return 0;
}
