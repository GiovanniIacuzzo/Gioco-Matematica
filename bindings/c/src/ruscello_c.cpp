#include "ruscello_c.h"
#include "ruscello/simulation.hpp"
#include <limits>
#include <new>
struct ruscello_handle { ruscello::Simulation simulation; };
extern "C" {
uint32_t ruscello_api_version(void) { return 1; }
ruscello_status ruscello_create(ruscello_handle** out) {
    if (!out) return RUSCELLO_INVALID_ARGUMENT;
    *out = new (std::nothrow) ruscello_handle{};
    return *out ? RUSCELLO_OK : RUSCELLO_INTERNAL_ERROR;
}
void ruscello_destroy(ruscello_handle* h) { delete h; }
ruscello_status ruscello_reset(ruscello_handle* h, double w, double height,
                             uint32_t nx, uint32_t ny, double dt) {
    if (!h) return RUSCELLO_INVALID_ARGUMENT;
    ruscello::SimulationConfig c;
    c.width_m = w; c.height_m = height; c.nx = nx; c.ny = ny; c.fixed_dt_s = dt;
    return static_cast<ruscello_status>(h->simulation.reset(c));
}
ruscello_status ruscello_advance(ruscello_handle* h, double dt) {
    if (!h) return RUSCELLO_INVALID_ARGUMENT;
    return static_cast<ruscello_status>(h->simulation.advance(dt));
}
double ruscello_time_seconds(const ruscello_handle* h) {
    return h ? h->simulation.diagnostics().time_s : std::numeric_limits<double>::quiet_NaN();
}
int ruscello_solver_available(const ruscello_handle* h) {
    return h && h->simulation.diagnostics().solver_available ? 1 : 0;
}
}
