#include "ruscello_c.h"
#include "ruscello/simulation.hpp"
#include <limits>
#include <new>
struct ruscello_handle { ruscello::Simulation simulation; };
extern "C" {
uint32_t ruscello_api_version(void) { return 6; }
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
ruscello_status ruscello_set_solid(ruscello_handle* h, int32_t x, int32_t y, int solid) {
    if (!h || (solid != 0 && solid != 1)) return RUSCELLO_INVALID_ARGUMENT;
    return static_cast<ruscello_status>(h->simulation.setSolid(x,y,solid != 0));
}
ruscello_status ruscello_seed(ruscello_handle* h, int32_t left, int32_t bottom,
                             int32_t right, int32_t top) {
    if (!h) return RUSCELLO_INVALID_ARGUMENT;
    return static_cast<ruscello_status>(h->simulation.seed(left,bottom,right,top));
}
const uint8_t* ruscello_solids(const ruscello_handle* h) {
    return h ? h->simulation.solids().data() : nullptr;
}
const uint8_t* ruscello_liquid(const ruscello_handle* h) {
    return h ? h->simulation.liquid().data() : nullptr;
}
double ruscello_area(const ruscello_handle* h, double left, double bottom,
                     double right, double top) {
    return h ? h->simulation.area({{left,bottom},{right,top}}) :
        std::numeric_limits<double>::quiet_NaN();
}
double ruscello_max_divergence(const ruscello_handle* h) {
    return h && h->simulation.diagnostics().completed_steps ?
        h->simulation.diagnostics().max_divergence_s_inv :
        std::numeric_limits<double>::quiet_NaN();
}
uint32_t ruscello_marker_count(const ruscello_handle* h) {
    return h ? static_cast<uint32_t>(h->simulation.markerCount()) : 0;
}
ruscello_status ruscello_copy_markers(const ruscello_handle* h, float* output, uint32_t capacity) {
    const auto count = ruscello_marker_count(h);
    if (!h || (count && !output) || capacity < 2 * count) return RUSCELLO_INVALID_ARGUMENT;
    for (uint32_t i = 0; i < count; ++i) {
        const auto position = h->simulation.marker(i);
        output[2 * i] = static_cast<float>(position.x);
        output[2 * i + 1] = static_cast<float>(position.y);
    }
    return RUSCELLO_OK;
}
ruscello_status ruscello_set_moving_barrier(ruscello_handle* h, uint32_t id, int32_t row,
    int32_t left, int32_t width, int32_t travel, double interval, int32_t phase_steps) {
    return h ? static_cast<ruscello_status>(h->simulation.setMovingBarrier(
        id,row,left,width,travel,interval,phase_steps)) : RUSCELLO_INVALID_ARGUMENT;
}
uint32_t ruscello_moving_barrier_count(const ruscello_handle* h) {
    return h ? static_cast<uint32_t>(h->simulation.movingBarrierCount()) : 0;
}
ruscello_status ruscello_copy_moving_barriers(const ruscello_handle* h,
    uint32_t* output, uint32_t capacity) {
    const uint32_t count = ruscello_moving_barrier_count(h);
    if (!h || (count && !output) || capacity < count * 4) return RUSCELLO_INVALID_ARGUMENT;
    for (uint32_t i = 0; i < count; ++i) {
        const auto barrier = h->simulation.movingBarrier(i);
        output[4*i] = barrier.id;
        output[4*i+1] = static_cast<uint32_t>(barrier.row);
        output[4*i+2] = static_cast<uint32_t>(barrier.left);
        output[4*i+3] = static_cast<uint32_t>(barrier.width);
    }
    return RUSCELLO_OK;
}
double ruscello_rms_speed(const ruscello_handle* h) {
    return h ? h->simulation.diagnostics().rms_speed_m_s : std::numeric_limits<double>::quiet_NaN();
}
double ruscello_max_speed(const ruscello_handle* h) {
    return h ? h->simulation.diagnostics().max_speed_m_s : std::numeric_limits<double>::quiet_NaN();
}
ruscello_status ruscello_set_diggable(ruscello_handle* h, int32_t x, int32_t y) {
    return h ? static_cast<ruscello_status>(h->simulation.setDiggable(x,y)) : RUSCELLO_INVALID_ARGUMENT;
}
ruscello_status ruscello_excavate(ruscello_handle* h, const uint32_t* indices, uint32_t count) {
    if (!h || (!indices && count)) return RUSCELLO_INVALID_ARGUMENT;
    return static_cast<ruscello_status>(h->simulation.excavate({indices,count}));
}
uint32_t ruscello_geometry_revision(const ruscello_handle* h) {
    return h ? h->simulation.geometryRevision() : 0;
}
}
