cmake_minimum_required(VERSION 3.25)
project(VivaStudio VERSION 1.0.0 LANGUAGES CXX RC)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")
set(V "${CMAKE_CURRENT_SOURCE_DIR}/sdk")
set(core src/Instrument.cpp src/Panel.cpp src/Assets.rc)
add_compile_definitions(UNICODE _UNICODE NOMINMAX RELEASE=1)
add_compile_options($<$<COMPILE_LANGUAGE:CXX>:/utf-8>)
include_directories(assets)
link_libraries(gdiplus comctl32 comdlg32 shlwapi winmm ole32 user32 gdi32 uuid)
add_library(Plugin MODULE ${core} src/Plugin.cpp
 ${V}/base/source/baseiids.cpp ${V}/base/source/fbuffer.cpp ${V}/base/source/fdebug.cpp ${V}/base/source/fobject.cpp
 ${V}/base/source/fstreamer.cpp ${V}/base/source/fstring.cpp ${V}/base/source/updatehandler.cpp
 ${V}/base/thread/source/fcondition.cpp ${V}/base/thread/source/flock.cpp
 ${V}/pluginterfaces/base/conststringtable.cpp ${V}/pluginterfaces/base/coreiids.cpp ${V}/pluginterfaces/base/funknown.cpp ${V}/pluginterfaces/base/ustring.cpp
 ${V}/public.sdk/source/common/commoniids.cpp ${V}/public.sdk/source/common/commonstringconvert.cpp ${V}/public.sdk/source/common/pluginview.cpp
 ${V}/public.sdk/source/common/threadchecker_win32.cpp
 ${V}/public.sdk/source/vst/utility/stringconvert.cpp ${V}/public.sdk/source/vst/vstinitiids.cpp
 ${V}/public.sdk/source/vst/vstbus.cpp ${V}/public.sdk/source/vst/vstcomponentbase.cpp ${V}/public.sdk/source/vst/vstparameters.cpp
 ${V}/public.sdk/source/vst/vstsinglecomponenteffect.cpp
 ${V}/public.sdk/source/main/dllmain.cpp ${V}/public.sdk/source/main/pluginfactory.cpp)
target_include_directories(Plugin PRIVATE ${V})
set_target_properties(Plugin PROPERTIES OUTPUT_NAME "Guitarra Viva" SUFFIX ".vst3" PREFIX "" LIBRARY_OUTPUT_DIRECTORY_RELEASE "${CMAKE_SOURCE_DIR}/dist")
if(EXISTS "${CMAKE_SOURCE_DIR}/src/Standalone.cpp")
 add_executable(Player WIN32 ${core} src/Standalone.cpp)
 set_target_properties(Player PROPERTIES OUTPUT_NAME "Guitarra Viva Studio" RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_SOURCE_DIR}/dist")
endif()
