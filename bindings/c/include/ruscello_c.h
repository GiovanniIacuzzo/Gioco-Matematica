#ifndef RUSCELLO_C_H
#define RUSCELLO_C_H
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif
typedef struct ruscello_handle ruscello_handle;
typedef enum ruscello_status {
    RUSCELLO_OK = 0, RUSCELLO_INVALID_ARGUMENT = 1, RUSCELLO_NOT_IMPLEMENTED = 2,
    RUSCELLO_INVALID_STATE = 3, RUSCELLO_INTERNAL_ERROR = 4
} ruscello_status;
/* Creation owns one handle. Destroy exactly once; NULL is accepted by destroy.
 * Handles are not thread-safe. Invalid non-NULL/dangling pointers are caller errors.
 * No C++ exception crosses this ABI. API version 1. */
uint32_t ruscello_api_version(void);
ruscello_status ruscello_create(ruscello_handle** out_handle);
void ruscello_destroy(ruscello_handle* handle);
ruscello_status ruscello_reset(ruscello_handle* handle, double width_m, double height_m,
                             uint32_t nx, uint32_t ny, double fixed_dt_s);
ruscello_status ruscello_advance(ruscello_handle* handle, double requested_dt_s);
/* Returns NaN for NULL. Does not fabricate physics metrics. */
double ruscello_time_seconds(const ruscello_handle* handle);
int ruscello_solver_available(const ruscello_handle* handle);
#ifdef __cplusplus
}
#endif
#endif
