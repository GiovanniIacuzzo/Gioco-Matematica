add_library(ruscello_c STATIC src/ruscello_c.cpp)
target_include_directories(ruscello_c PUBLIC include)
target_link_libraries(ruscello_c PUBLIC ruscello_core PRIVATE ruscello_options)
