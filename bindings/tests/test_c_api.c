#include "ruscello_c.h"
#include <math.h>
#include <stdio.h>
#define CHECK(expr) do { if (!(expr)) { fprintf(stderr, "Failed: %s\n", #expr); return 1; } } while (0)
int main(void) {
    ruscello_handle* h = NULL;
    CHECK(ruscello_api_version() == 5);
    CHECK(ruscello_create(NULL) == RUSCELLO_INVALID_ARGUMENT);
    CHECK(ruscello_create(&h) == RUSCELLO_OK && h != NULL);
    CHECK(ruscello_advance(h, 0.01) == RUSCELLO_INVALID_STATE);
    CHECK(ruscello_reset(h, 8, 6, 128, 96, 1.0/60) == RUSCELLO_OK);
    CHECK(ruscello_advance(h, 0.01) == RUSCELLO_INVALID_STATE);
    CHECK(ruscello_time_seconds(h) == 0.0);
    CHECK(ruscello_solver_available(h) == 1);
    CHECK(ruscello_reset(h, -1, 6, 128, 96, 0.01) == RUSCELLO_INVALID_ARGUMENT);
    CHECK(ruscello_set_solid(h, 2, 0, 1) == RUSCELLO_OK);
    CHECK(ruscello_solids(h)[2] == 1);
    CHECK(ruscello_set_diggable(h, 4, 1) == RUSCELLO_OK);
    CHECK(ruscello_seed(h, 2, 1, 4, 3) == RUSCELLO_OK);
    CHECK(ruscello_liquid(h)[128 + 2] == 1);
    CHECK(ruscello_area(h, 0, 0, 8, 6) == 0.015625);
    CHECK(ruscello_advance(h, 0.01) == RUSCELLO_OK);
    CHECK(isfinite(ruscello_max_divergence(h)));
    float markers[32];
    CHECK(ruscello_marker_count(h) == 16);
    CHECK(ruscello_copy_markers(h, markers, 31) == RUSCELLO_INVALID_ARGUMENT);
    CHECK(ruscello_copy_markers(h, NULL, 32) == RUSCELLO_INVALID_ARGUMENT);
    CHECK(ruscello_copy_markers(h, markers, 32) == RUSCELLO_OK);
    CHECK(markers[0] >= 0 && markers[0] < 8 && markers[1] >= 0 && markers[1] < 6);
    const uint32_t revision = ruscello_geometry_revision(h);
    const uint32_t batch[] = {132, 2};
    CHECK(ruscello_excavate(h, batch, 2) == RUSCELLO_INVALID_ARGUMENT);
    CHECK(ruscello_solids(h)[132] && ruscello_solids(h)[2]);
    CHECK(ruscello_geometry_revision(h) == revision);
    CHECK(ruscello_excavate(h, batch, 1) == RUSCELLO_OK);
    CHECK(!ruscello_solids(h)[132] && ruscello_solids(h)[2]);
    CHECK(ruscello_geometry_revision(h) == revision + 1);
    CHECK(ruscello_excavate(h, batch, 1) == RUSCELLO_OK);
    CHECK(ruscello_geometry_revision(h) == revision + 1);
    CHECK(ruscello_advance(h, .01) == RUSCELLO_OK);
    CHECK(ruscello_area(h, 0, 0, 8, 6) == 0.015625);
    ruscello_destroy(h);
    ruscello_destroy(NULL);
    CHECK(isnan(ruscello_time_seconds(NULL)));
    return 0;
}
