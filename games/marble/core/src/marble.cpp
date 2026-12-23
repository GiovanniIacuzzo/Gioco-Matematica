#include "marble/marble.hpp"
#include <algorithm>
#include <cmath>

namespace marble {
namespace {
double dot(Vec2 a, Vec2 b){return a.x*b.x+a.y*b.y;}
Vec2 sub(Vec2 a,Vec2 b){return {a.x-b.x,a.y-b.y};}
Vec2 add(Vec2 a,Vec2 b){return {a.x+b.x,a.y+b.y};}
Vec2 mul(Vec2 a,double s){return {a.x*s,a.y*s};}
double norm(Vec2 a){return std::sqrt(dot(a,a));}
Vec2 closest(Vec2 p,const Segment& s){const auto d=sub(s.b,s.a);const double d2=dot(d,d);const auto t=d2>0?std::clamp(dot(sub(p,s.a),d)/d2,0.0,1.0):0.0;return add(s.a,mul(d,t));}
double segmentDistance(Vec2 p,const Segment& s){return norm(sub(p,closest(p,s)));}
bool finite(Vec2 p){return std::isfinite(p.x)&&std::isfinite(p.y);}
}
Simulation::Simulation(Config c,Vec2 start,std::vector<Segment> curves,std::vector<Vec2> stars,std::vector<Segment> hazards,Vec2 initialVelocity):config_(c),curves_(std::move(curves)),hazards_(std::move(hazards)),starPositions_(std::move(stars)){
 state_.position=start;state_.velocity=initialVelocity; state_.stars.assign(starPositions_.size(),false);
 if(c.fixedDt<=0||c.radius<=0||c.width<=2*c.radius||c.height<=2*c.radius||!finite(start))state_.running=false;
 collisionSegments_=curves_;collisionSegments_.insert(collisionSegments_.end(),hazards_.begin(),hazards_.end());
 constexpr std::uint32_t bins=20;segmentBins_.resize(bins*bins);binMarks_.resize(collisionSegments_.size());const double sx=c.width/bins,sy=c.height/bins;
 for(std::uint32_t i=0;i<collisionSegments_.size();++i){const auto& seg=collisionSegments_[i];const int x0=std::clamp(static_cast<int>(std::floor((std::min(seg.a.x,seg.b.x)-c.radius)/sx)),0,static_cast<int>(bins)-1),x1=std::clamp(static_cast<int>(std::floor((std::max(seg.a.x,seg.b.x)+c.radius)/sx)),0,static_cast<int>(bins)-1);const int y0=std::clamp(static_cast<int>(std::floor((std::min(seg.a.y,seg.b.y)-c.radius)/sy)),0,static_cast<int>(bins)-1),y1=std::clamp(static_cast<int>(std::floor((std::max(seg.a.y,seg.b.y)+c.radius)/sy)),0,static_cast<int>(bins)-1);for(int y=y0;y<=y1;++y)for(int x=x0;x<=x1;++x)segmentBins_[static_cast<std::size_t>(y)*bins+x].push_back(i);}
}
// A portal or a spring acts at a tick boundary. Never sweep the gap.
bool Simulation::relocate(Vec2 point, Vec2 velocity) {
 if (!state_.running || !finite(point) || !finite(velocity) ||
     point.x < 0 || point.x > config_.width || point.y < 0 || point.y > config_.height) return false;
 state_.position = point;
 state_.velocity = velocity;
 quietTime_ = 0;
 return true;
}
void Simulation::integrate(double dt){
 if(!state_.running)return;
 const Vec2 old=state_.position,oldVelocity=state_.velocity;
 state_.velocity=add(state_.velocity,mul(config_.gravity,dt));
 const Vec2 next=add(old,mul(add(oldVelocity,state_.velocity),0.5*dt));
 state_.position=next;
 auto collide=[&](const Segment& seg){
   const Vec2 q=closest(state_.position,seg),delta=sub(state_.position,q); const double d=norm(delta);
   if(d+1e-10>=config_.radius)return;
   Vec2 tangent=sub(seg.b,seg.a); const double length=norm(tangent); if(length>1e-12)tangent=mul(tangent,1.0/length);
   Vec2 n=d>1e-12?mul(delta,1.0/d):Vec2{-tangent.y,tangent.x};
   if(dot(n,Vec2{0,1})<0 && d<=1e-12)n=mul(n,-1);
   state_.position=add(state_.position,mul(n,config_.radius-d+1e-8));
   const double vn=dot(state_.velocity,n);
   if(vn<0){const Vec2 normal=mul(n,vn);Vec2 tang=sub(state_.velocity,normal);const double speed=norm(tang),frictionImpulse=config_.friction*(1.0+config_.restitution)*(-vn);if(speed>1e-12)tang=mul(tang,std::max(0.0,1.0-frictionImpulse/speed));state_.velocity=add(mul(normal,-config_.restitution),tang);}
 };
 constexpr int bins=20;const double sx=config_.width/bins,sy=config_.height/bins;const int bx=std::clamp(static_cast<int>(std::floor(state_.position.x/sx)),0,bins-1),by=std::clamp(static_cast<int>(std::floor(state_.position.y/sy)),0,bins-1);
 if(++markGeneration_==0){std::fill(binMarks_.begin(),binMarks_.end(),0);markGeneration_=1;}
 for(int y=std::max(0,by-1);y<=std::min(bins-1,by+1);++y)for(int x=std::max(0,bx-1);x<=std::min(bins-1,bx+1);++x)for(const auto id:segmentBins_[static_cast<std::size_t>(y)*bins+x])if(binMarks_[id]!=markGeneration_){binMarks_[id]=markGeneration_;collide(collisionSegments_[id]);}
 // Swept disk vs star: the center segment catches a star even between fixed states.
 for(std::size_t i=0;i<starPositions_.size();++i) if(!state_.stars[i]){
   const Segment path{old,state_.position}; if(segmentDistance(starPositions_[i],path)<=config_.radius+0.20)state_.stars[i]=true;
 }
 state_.time+=dt;
 if(state_.position.x<0||state_.position.x>config_.width||state_.position.y<0||state_.position.y>config_.height) {state_.running=false;state_.lost=true;return;}
 if(norm(state_.velocity)<0.035)quietTime_+=dt; else quietTime_=0;
 if(quietTime_>=2.0)state_.running=false;
}
bool Simulation::step(std::uint32_t count){
 if(!state_.running)return false;
 for(std::uint32_t i=0;i<count&&state_.running;++i){
   // Bound displacement to avoid tunnelling through the same piecewise-linear geometry rendered by the client.
   const double speed=norm(state_.velocity); const auto n=std::max(1,static_cast<int>(std::ceil((speed*config_.fixedDt+0.5*norm(config_.gravity)*config_.fixedDt*config_.fixedDt)/(config_.radius*0.25))));
   const double dt=config_.fixedDt/n;for(int j=0;j<n&&state_.running;++j)integrate(dt);
 }
 return state_.running;
}
}
