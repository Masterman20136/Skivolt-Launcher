cmake_minimum_required(VERSION 3.22.1)
project("skivolt_runtime")

add_library(
    skivolt_runtime
    SHARED
    skivolt_runtime.cpp
)

find_library(log-lib log)
find_library(android-lib android)
find_library(egl-lib EGL)
find_library(gles3-lib GLESv3)

target_link_libraries(
    skivolt_runtime
    ${log-lib}
    ${android-lib}
    ${egl-lib}
    ${gles3-lib}
    dl
)