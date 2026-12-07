add_library(ruscello_core STATIC
  src/foundation/config.cpp
  src/fluid/simulation.cpp
  src/grid/mac_grid.cpp
  src/operators/discrete_operators.cpp
  src/particles/particle_transfer.cpp
  src/linear/pressure_solver.cpp
)
target_include_directories(ruscello_core PUBLIC include)
target_link_libraries(ruscello_core PRIVATE ruscello_options)
if(RUSCELLO_ENABLE_EIGEN)
  target_link_libraries(ruscello_core PRIVATE Eigen3::Eigen)
endif()
