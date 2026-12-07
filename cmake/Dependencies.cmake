# The scaffold has no mandatory external C++ dependency.
if(RUSCELLO_ENABLE_EIGEN)
  find_package(Eigen3 3.4 CONFIG REQUIRED)
endif()
