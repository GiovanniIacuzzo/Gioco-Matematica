#include "boundary.hpp"
#include "face.hpp"

#include <algorithm>
#include <cmath>

namespace ruscello {
double outward_discharge(const Boundary &boundary, double h, double z, double u) {
  const double head = std::max(0., z + h - std::max(boundary.crest_m, boundary.tailwater_m));
  switch (boundary.kind) {
  case BoundaryKind::wall:
    return 0.;
  case BoundaryKind::free_outflow:
    return h * std::max(u, 0.);
  case BoundaryKind::discharge:
    return h > dry_depth_m ? boundary.discharge_m2_s : std::min(boundary.discharge_m2_s, 0.);
  case BoundaryKind::weir:
    return h > dry_depth_m ? boundary.coefficient * head * std::sqrt(2 * gravity_m_s2 * head)
                           : 0.;
  case BoundaryKind::gate:
    return boundary.coefficient * std::min(h, boundary.opening_m) *
           std::sqrt(2 * gravity_m_s2 * head);
  }
  return 0.;
}
} // namespace ruscello
