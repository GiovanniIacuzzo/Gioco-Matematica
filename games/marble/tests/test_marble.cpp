#include "marble/marble.hpp"
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <vector>
#include <iostream>
#include <iomanip>
#include <functional>
using namespace marble;
void require(bool ok){if(!ok)std::abort();}
int main(){
 Config c; c.width=10;c.height=10;c.radius=.2;c.fixedDt=1.0/240;
 Simulation freeFall(c,{5,8},{},{ });
 freeFall.step(120);const auto s=freeFall.state();const double t=.5;
 require(std::abs(s.position.y-(8+0.5*c.gravity.y*t*t))<.003);
 // Portals preserve simulated time and do not award stars across the gap.
 Simulation transfer(c,{1,5},{},{{4,5}});
 transfer.step(1);
 const double before=transfer.state().time;
 require(transfer.relocate({7,5},{1,5.5}));
 require(transfer.state().time==before);
 require(!transfer.relocate({11,5},{1,2}));
 transfer.step(1);
 require(transfer.state().position.x>7 && transfer.state().position.y>5);
 require(!transfer.state().stars[0]);
 // A horizontal segment supports the finite-radius disk and reflects downward velocity.
 Simulation plane(c,{5,2},{{{0,1},{10,1}}},{});
 plane.step(400);require(plane.state().position.y>=1+c.radius-1e-6);require(plane.state().velocity.y>-.1);
 // A sloped segment constrains distance by radius, not by y=f(x).
 Simulation slope(c,{2,2},{{{1,1},{5,3}}},{});double minDistance=100;
 for(int i=0;i<140;i++){slope.step();const auto& p=slope.state().position;const double u=std::clamp(((p.x-1)*4+(p.y-1)*2)/20.0,0.0,1.0);minDistance=std::min(minDistance,std::hypot(p.x-(1+4*u),p.y-(1+2*u)));}
 const auto& p=slope.state().position;
 const double vx=4,vy=2,tan2=std::sqrt(vx*vx+vy*vy);const double u=std::clamp(((p.x-1)*vx+(p.y-1)*vy)/(tan2*tan2),0.0,1.0);
 require(std::hypot(p.x-(1+u*vx),p.y-(1+u*vy))>=c.radius-1e-5);
 require(minDistance>=c.radius-1e-5&&minDistance<c.radius+.03);
 // Swept star pickup: collection is checked on the actual substep path.
 Simulation star(c,{5,6},{},{{5,5}});star.step(90);require(star.state().stars[0]);
 // A fast disk may not tunnel through a thin horizontal surface.
 Simulation fast(c,{5,1.5},{{{0,1},{10,1}}},{},{},{0,-80});fast.step(1);require(!fast.state().lost&&fast.state().position.y>=1+c.radius-1e-5);
 auto sample=[](double from,double to,const std::function<double(double)>& f){std::vector<Segment> out;std::function<void(double,double,double,double,int)> append;
  append=[&](double a,double ya,double b,double yb,int depth){const double mid=(a+b)/2,ym=f(mid);const bool finiteEnds=std::isfinite(ya)&&std::isfinite(yb)&&std::abs(ya)<100&&std::abs(yb)<100;
   if(!finiteEnds||!std::isfinite(ym)||std::abs(ym)>=100){if(depth<14){append(a,ya,mid,ym,depth+1);append(mid,ym,b,yb,depth+1);}return;}
   const double error=std::abs(ym-(ya+yb)/2),jump=std::abs(yb-ya);
   if(depth<14&&(error>.002||b-a>.04||jump>(to-from)*.12)){append(a,ya,mid,ym,depth+1);append(mid,ym,b,yb,depth+1);return;}
   out.push_back({{a,ya},{b,yb}});
  };
  for(int i=0;i<64;i++){const double a=from+(to-from)*i/64,b=from+(to-from)*(i+1)/64;append(a,f(a),b,f(b),0);}return out;};
 std::vector<Segment> ramp=sample(1,9,[](double x){return 7.5-.5*x;});
 Simulation levelOne(c,{1.2,9},ramp,{{3.6,5.7},{6.1,4.45},{8.2,3.4}},{{{8.7,.2},{8.7,3.1}}});
 Simulation checkpointOne(c,{1.2,9},ramp,{{3.6,5.7},{6.1,4.45},{8.2,3.4}},{{{8.7,.2},{8.7,3.1}}});checkpointOne.step(60);std::cout<<std::setprecision(12)<<"CHECKPOINT marble-01 "<<checkpointOne.state().position.x<<" "<<checkpointOne.state().position.y<<" "<<checkpointOne.state().velocity.x<<" "<<checkpointOne.state().velocity.y<<"\n";
 for(int i=0;i<30000&&levelOne.state().running;i++)levelOne.step();
 require(std::all_of(levelOne.state().stars.begin(),levelOne.state().stars.end(),[](bool x){return x;}));
 std::cout<<std::setprecision(12)<<"SCENARIO marble-01 "<<levelOne.state().position.x<<" "<<levelOne.state().position.y<<" "<<levelOne.state().time<<" ";for(bool x:levelOne.state().stars)std::cout<<x;std::cout<<" "<<levelOne.state().lost<<"\n";
 auto rampPartial=sample(1,5,[](double x){return 7.5-.5*x;});Simulation partialOne(c,{1.2,9},rampPartial,{{3.6,5.7},{6.1,4.45},{8.2,3.4}},{{{8.7,.2},{8.7,3.1}}});for(int i=0;i<10000&&partialOne.state().running;i++)partialOne.step();const auto countStars=[](const State& s){return std::count(s.stars.begin(),s.stars.end(),true);};require(countStars(partialOne.state())>0&&countStars(partialOne.state())<3);
 Simulation wrongOne(c,{1.2,9},{},{{3.6,5.7},{6.1,4.45},{8.2,3.4}},{{{8.7,.2},{8.7,3.1}}});for(int i=0;i<5000&&wrongOne.state().running;i++)wrongOne.step();require(wrongOne.state().lost&&countStars(wrongOne.state())==0);
 auto bowl=sample(1,9,[](double x){return .1*(x-5)*(x-5)+6;});
 Simulation levelTwo(c,{1.2,9},bowl,{{2.8,6.484},{5.3,6.009},{8,6.9}},{{{4.1,3.8},{4.1,5.6}},{{7.2,.3},{7.2,2.7}}});
 Simulation checkpointTwo(c,{1.2,9},bowl,{{2.8,6.484},{5.3,6.009},{8,6.9}},{{{4.1,3.8},{4.1,5.6}},{{7.2,.3},{7.2,2.7}}});checkpointTwo.step(60);std::cout<<std::setprecision(12)<<"CHECKPOINT marble-02 "<<checkpointTwo.state().position.x<<" "<<checkpointTwo.state().position.y<<" "<<checkpointTwo.state().velocity.x<<" "<<checkpointTwo.state().velocity.y<<"\n";
 for(int i=0;i<30000&&levelTwo.state().running;i++)levelTwo.step();
 require(std::all_of(levelTwo.state().stars.begin(),levelTwo.state().stars.end(),[](bool x){return x;}));
 std::cout<<std::setprecision(12)<<"SCENARIO marble-02 "<<levelTwo.state().position.x<<" "<<levelTwo.state().position.y<<" "<<levelTwo.state().time<<" ";for(bool x:levelTwo.state().stars)std::cout<<x;std::cout<<" "<<levelTwo.state().lost<<"\n";
 auto bowlPartial=sample(1,5.5,[](double x){return .1*(x-5)*(x-5)+6;});Simulation partialTwo(c,{1.2,9},bowlPartial,{{2.8,6.484},{5.3,6.009},{8,6.9}},{{{4.1,3.8},{4.1,5.6}},{{7.2,.3},{7.2,2.7}}});for(int i=0;i<10000&&partialTwo.state().running;i++)partialTwo.step();require(countStars(partialTwo.state())>0&&countStars(partialTwo.state())<3);
 Simulation wrongTwo(c,{1.2,9},{},{{2.8,6.484},{5.3,6.009},{8,6.9}},{{{4.1,3.8},{4.1,5.6}},{{7.2,.3},{7.2,2.7}}});for(int i=0;i<5000&&wrongTwo.state().running;i++)wrongTwo.step();require(wrongTwo.state().lost&&countStars(wrongTwo.state())==0);
 auto track1=sample(1,3.5,[](double x){return 7.8-.5*x;});auto track2=sample(3.5,6.5,[](double x){return 6.05-.45*(x-3.5);});auto track3=sample(6.5,9.5,[](double x){return 4.7-.55*(x-6.5);});
 track1.insert(track1.end(),track2.begin(),track2.end());track1.insert(track1.end(),track3.begin(),track3.end());
 Simulation levelThree(c,{1.2,9},track1,{{2.6,6.5},{5,5.375},{8.4,3.655}},{{{2.5,.2},{2.5,5.9}},{{4,.3},{4,5.5}},{{7.9,.3},{7.9,3.4}}});
 Simulation checkpointThree(c,{1.2,9},track1,{{2.6,6.5},{5,5.375},{8.4,3.655}},{{{2.5,.2},{2.5,5.9}},{{4,.3},{4,5.5}},{{7.9,.3},{7.9,3.4}}});checkpointThree.step(60);std::cout<<std::setprecision(12)<<"CHECKPOINT marble-03 "<<checkpointThree.state().position.x<<" "<<checkpointThree.state().position.y<<" "<<checkpointThree.state().velocity.x<<" "<<checkpointThree.state().velocity.y<<"\n";
 for(int i=0;i<30000&&levelThree.state().running;i++)levelThree.step();
 require(std::all_of(levelThree.state().stars.begin(),levelThree.state().stars.end(),[](bool x){return x;}));
 std::cout<<std::setprecision(12)<<"SCENARIO marble-03 "<<levelThree.state().position.x<<" "<<levelThree.state().position.y<<" "<<levelThree.state().time<<" ";for(bool x:levelThree.state().stars)std::cout<<x;std::cout<<" "<<levelThree.state().lost<<"\n";
 auto partialTrack=sample(1,3.2,[](double x){return 9.1-x;});Simulation partialThree(c,{1.2,9},partialTrack,{{2.6,6.5},{5,5.375},{8.4,3.655}},{{{2.5,.2},{2.5,5.9}},{{4,.3},{4,5.5}},{{7.9,.3},{7.9,3.4}}});for(int i=0;i<10000&&partialThree.state().running;i++)partialThree.step();require(countStars(partialThree.state())>0&&countStars(partialThree.state())<3);
 Simulation wrongThree(c,{1.2,9},{},{{2.6,6.5},{5,5.375},{8.4,3.655}},{{{2.5,.2},{2.5,5.9}},{{4,.3},{4,5.5}},{{7.9,.3},{7.9,3.4}}});for(int i=0;i<5000&&wrongThree.state().running;i++)wrongThree.step();require(wrongThree.state().lost&&countStars(wrongThree.state())==0);
 Simulation partial(c,{1.2,9},{},{{1.2,8.8},{5,5},{8,2}});for(int i=0;i<2000&&partial.state().running;i++)partial.step();
 require(partial.state().stars[0]&&!partial.state().stars[1]&&!partial.state().stars[2]);
 Simulation wrong(c,{1.2,9},{},{{5,8},{5,5},{5,2}});for(int i=0;i<2000&&wrong.state().running;i++)wrong.step();
 require(wrong.state().lost&&!std::any_of(wrong.state().stars.begin(),wrong.state().stars.end(),[](bool x){return x;}));
 Config finer=c;finer.fixedDt=1.0/480;Simulation coarse(c,{2,8},{},{}),fine(finer,{2,8},{},{});coarse.step(96);fine.step(192);
 require(std::abs(coarse.state().position.y-fine.state().position.y)<1e-10);
 std::cout<<"marble numerical checks passed\n";
}
