/* Some toolchains leave this small Windows header out, or spell it in lower case. */
#pragma once
#include <stdint.h>
#ifndef __EventRegistrationToken_struct_DEFINED
#define __EventRegistrationToken_struct_DEFINED
typedef struct EventRegistrationToken { int64_t value; } EventRegistrationToken;
#endif
