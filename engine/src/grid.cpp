#include "grid.hpp"
#include "face.hpp"

#include <algorithm>
#include <cmath>
#include <limits>
#include <stdexcept>
#include <utility>

namespace ruscello {
namespace {
double velocity(double momentum, double h) { return h > dry_depth_m ? momentum / h : 0.; }

double minmod(double a, double b) {
  return a * b <= 0. ? 0. : std::copysign(std::min(std::abs(a), std::abs(b)), a);
}

Water add(Water a, Water b, double dt) {
  return {a.h + dt * b.h, a.hu + dt * b.hu, a.hv + dt * b.hv};
}

void check(Water &w) {
  if (!std::isfinite(w.h) || !std::isfinite(w.hu) || !std::isfinite(w.hv) || w.h < -1e-12)
    throw std::runtime_error("Negative or nonfinite shallow-water state");
  if (w.h <= dry_depth_m) {
    w.h = std::max(w.h, 0.);
    w.hu = w.hv = 0.;
  }
}
} // namespace

Grid::Grid(GridSpec spec, std::vector<double> bed, std::vector<Water> initial)
    : spec_(spec), bed_(std::move(bed)), water_(std::move(initial)) {
  const auto size = spec_.cols * spec_.rows;
  if (!size || bed_.size() != size || water_.size() != size || !std::isfinite(spec_.dx) ||
      !std::isfinite(spec_.dy) || !std::isfinite(spec_.manning) || spec_.dx <= 0. ||
      spec_.dy <= 0. || spec_.manning < 0.)
    throw std::invalid_argument("Invalid shallow-water grid");
  if (!std::all_of(bed_.begin(), bed_.end(),
                   [](double value) { return std::isfinite(value); }))
    throw std::invalid_argument("Invalid shallow-water bathymetry");
  for (auto &w : water_)
    check(w);
  east_.assign(size, 1.);
  south_.assign(size, 1.);
  initial_stage_.resize(size);
  stage_.resize(size);
  rhs_.resize(size);
  slopes_.resize(size);
}

void Grid::set_boundary(Side side, Boundary boundary) {
  if (!std::isfinite(boundary.discharge_m2_s) || !std::isfinite(boundary.crest_m) ||
      !std::isfinite(boundary.opening_m) || !std::isfinite(boundary.tailwater_m) ||
      !std::isfinite(boundary.coefficient) || boundary.coefficient < 0 ||
      boundary.opening_m < 0)
    throw std::invalid_argument("Invalid boundary");
  boundaries_.at(static_cast<std::size_t>(side)) = boundary;
}

void Grid::set_face_opening(std::size_t cell, bool east, double fraction) {
  if (!std::isfinite(fraction) || fraction < 0. || fraction > 1.)
    throw std::invalid_argument("Face opening outside [0,1]");
  (east ? east_ : south_).at(cell) = fraction;
}

void Grid::slopes(const std::vector<Water> &water, bool east) {
  std::fill(slopes_.begin(), slopes_.end(), Slope{});
  const auto stride = east ? 1 : spec_.cols;
  const auto span = east ? spec_.cols : spec_.rows;
  const auto &open = east ? east_ : south_;
  const bool periodic = east ? spec_.periodic_x : spec_.periodic_y;
  for (std::size_t i = 0; i < water.size(); ++i) {
    const auto offset = east ? i % spec_.cols : i / spec_.cols;
    if (!periodic && (offset == 0 || offset + 1 == span))
      continue;
    const auto previous = offset == 0 ? i + (span - 1) * stride : i - stride;
    const auto next = offset + 1 == span ? i - (span - 1) * stride : i + stride;
    if (open[i] < 1. || open[previous] < 1.)
      continue;
    const auto &l = water[previous], &c = water[i], &r = water[next];
    if (std::min({l.h, c.h, r.h}) <= dry_depth_m)
      continue;
    const double eta = c.h + bed_[i];
    const double delta = minmod(eta - l.h - bed_[previous], r.h + bed_[next] - eta);
    slopes_[i] = {std::clamp(delta, -2 * c.h, 2 * c.h),
                  minmod(velocity(c.hu, c.h) - velocity(l.hu, l.h),
                         velocity(r.hu, r.h) - velocity(c.hu, c.h)),
                  minmod(velocity(c.hv, c.h) - velocity(l.hv, l.h),
                         velocity(r.hv, r.h) - velocity(c.hv, c.h))};
  }
}

double Grid::boundary_rate(std::size_t i, Water w, bool east, bool lower, bool accumulate) {
  const auto side =
      east ? (lower ? Side::west : Side::east) : (lower ? Side::north : Side::south);
  const double sign = lower ? -1. : 1.;
  const double un = sign * velocity(east ? w.hu : w.hv, w.h);
  const double ut = velocity(east ? w.hv : w.hu, w.h);
  const auto &condition = boundaries_[static_cast<std::size_t>(side)];
  const double q = outward_discharge(condition, w.h, bed_[i], un);
  if (!accumulate)
    return q;
  const double scale = 1. / (east ? spec_.dx : spec_.dy);
  const double critical = std::cbrt(q * q / gravity_m_s2);
  const double momentum_velocity = q < 0. ? q / std::max(w.h, critical) : un;
  const double pressure = gravity_m_s2 * w.h * w.h / 2.;
  rhs_[i].h -= scale * q;
  (east ? rhs_[i].hu : rhs_[i].hv) -= sign * scale * (pressure + q * momentum_velocity);
  (east ? rhs_[i].hv : rhs_[i].hu) -= scale * q * (q > 0. ? ut : 0.);
  return q;
}

double Grid::derivative(const std::vector<Water> &water) {
  double outward_m3_s = 0.;
  std::fill(rhs_.begin(), rhs_.end(), Water{});
  for (bool east : {true, false}) {
    const auto stride = east ? 1 : spec_.cols;
    const auto span = east ? spec_.cols : spec_.rows;
    if (span < 2)
      continue;
    const auto &open = east ? east_ : south_;
    const bool periodic = east ? spec_.periodic_x : spec_.periodic_y;
    const double inverse_spacing = 1. / (east ? spec_.dx : spec_.dy);
    slopes(water, east);
    const auto edge = [&](std::size_t i, double direction) {
      const auto &w = water[i];
      const auto &s = slopes_[i];
      const double h = std::max(0., w.h + direction * s.surface);
      const double u = velocity(w.hu, w.h) + direction * s.u;
      const double v = velocity(w.hv, w.h) + direction * s.v;
      return Cell{h, h * (east ? u : v), h * (east ? v : u), bed_[i]};
    };
    for (std::size_t i = 0; i < water.size(); ++i) {
      const auto offset = east ? i % spec_.cols : i / spec_.cols;
      double &left_normal = east ? rhs_[i].hu : rhs_[i].hv;
      const double width = east ? spec_.dy : spec_.dx;
      if (!periodic && offset == 0)
        outward_m3_s += width * boundary_rate(i, water[i], east, true, true);
      if (!periodic && offset + 1 == span) {
        outward_m3_s += width * boundary_rate(i, water[i], east, false, true);
        continue;
      }
      const auto j = offset + 1 == span ? i - (span - 1) * stride : i + stride;
      const auto f = face_flux(edge(i, .5), edge(j, -.5), open[i]);
      rhs_[i].h -= inverse_spacing * f.mass;
      rhs_[j].h += inverse_spacing * f.mass;
      left_normal -= inverse_spacing * f.normal_left;
      (east ? rhs_[j].hu : rhs_[j].hv) += inverse_spacing * f.normal_right;
      (east ? rhs_[i].hv : rhs_[i].hu) -= inverse_spacing * f.tangent;
      (east ? rhs_[j].hv : rhs_[j].hu) += inverse_spacing * f.tangent;
    }
  }
  return outward_m3_s;
}

void Grid::friction(std::vector<Water> &water, double dt) const {
  if (!spec_.manning)
    return;
  for (auto &w : water) {
    if (w.h <= dry_depth_m)
      continue;
    const double speed = std::hypot(w.hu, w.hv) / w.h;
    const double damping = 1 + dt * gravity_m_s2 * spec_.manning * spec_.manning * speed /
                                   std::pow(w.h, 4. / 3.);
    w.hu /= damping;
    w.hv /= damping;
  }
}

double Grid::stable_dt(const std::vector<Water> &water, double cfl) const {
  double x = 0., y = 0.;
  for (const auto &w : water) {
    const double c = std::sqrt(gravity_m_s2 * w.h);
    x = std::max(x, std::abs(velocity(w.hu, w.h)) + c);
    y = std::max(y, std::abs(velocity(w.hv, w.h)) + c);
  }
  const double rate =
      (spec_.cols > 1 ? x / spec_.dx : 0.) + (spec_.rows > 1 ? y / spec_.dy : 0.);
  return rate > 0. ? cfl / rate : std::numeric_limits<double>::infinity();
}

double Grid::step(double upper_dt_s, double cfl) {
  if (!std::isfinite(upper_dt_s) || upper_dt_s <= 0. || !(cfl > 0. && cfl <= .5))
    throw std::invalid_argument("Invalid time step or CFL number");
  auto dt = std::min(upper_dt_s, stable_dt(water_, cfl));
  const auto limit_outflow = [&](std::size_t i, bool east, bool lower, double spacing) {
    const auto &w = water_[i];
    if (w.h <= dry_depth_m)
      return;
    const double rate = boundary_rate(i, w, east, lower, false) / spacing;
    if (rate > 0.)
      dt = std::min(dt, .5 * cfl * w.h / rate);
  };
  if (!spec_.periodic_x && spec_.cols > 1) {
    for (std::size_t row = 0; row < spec_.rows; ++row) {
      if (boundaries_[0].kind != BoundaryKind::wall)
        limit_outflow(row * spec_.cols, true, true, spec_.dx);
      if (boundaries_[1].kind != BoundaryKind::wall)
        limit_outflow((row + 1) * spec_.cols - 1, true, false, spec_.dx);
    }
  }
  if (!spec_.periodic_y && spec_.rows > 1) {
    for (std::size_t col = 0; col < spec_.cols; ++col) {
      if (boundaries_[2].kind != BoundaryKind::wall)
        limit_outflow(col, false, true, spec_.dy);
      if (boundaries_[3].kind != BoundaryKind::wall)
        limit_outflow((spec_.rows - 1) * spec_.cols + col, false, false, spec_.dy);
    }
  }
  initial_stage_ = water_;
  friction(initial_stage_, dt / 2.);
  const double first_outflow = derivative(initial_stage_);
  for (std::size_t i = 0; i < stage_.size(); ++i) {
    stage_[i] = add(initial_stage_[i], rhs_[i], dt);
    check(stage_[i]);
  }
  const double second_outflow = derivative(stage_);
  for (std::size_t i = 0; i < stage_.size(); ++i) {
    const auto a = initial_stage_[i], b = add(stage_[i], rhs_[i], dt);
    stage_[i] = {.5 * (a.h + b.h), .5 * (a.hu + b.hu), .5 * (a.hv + b.hv)};
    check(stage_[i]);
  }
  friction(stage_, dt / 2.);
  water_.swap(stage_);
  boundary_volume_m3_ -= dt * (first_outflow + second_outflow) / 2.;
  time_s_ += dt;
  return dt;
}

void Grid::advance_to(double target_s) {
  if (!std::isfinite(target_s) || target_s < time_s_)
    throw std::invalid_argument("Invalid target time");
  while (target_s - time_s_ > 1e-13)
    step(target_s - time_s_);
}

double Grid::volume() const {
  double sum = 0., compensation = 0.;
  for (const auto &w : water_) {
    const double term = w.h - compensation;
    const double next = sum + term;
    compensation = (next - sum) - term;
    sum = next;
  }
  return sum * spec_.dx * spec_.dy;
}
} // namespace ruscello
