#include "face.hpp"

#include <algorithm>
#include <cmath>

namespace ruscello {
namespace {
struct State {
  double h;
  double u;
  double v;
};
struct Flux {
  double h;
  double normal;
  double tangent;
};

double pressure(double h) { return gravity_m_s2 * h * h / 2; }

State hydrostatic(Cell cell, double bottom) {
  const double h = std::max(0., cell.depth + cell.bed - bottom);
  if (cell.depth <= dry_depth_m || h <= dry_depth_m)
    return {0., 0., 0.};
  return {h, cell.normal / cell.depth, cell.tangent / cell.depth};
}

Flux physical(State state) {
  const double discharge = state.h * state.u;
  return {discharge, discharge * state.u + pressure(state.h), discharge * state.v};
}

Flux hllc(State left, State right) {
  if (left.h == 0. && right.h == 0.)
    return {};
  const double cl = std::sqrt(gravity_m_s2 * left.h);
  const double cr = std::sqrt(gravity_m_s2 * right.h);
  const double sl = left.h == 0. ? right.u - 2 * cr
                                : right.h == 0. ? left.u - cl
                                               : std::min(left.u - cl, right.u - cr);
  const double sr = right.h == 0. ? left.u + 2 * cl
                                 : left.h == 0. ? right.u + cr
                                               : std::max(left.u + cl, right.u + cr);
  if (sl >= 0.)
    return physical(left);
  if (sr <= 0.)
    return physical(right);

  const double denominator = right.h * (right.u - sr) - left.h * (left.u - sl);
  const double contact =
      (sl * right.h * (right.u - sr) - sr * left.h * (left.u - sl)) / denominator;
  const auto fl = physical(left);
  const auto fr = physical(right);
  const double hll_mass = (sr * fl.h - sl * fr.h + sl * sr * (right.h - left.h)) / (sr - sl);
  const double hll_normal = (sr * fl.normal - sl * fr.normal +
                             sl * sr * (right.h * right.u - left.h * left.u)) /
                            (sr - sl);
  return {hll_mass, hll_normal, hll_mass * (contact >= 0. ? left.v : right.v)};
}
} // namespace

FaceFlux face_flux(Cell left, Cell right, double open_fraction) {
  const double bottom = std::max(left.bed, right.bed);
  const auto l = hydrostatic(left, bottom);
  const auto r = hydrostatic(right, bottom);
  const auto flux = hllc(l, r);
  const double open = std::clamp(open_fraction, 0., 1.);
  return {open * flux.h, pressure(left.depth) + open * (flux.normal - pressure(l.h)),
          pressure(right.depth) + open * (flux.normal - pressure(r.h)),
          open * flux.tangent};
}
} // namespace ruscello
