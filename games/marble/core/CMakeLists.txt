add_library(marble_core STATIC src/marble.cpp src/marble_c.cpp)
target_include_directories(marble_core PUBLIC include)
target_link_libraries(marble_core PRIVATE ruscello_options)
