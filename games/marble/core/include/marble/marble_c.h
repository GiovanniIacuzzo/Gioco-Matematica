#pragma once
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif
typedef struct marble_handle marble_handle;
typedef struct { double x1,y1,x2,y2; } marble_segment;
marble_handle* marble_create(double width,double height,double radius,double gx,double gy,double restitution,double friction,double dt,double sx,double sy,const marble_segment* curves,uint32_t curve_count,const double* stars_xy,uint32_t star_count,const marble_segment* hazards,uint32_t hazard_count);
int marble_relocate(marble_handle*, double x, double y, double vx, double vy);
void marble_destroy(marble_handle*);
int marble_step(marble_handle*,uint32_t count);
int marble_state(const marble_handle*,double* x,double* y,double* vx,double* vy,double* time,int* running,int* lost,uint8_t* stars,uint32_t star_capacity);
#ifdef __cplusplus
}
#endif
