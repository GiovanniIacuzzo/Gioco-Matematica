add_executable(marble-numerical-tests test_marble.cpp)
target_link_libraries(marble-numerical-tests PRIVATE marble_core ruscello_options)
add_test(NAME marble-numerical COMMAND marble-numerical-tests)
