#ifndef RUSCELLO_C_H
#define RUSCELLO_C_H
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif
typedef struct ruscello_handle ruscello_handle;
typedef enum ruscello_status {
    RUSCELLO_OK = 0, RUSCELLO_INVALID_ARGUMENT = 1, RUSCELLO_NOT_IMPLEMENTED = 2,
    RUSCELLO_INVALID_STATE = 3, RUSCELLO_INTERNAL_ERROR = 4,
    RUSCELLO_PRESSURE_NOT_CONVERGED = 5, RUSCELLO_TRANSPORT_LIMIT = 6
} ruscello_status;
/* Creation owns one handle. Destroy exactly once; NULL is accepted by destroy.
 * Handles are not thread-safe. Invalid non-NULL/dangling pointers are caller errors.
 * No C++ exception crosses this ABI. API version 6. */
uint32_t ruscello_api_version(void);
ruscello_status ruscello_create(ruscello_handle** out_handle);
void ruscello_destroy(ruscello_handle* handle);
ruscello_status ruscello_reset(ruscello_handle* handle, double width_m, double height_m,
                             uint32_t nx, uint32_t ny, double fixed_dt_s);
ruscello_status ruscello_advance(ruscello_handle* handle, double requested_dt_s);
/* Returns NaN for NULL. Does not fabricate physics metrics. */
double ruscello_time_seconds(const ruscello_handle* handle);
int ruscello_solver_available(const ruscello_handle* handle);
ruscello_status ruscello_set_solid(ruscello_handle* h, int32_t x, int32_t y, int solid);
ruscello_status ruscello_set_diggable(ruscello_handle* h, int32_t x, int32_t y);
/* Atomically remove marked terrain by row-major index. Repeating an edit is harmless. */
ruscello_status ruscello_excavate(ruscello_handle* h, const uint32_t* indices, uint32_t count);
uint32_t ruscello_geometry_revision(const ruscello_handle* h);
/* Seed a half-open rectangle of cells. A reset accepts one successful seed. */
ruscello_status ruscello_seed(ruscello_handle* h, int32_t left, int32_t bottom,
                             int32_t right, int32_t top);
/* Borrowed nx*ny bytes, row-major from bottom. Valid until reset or destruction. */
const uint8_t* ruscello_solids(const ruscello_handle* h);
const uint8_t* ruscello_liquid(const ruscello_handle* h);
double ruscello_area(const ruscello_handle* h, double left, double bottom,
                     double right, double top);
double ruscello_max_divergence(const ruscello_handle* h);
/* Interleaved x,y in metres, stable marker order until reset. Caller owns output. */
/* Add ordered-ID prescribed horizontal barriers before the first step.
 * phase_steps selects a deterministic position/direction in the triangular cycle. */
ruscello_status ruscello_set_moving_barrier(ruscello_handle* h, uint32_t id, int32_t row,
    int32_t left, int32_t width, int32_t travel, double interval, int32_t phase_steps);
uint32_t ruscello_moving_barrier_count(const ruscello_handle* h);
/* Interleaved id,row,left,width uint32 tuples. Capacity is measured in uint32 values. */
ruscello_status ruscello_copy_moving_barriers(const ruscello_handle* h,
    uint32_t* output, uint32_t capacity);
double ruscello_rms_speed(const ruscello_handle* h);
double ruscello_max_speed(const ruscello_handle* h);
uint32_t ruscello_marker_count(const ruscello_handle* h);
ruscello_status ruscello_copy_markers(const ruscello_handle* h, float* output, uint32_t float_capacity);
#ifdef __cplusplus
}
#endif
#endif
