#include "marble/marble_c.h"
#include "marble/marble.hpp"
#include <new>
struct marble_handle { marble::Simulation sim; marble_handle(marble::Config c,marble::Vec2 p,std::vector<marble::Segment> s,std::vector<marble::Vec2> stars,std::vector<marble::Segment> h):sim(c,p,std::move(s),std::move(stars),std::move(h)){} };
extern "C" {
marble_handle* marble_create(double w,double h,double r,double gx,double gy,double e,double f,double dt,double sx,double sy,const marble_segment* curves,uint32_t nc,const double* xy,uint32_t ns,const marble_segment* hazards,uint32_t nh){try{
 marble::Config c{w,h,r,{gx,gy},e,f,dt};
 std::vector<marble::Segment>s,hs;std::vector<marble::Vec2> stars;
 for(uint32_t i=0;i<nc;i++)s.push_back({{curves[i].x1,curves[i].y1},{curves[i].x2,curves[i].y2}});
 for(uint32_t i=0;i<nh;i++)hs.push_back({{hazards[i].x1,hazards[i].y1},{hazards[i].x2,hazards[i].y2}});
 for(uint32_t i=0;i<ns;i++)stars.push_back({xy[2*i],xy[2*i+1]});
 return new marble_handle(c,{sx,sy},std::move(s),std::move(stars),std::move(hs));
 }catch(...){return nullptr;}}
int marble_relocate(marble_handle* h,double x,double y,double vx,double vy){return h && h->sim.relocate({x,y},{vx,vy});}
void marble_destroy(marble_handle* h){delete h;}
int marble_step(marble_handle* h,uint32_t n){if(!h)return -1;try{return h->sim.step(n)?1:0;}catch(...){return -1;}}
int marble_state(const marble_handle* h,double*x,double*y,double*vx,double*vy,double*t,int*run,int*lost,uint8_t*stars,uint32_t cap){if(!h||!x||!y||!vx||!vy||!t||!run||!lost)return -1;const auto&s=h->sim.state();*x=s.position.x;*y=s.position.y;*vx=s.velocity.x;*vy=s.velocity.y;*t=s.time;*run=s.running?1:0;*lost=s.lost?1:0;if(stars){if(cap<s.stars.size())return -2;for(size_t i=0;i<s.stars.size();i++)stars[i]=s.stars[i]?1:0;}return static_cast<int>(s.stars.size());}
}
