#include "grid.hpp"
#include <doctest/doctest.h>

#include <algorithm>
#include <cmath>
#include <cstring>

using ruscello::Grid;
using ruscello::Water;

TEST_CASE("A rough lake with wet and dry cells stays still") {
  constexpr std::size_t n = 64;
  std::vector<double> bed(n * n / 2);
  std::vector<Water> initial(bed.size());
  for (std::size_t i = 0; i < bed.size(); ++i) {
    bed[i] = .42 * std::pow(std::sin(i % n * .07), 2) + .08 * std::cos(i / n * .19);
    initial[i].h = std::max(0., .3 - bed[i]);
  }
  Grid lake({n, n / 2, .06, .06, .025}, bed, initial);
  const auto volume = lake.volume();
  lake.advance_to(.7);
  for (std::size_t i = 0; i < bed.size(); ++i) {
    CHECK(std::abs(lake.water()[i].h - initial[i].h) < 1e-13);
    CHECK(std::abs(lake.water()[i].hu) < 1e-13);
    CHECK(std::abs(lake.water()[i].hv) < 1e-13);
  }
  CHECK(std::abs(lake.volume() - volume) < 1e-14);
}

TEST_CASE("Dry-bed dam break approaches the Ritter solution and is deterministic") {
  constexpr std::size_t n = 512;
  constexpr double dx = 10. / n, t = .4, gravity = 9.81;
  std::vector<Water> initial(n);
  for (std::size_t i = 0; i < n / 2; ++i)
    initial[i].h = 1.;
  Grid a({n, 1, dx, 1., 0.}, std::vector<double>(n), initial);
  Grid b = a;
  const double mass = a.volume();
  a.advance_to(t);
  b.advance_to(t);
  double error = 0.;
  const double c = std::sqrt(gravity);
  for (std::size_t i = 0; i < n; ++i) {
    const double x = (i + .5) * dx - 5, xi = x / t;
    const double exact = xi < -c      ? 1.
                         : xi > 2 * c ? 0.
                                      : std::pow((2 * c - xi) / 3, 2) / gravity;
    error += std::abs(a.water()[i].h - exact) * dx;
  }
  CHECK(error < .06);
  CHECK(std::abs(a.volume() - mass) < 2e-14);
  CHECK(std::memcmp(a.water().data(), b.water().data(), n * sizeof(Water)) == 0);
}

TEST_CASE("A stationary smooth transverse wave retains its profile") {
  constexpr std::size_t n = 128;
  std::vector<Water> initial(n);
  for (std::size_t i = 0; i < n; ++i)
    initial[i] = {1., 0., .1 * std::sin(i * .05)};
  Grid wave({n, 1, .05, 1., 0.}, std::vector<double>(n), initial);
  wave.advance_to(.7);
  for (std::size_t i = 0; i < n; ++i) {
    CHECK(std::abs(wave.water()[i].hu) < 1e-13);
    CHECK(std::abs(wave.water()[i].hv - initial[i].hv) < 1e-13);
  }
}

TEST_CASE("A smooth advected transverse wave converges close to order two") {
  const auto error = [](std::size_t n) {
    constexpr double pi = 3.141592653589793, speed = .4, t = .7;
    const auto profile = [&](double x) { return .1 * std::sin(2 * pi * x); };
    const double dx = 1. / n;
    std::vector<Water> initial(n);
    for (std::size_t i = 0; i < n; ++i)
      initial[i] = {1., speed, profile((i + .5) * dx)};
    Grid wave({n, 1, dx, 1., 0., true}, std::vector<double>(n), initial);
    wave.advance_to(t);
    double l1 = 0.;
    for (std::size_t i = 0; i < n; ++i)
      l1 += dx * std::abs(wave.water()[i].hv - profile((i + .5) * dx - speed * t));
    return l1;
  };
  const double e64 = error(64), e128 = error(128), e256 = error(256);
  const double order = std::log2(e128 / e256);
  MESSAGE("Smooth L1 (64, 128, 256): ", e64, ", ", e128, ", ", e256);
  MESSAGE("MUSCL / SSP-RK2, observed order 128 → 256: ", order);
  CHECK(order > 1.75);
  CHECK(order < 2.25);
}

TEST_CASE("Wet-bed dam break approaches the Stoker solution") {
  constexpr std::size_t n = 640;
  constexpr double dx = 10. / n, t = .4, g = 9.81, hr = .2;
  const double c = std::sqrt(g);
  const auto velocity_behind_shock = [](double h) {
    return (h - hr) * std::sqrt(g / 2 * (1. / h + 1. / hr));
  };
  double lo = hr, hi = 1.;
  for (int i = 0; i < 55; ++i) {
    const double h = (lo + hi) / 2.;
    if (2 * (c - std::sqrt(g * h)) > velocity_behind_shock(h))
      lo = h;
    else
      hi = h;
  }
  const double middle = (lo + hi) / 2, velocity = velocity_behind_shock(middle);
  const double fan_tail = velocity - std::sqrt(g * middle);
  const double shock = middle * velocity / (middle - hr);
  std::vector<Water> initial(n);
  for (std::size_t i = 0; i < n; ++i)
    initial[i].h = i < n / 2 ? 1. : hr;
  Grid dam({n, 1, dx, 1., 0.}, std::vector<double>(n), initial);
  dam.advance_to(t);
  double error = 0.;
  for (std::size_t i = 0; i < n; ++i) {
    const double xi = ((i + .5) * dx - 5) / t;
    double exact = hr;
    if (xi < -c)
      exact = 1.;
    else if (xi < fan_tail)
      exact = std::pow((2 * c - xi) / 3, 2) / g;
    else if (xi < shock)
      exact = middle;
    error += dx * std::abs(dam.water()[i].h - exact);
  }
  MESSAGE("Stoker, L1 error: ", error);
  CHECK(error < .055);
  CHECK(std::abs(dam.volume() - 6.) < 2e-14);
}

TEST_CASE("The translating Thacker bowl wets and dries cells") {
  constexpr std::size_t cols = 96, rows = 80;
  constexpr double dx = 4. / cols, dy = 4. / rows, a = .1, H = .1, amplitude = .3, t = 1.;
  const double omega = std::sqrt(2 * 9.81 * a);
  const auto reference = [&](double x, double y, double time) {
    const double offset = x - amplitude * std::cos(omega * time);
    return std::max(0., H - a * (offset * offset + y * y));
  };
  std::vector<double> bed(cols * rows);
  std::vector<Water> water(cols * rows);
  for (std::size_t i = 0; i < bed.size(); ++i) {
    const double x = (i % cols + .5) * dx - 2, y = (i / cols + .5) * dy - 2;
    bed[i] = a * (x * x + y * y);
    water[i].h = reference(x, y, 0);
  }
  Grid bowl({cols, rows, dx, dy, 0.}, bed, water);
  const double mass = bowl.volume();
  bowl.advance_to(t);
  double error = 0;
  bool wet = false, dry = false;
  for (std::size_t i = 0; i < bed.size(); ++i) {
    const double x = (i % cols + .5) * dx - 2, y = (i / cols + .5) * dy - 2;
    const double h = bowl.water()[i].h;
    error += dx * dy * std::abs(h - reference(x, y, t));
    wet |= water[i].h == 0. && h > .01;
    dry |= water[i].h > .01 && h < .002;
  }
  MESSAGE("Thacker, L1 error: ", error);
  CHECK(wet);
  CHECK(dry);
  CHECK(error < .035);
  CHECK(std::abs(bowl.volume() - mass) < 2e-14);
}

TEST_CASE("Prescribed inlet and gate outflow are included in the mass balance") {
  constexpr std::size_t n = 64;
  Grid channel({n, 1, .05, 1., .01}, std::vector<double>(n),
               std::vector<Water>(n, {.35, 0, 0}));
  const auto mass = channel.volume();
  channel.set_boundary(ruscello::Side::west, {ruscello::BoundaryKind::discharge, -.12});
  channel.set_boundary(ruscello::Side::east,
                       {ruscello::BoundaryKind::gate, 0., 0., .035, .05, .6});
  channel.advance_to(.4);
  CHECK(channel.boundary_volume() > 0.);
  CHECK(std::abs(channel.volume() - mass - channel.boundary_volume()) < 2e-14);
}

TEST_CASE("Free outflow and weir are dry and have no reverse discharge") {
  using ruscello::BoundaryKind;
  CHECK(ruscello::outward_discharge({BoundaryKind::free_outflow}, .2, 0., -.4) == 0.);
  CHECK(ruscello::outward_discharge({BoundaryKind::free_outflow}, .2, 0., .4) ==
        doctest::Approx(.08));
  CHECK(ruscello::outward_discharge({BoundaryKind::weir, 0., .2}, .1, 0., .05) == 0.);
  CHECK(ruscello::outward_discharge({BoundaryKind::weir, 0., .2}, .4, 0., .05) > 0.);
  CHECK(ruscello::outward_discharge({BoundaryKind::weir}, 0., 1., .05) == 0.);
}

TEST_CASE("A two-dimensional pulse is symmetric under exchange of axes") {
  constexpr std::size_t n = 40;
  std::vector<Water> initial(n * n);
  for (std::size_t i = 0; i < initial.size(); ++i) {
    const double x = (i % n + .5) / n - .5, y = (i / n + .5) / n - .5;
    initial[i].h = .11 + .16 * std::exp(-20 * (x * x + y * y));
  }
  Grid run({n, n, 1. / n, 1. / n, .02}, std::vector<double>(n * n), initial);
  run.advance_to(.18);
  double error = 0.;
  for (std::size_t i = 0; i < initial.size(); ++i) {
    const auto &a = run.water()[i], &b = run.water()[i % n * n + i / n];
    error = std::max({error, std::abs(a.h - b.h), std::abs(a.hu - b.hv)});
  }
  CHECK(error < 2e-13);
}
