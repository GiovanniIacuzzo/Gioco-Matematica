#define DOCTEST_CONFIG_IMPLEMENT_WITH_MAIN
#include <doctest/doctest.h>
#include "face.hpp"

#include <cmath>

using ruscello::Cell;
using ruscello::face_flux;
using ruscello::gravity_m_s2;

TEST_CASE("Lake at rest balances the pressure of each cell on a bed step") {
  const auto flow = face_flux({.8, 0, 0, .2}, {.3, 0, 0, .7}, .65);
  CHECK(flow.mass == doctest::Approx(0).epsilon(1e-14));
  CHECK(flow.normal_left == doctest::Approx(gravity_m_s2 * .8 * .8 / 2));
  CHECK(flow.normal_right == doctest::Approx(gravity_m_s2 * .3 * .3 / 2));
}

TEST_CASE("A closed wall has zero mass and transverse flux") {
  const auto flow = face_flux({1, 2, .5, 0}, {.2, -1, .1, 0}, 0);
  CHECK(flow.mass == 0);
  CHECK(flow.tangent == 0);
}

TEST_CASE("The numerical flux is symmetric under reflection, including a dry side") {
  for (const Cell right : {Cell{.25, .02, -.1, .09}, Cell{0, 0, 0, .04}}) {
    const Cell left{.8, .15, .12, .02};
    const auto a = face_flux(left, right, .75);
    const auto b = face_flux({right.depth, -right.normal, right.tangent, right.bed},
                             {left.depth, -left.normal, left.tangent, left.bed}, .75);
    CHECK(std::isfinite(a.mass));
    CHECK(a.mass == doctest::Approx(-b.mass));
    CHECK(a.normal_left == doctest::Approx(b.normal_right));
    CHECK(a.normal_right == doctest::Approx(b.normal_left));
    CHECK(a.tangent == doctest::Approx(-b.tangent));
  }
}

TEST_CASE("A transverse contact at rest does not diffuse tangential momentum") {
  const auto flow = face_flux({1, 0, 2, 0}, {1, 0, -3, 0}, 1);
  CHECK(flow.mass == 0);
  CHECK(flow.tangent == 0);
}
