/* Offlance for Mac. A window around the page in Resources/app, plus the few things a page can't do alone:
   keep data in one folder, hold a menu bar timer, notice when you're away, and show save and open panels.
   It talks to AppKit and WebKit through the Objective-C runtime, so it builds anywhere with: python3 mac/build.py
   Licence: AGPL-3.0 */
#include <ctype.h>
#include <arpa/inet.h>
#include <dirent.h>
#include <dlfcn.h>
#include <netinet/in.h>
#include <pthread.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <time.h>
#include <unistd.h>

#ifndef VERSION
#define VERSION "0.9.5"
#define BUILT "30 Dec 2026"
#endif

typedef void *id;
typedef void *SEL;
typedef struct { double x, y, w, h; } Rect;
typedef struct { double w, h; } Size;

static id (*cls)(const char *);
static SEL (*sel)(const char *);
static void *msg;
static double (*idleSecs)(int, unsigned);

/* Every call is cast to its exact shape, because Apple silicon passes variadic arguments differently. */
#define ID(o, s) ((id(*)(id, SEL))msg)(o, sel(s))
#define ID1(o, s, a) ((id(*)(id, SEL, id))msg)(o, sel(s), (id)(a))
#define ID2(o, s, a, b) ((id(*)(id, SEL, id, id))msg)(o, sel(s), (id)(a), (id)(b))
#define ID3(o, s, a, b, c) ((id(*)(id, SEL, id, id, id))msg)(o, sel(s), (id)(a), (id)(b), (id)(c))
#define NUM(o, s) ((long(*)(id, SEL))msg)(o, sel(s))
#define SETL(o, s, a) ((void (*)(id, SEL, long))msg)(o, sel(s), (long)(a))
#define SETB(o, s, a) ((void (*)(id, SEL, signed char))msg)(o, sel(s), (signed char)(a))
#define CAN(o, s) ((signed char (*)(id, SEL, SEL))msg)(o, sel("respondsToSelector:"), sel(s))
#define STR(c) ID1(cls("NSString"), "stringWithUTF8String:", c)
#define UTF(o) ((const char *(*)(id, SEL))msg)(o, sel("UTF8String"))

static char RES[2048], DIR_[2048];
static id me, app, win, web, bar;

/* ---------- files ---------- */

static char *readAll(const char *path, size_t *len) {
    FILE *f = fopen(path, "rb");
    if (!f) return NULL;
    fseek(f, 0, SEEK_END);
    long n = ftell(f);
    rewind(f);
    char *b = n < 0 ? NULL : malloc((size_t)n + 1);
    if (!b) { fclose(f); return NULL; }
    size_t got = fread(b, 1, (size_t)n, f);
    fclose(f);
    if (got != (size_t)n) { free(b); return NULL; }
    b[n] = 0;
    if (len) *len = (size_t)n;
    return b;
}

/* Writes beside the file and swaps it in, so a crash can't leave half a file. */
static int writeAll(const char *path, const void *data, size_t n) {
    char tmp[4200];
    snprintf(tmp, sizeof tmp, "%s.tmp", path);
    FILE *f = fopen(tmp, "wb");
    if (!f) return 0;
    int ok = fwrite(data, 1, n, f) == n && fflush(f) == 0 && fsync(fileno(f)) == 0;
    ok = fclose(f) == 0 && ok;
    if (ok && rename(tmp, path) == 0) return 1;
    unlink(tmp);
    return 0;
}

/* Names from the page may only be plain names: no folders, nothing hidden. */
static int plain(const char *s) {
    if (!*s || *s == '.' || strlen(s) > 120) return 0;
    for (; *s; s++)
        if (!isalnum((unsigned char)*s) && !strchr(" ._-", *s)) return 0;
    return 1;
}

/* 0.2 keeps its data in verve-data.json. 0.1.0 only knows data.json, so it can't overwrite newer data. */
static void dataFile(char *out, size_t n) {
    snprintf(out, n, "%s/verve-data.json", DIR_);
    if (access(out, F_OK) != 0) {
        char old[2200];
        snprintf(old, sizeof old, "%s/data.json", DIR_);
        if (access(old, F_OK) == 0) snprintf(out, n, "%s", old);
    }
}

static int saveData(const char *json) {
    char path[2200], day[16], back[2300];
    size_t n = strlen(json);
    if (n < 2 || json[0] != '{' || json[n - 1] != '}') return 0;
    snprintf(path, sizeof path, "%s/verve-data.json", DIR_);
    if (!writeAll(path, json, n)) return 0;
    time_t now = time(NULL);
    strftime(day, sizeof day, "%Y-%m-%d", localtime(&now));
    snprintf(back, sizeof back, "%s/backups/%s.json", DIR_, day);
    if (access(back, F_OK) != 0) writeAll(back, json, n);
    return 1;
}

/* Copies the data as it is on disk now to backups/NAME.json. Never replaces a backup. */
static int keepCopy(const char *name) {
    char from[2200], to[2400];
    if (!plain(name)) return 0;
    dataFile(from, sizeof from);
    snprintf(to, sizeof to, "%s/backups/%s.json", DIR_, name);
    if (access(to, F_OK) == 0) return 1;
    size_t n;
    char *b = readAll(from, &n);
    if (!b) return 0;
    int ok = writeAll(to, b, n);
    free(b);
    return ok;
}

static char *listBackups(void) {
    char path[2200];
    size_t cap = 4096, n = 1;
    char *o = malloc(cap);
    if (!o) return NULL;
    strcpy(o, "[");
    snprintf(path, sizeof path, "%s/backups", DIR_);
    DIR *d = opendir(path);
    struct dirent *e;
    while (d && (e = readdir(d))) {
        size_t l = strlen(e->d_name);
        if (l < 6 || strcmp(e->d_name + l - 5, ".json") || !plain(e->d_name)) continue;
        if (n + l + 8 > cap) {
            char *p = realloc(o, cap *= 2);
            if (!p) break;
            o = p;
        }
        n += (size_t)sprintf(o + n, "%s\"%s\"", n > 1 ? "," : "", e->d_name);
    }
    if (d) closedir(d);
    strcpy(o + n, "]");
    return o;
}

/* Clears out the app's own scheduled exports, all but the newest few, whether Offlance made them or an earlier
   version called Volnido. Any other name is left alone. */
static int ours(const char *n) {
    const char *P = " auto export 0000-00-00.zip";
    if (strncmp(n, "Offlance", 8) && strncmp(n, "Volnido", 7)) return 0;
    for (n += *n == 'O' ? 8 : 7; *P; P++, n++) {
        if (*P == '0' ? !isdigit((unsigned char)*n) : *P != *n) return 0;
    }
    return !*n;
}
static int byDay(const void *a, const void *b) { return strcmp(strchr(a, ' '), strchr(b, ' ')); }
static void prune(const char *dir, int keep) {
    char names[400][40], p[4300];
    int n = 0;
    DIR *d = opendir(dir);
    struct dirent *e;
    while (d && n < 400 && (e = readdir(d)))
        if (ours(e->d_name)) snprintf(names[n++], sizeof names[0], "%s", e->d_name);
    if (d) closedir(d);
    qsort(names, (size_t)n, sizeof names[0], byDay);
    for (int i = 0; i < n - keep; i++) {
        snprintf(p, sizeof p, "%s/%s", dir, names[i]);
        unlink(p);
    }
}

/* ---------- page ---------- */

static void js(const char *code) {
    if (web) ID2(web, "evaluateJavaScript:completionHandler:", STR(code), NULL);
}
static void answer(int rid, int v) {
    char b[64];
    snprintf(b, sizeof b, "__r(%d,%d)", rid, v);
    js(b);
}

/* The same with text, made safe to sit inside quotes. */
static void sendText(const char *fn, int rid, const char *t) {
    char *b = malloc(strlen(t) * 6 + 64), *o = b;
    if (!b) return;
    o += sprintf(o, "%s(%d,\"", fn, rid);
    for (; *t; t++) {
        unsigned char c = (unsigned char)*t;
        if (c < 32) o += sprintf(o, "\\u%04x", c);
        else { if (c == '"' || c == '\\') *o++ = '\\'; *o++ = (char)c; }
    }
    strcpy(o, "\")");
    js(b);
    free(b);
}
static void answerText(int rid, const char *t) { sendText("__r", rid, t); }

static id unbase(const char *b64) {
    id d = ((id(*)(id, SEL, id, unsigned long))msg)(ID(cls("NSData"), "alloc"), sel("initWithBase64EncodedString:options:"), STR(b64), 1);
    return d ? ID(d, "autorelease") : NULL;
}
static int writeData(id d, const char *path) {
    return d && ((signed char (*)(id, SEL, id, signed char))msg)(d, sel("writeToFile:atomically:"), STR(path), 1);
}

static long state, runFrom, idleMin; /* state: 0 nothing, 1 running, 2 paused */
static int cut;
static double lastTick;

static double now_(void) {
    struct timespec t;
    clock_gettime(CLOCK_REALTIME, &t);
    return (double)t.tv_sec + (double)t.tv_nsec / 1e9;
}

static void barText(void) {
    if (!bar) return;
    char t[64] = "";
    if (state == 1) {
        long s = (long)now_() - runFrom;
        if (s < 0) s = 0;
        snprintf(t, sizeof t, " %ld:%02ld:%02ld", s / 3600, s / 60 % 60, s % 60);
    } else if (state == 2) snprintf(t, sizeof t, " Paused");
    ID1(ID(bar, "button"), "setTitle:", STR(t));
    if (CAN(bar, "setVisible:")) SETB(bar, "setVisible:", state != 0);
}

static void showWin(id self, SEL c, id s) {
    (void)self; (void)c; (void)s;
    if (win) ID1(win, "makeKeyAndOrderFront:", NULL);
    SETB(app, "activateIgnoringOtherApps:", 1);
}

/* The page saves a moment after each change. Quitting asks for that save first. */
static void quit(id self, SEL c, id s) {
    (void)c; (void)s;
    js("persist(1)");
    ((id(*)(id, SEL, double, id, SEL, id, signed char))msg)(cls("NSTimer"), sel("scheduledTimerWithTimeInterval:target:selector:userInfo:repeats:"), 0.4, self, sel("reallyQuit:"), NULL, 0);
}
static void reallyQuit(id self, SEL c, id s) {
    (void)self; (void)c; (void)s;
    ID1(app, "terminate:", NULL);
}

/* ---------- notifications ---------- */

/* A small block without captures, laid out by hand: this file has no Objective-C compiler behind it. */
static struct { unsigned long reserved, size; const char *signature; } blockInfo = {0, 32, "v20@?0c8@12"};
static struct { void *isa; int flags, reserved; void *invoke; void *info; } gotLeave;
static volatile int mayNotify;
static void onLeave(void *b, signed char yes, id err) { (void)b; (void)err; mayNotify = yes ? 1 : 0; }

static id center(void) {
    id k = cls("UNUserNotificationCenter");
    return k && ID(ID(cls("NSBundle"), "mainBundle"), "bundleIdentifier") ? ID(k, "currentNotificationCenter") : NULL;
}
static void askNotify(void) {
    id c = center();
    void *isa = dlsym(RTLD_DEFAULT, "_NSConcreteGlobalBlock");
    if (!c || !isa) return;
    gotLeave.isa = isa;
    gotLeave.flags = 1 << 28 | 1 << 30; /* global, with a signature */
    gotLeave.invoke = (void *)onLeave;
    gotLeave.info = &blockInfo;
    ((void (*)(id, SEL, unsigned long, void *))msg)(c, sel("requestAuthorizationWithOptions:completionHandler:"), 4, &gotLeave); /* 4: alerts */
}
/* Without permission, the Dock icon bounces instead. */
static void notify(const char *title, const char *text) {
    id c = mayNotify ? center() : NULL;
    if (c) {
        id n = ID(ID(ID(cls("UNMutableNotificationContent"), "alloc"), "init"), "autorelease");
        ID1(n, "setTitle:", STR(title));
        ID1(n, "setBody:", STR(text));
        ID2(c, "addNotificationRequest:withCompletionHandler:", ID3(cls("UNNotificationRequest"), "requestWithIdentifier:content:trigger:", STR("timer"), n, NULL), NULL);
    } else SETL(app, "requestUserAttention:", 10);
}

/* Only a new email may leave the app: the mail app, or one of three web mails. */
static int mailUrl(const char *u) {
    const char *ok[] = {"mailto:", "https://mail.google.com/mail/?view=cm&", "https://outlook.live.com/mail/0/deeplink/compose?", "https://outlook.office.com/mail/deeplink/compose?"};
    for (int i = 0; i < 4; i++) if (!strncmp(u, ok[i], strlen(ok[i]))) return 1;
    return 0;
}

/* ---------- AI assistant ---------- */

/* The page never holds the key: it is saved in the Mac's keychain and added to the request here.
   Requests can only go to these addresses. The last one is Ollama on this computer: it has no key. */
#ifndef AI_BASE
#define AI_BASE(live, test) live
#endif
static const struct { const char *name, *base, *send, *list, *head, *extra; } AI[4] = {
    {"claude", AI_BASE("https://api.anthropic.com", "/claude"), "/v1/messages", "/v1/models?limit=100", "x-api-key", "2026-10-21"},
    {"openai", AI_BASE("https://api.openai.com", "/openai"), "/v1/responses", "/v1/models", "Authorization", NULL},
    {"gemini", AI_BASE("https://generativelanguage.googleapis.com", "/gemini"), "/v1beta/models/%s:generateContent", "/v1beta/models?pageSize=200", "x-goog-api-key", NULL},
    {"ollama", AI_BASE("http://localhost:11434", "/ollama"), "/api/chat", "/api/tags", NULL, NULL},
};
static char aiKeys[4][600];
static int aiWho(const char *s) {
    for (int i = 0; i < 4; i++) if (!strcmp(s, AI[i].name)) return i;
    return -1;
}
/* A key goes into a request header, so it may only hold plain visible characters. */
static int aiFits(const char *k) {
    size_t n = strlen(k);
    if (n < 8 || n > 500) return 0;
    for (; *k; k++) if (*k < 33 || *k > 126) return 0;
    return 1;
}
/* The address for a request, or 0 when the model name isn't a plain name. No body means the list of models. */
static int aiUrl(char *out, size_t n, int p, const char *model, const char *body) {
    char path[300];
    if (body && strstr(AI[p].send, "%s")) {
        if (!plain(model) || strchr(model, ' ')) return 0;
        snprintf(path, sizeof path, AI[p].send, model);
    } else snprintf(path, sizeof path, "%s", body ? AI[p].send : AI[p].list);
    snprintf(out, n, "%s%s", AI[p].base, path);
    return 1;
}
struct ask { int rid, p; char *model, *body; };

static int (*secAdd)(id, id *), (*secGet)(id, id *), (*secSet)(id, id), (*secDel)(id);
static void *sec;
static id secName(const char *n) { id *v = sec ? (id *)dlsym(sec, n) : NULL; return v ? *v : NULL; }
static id secItem2(int p, const char *name) {
    if (!sec) {
        sec = dlopen("/System/Library/Frameworks/Security.framework/Security", RTLD_NOW);
        if (!sec) return NULL;
        secAdd = (int (*)(id, id *))dlsym(sec, "SecItemAdd");
        secGet = (int (*)(id, id *))dlsym(sec, "SecItemCopyMatching");
        secSet = (int (*)(id, id))dlsym(sec, "SecItemUpdate");
        secDel = (int (*)(id))dlsym(sec, "SecItemDelete");
    }
    id k = secName("kSecClass"), v = secName("kSecClassGenericPassword"), s = secName("kSecAttrService"), a = secName("kSecAttrAccount");
    if (!k || !v || !s || !a || !secAdd || !secGet || !secSet || !secDel) return NULL;
    id d = ID(cls("NSMutableDictionary"), "dictionary");
    ID2(d, "setObject:forKey:", v, k);
    ID2(d, "setObject:forKey:", STR(name), s);
    ID2(d, "setObject:forKey:", STR(AI[p].name), a);
    return d;
}
static id secItem(int p) { return secItem2(p, "Offlance AI key"); }
/* The app was called Volnido before 0.9.4, and Verve before 0.6. A key saved then is still found, and goes when the key does. */
static id secOld(int p, int k) { return secItem2(p, k ? "Verve AI key" : "Volnido AI key"); }
/* An empty key removes the saved one. */
static int aiKeep(int p, const char *key) {
    if (!AI[p].head) return !*key;
    id q = secItem(p);
    if (!q) return 0;
    if (!*key) {
        int r = secDel(q);
        secDel(secOld(p, 0));
        secDel(secOld(p, 1));
        aiKeys[p][0] = 0;
        return r == 0 || r == -25300; /* there was none */
    }
    if (!aiFits(key)) return 0;
    id data = ((id(*)(id, SEL, const void *, unsigned long))msg)(cls("NSData"), sel("dataWithBytes:length:"), key, strlen(key));
    id set = ID(cls("NSMutableDictionary"), "dictionary");
    ID2(set, "setObject:forKey:", data, secName("kSecValueData"));
    int r = secSet(q, set);
    if (r) {
        secDel(q);
        ID2(q, "setObject:forKey:", data, secName("kSecValueData"));
        r = secAdd(q, NULL);
    }
    if (r) return 0;
    snprintf(aiKeys[p], sizeof aiKeys[p], "%s", key);
    return 1;
}
static const char *aiKey(int p) {
    if (!AI[p].head) return "";
    if (aiKeys[p][0]) return aiKeys[p];
    id q = secItem(p), yes = ((id(*)(id, SEL, signed char))msg)(cls("NSNumber"), sel("numberWithBool:"), 1), out = NULL;
    if (!q) return NULL;
    ID2(q, "setObject:forKey:", yes, secName("kSecReturnData"));
    if (secGet(q, &out) || !out) {
        out = NULL;
        for (int k = 0; k < 2 && !out; k++) {
            q = secOld(p, k);
            ID2(q, "setObject:forKey:", yes, secName("kSecReturnData"));
            if (secGet(q, &out)) out = NULL;
        }
        if (!out) return NULL;
    }
    size_t n = (size_t)NUM(out, "length");
    char k[600] = "";
    if (n < sizeof k) { memcpy(k, ((const void *(*)(id, SEL))msg)(out, sel("bytes")), n); k[n] = 0; }
    ID(out, "release");
    if (!aiFits(k)) return NULL;
    snprintf(aiKeys[p], sizeof aiKeys[p], "%s", k);
    return aiKeys[p];
}
/* Runs beside the window, so a slow answer never holds it up. The page gets "status\nanswer", 0 means no connection, 1 no key. */
static void *aiRun(void *arg) {
    struct ask *k = arg;
    id pool = ID(ID(cls("NSAutoreleasePool"), "alloc"), "init"), text = NULL;
    const char *key = aiKey(k->p);
    char url[700], head[640];
    long code = key ? 0 : 1;
    if (key && aiUrl(url, sizeof url, k->p, k->model, k->body)) {
        id r = ID1(cls("NSMutableURLRequest"), "requestWithURL:", ID1(cls("NSURL"), "URLWithString:", STR(url))), resp = NULL;
        ((void (*)(id, SEL, double))msg)(r, sel("setTimeoutInterval:"), !AI[k->p].head ? k->body ? 1200.0 : 10.0 : 300.0);
        SETL(r, "setCachePolicy:", 1);
        if (AI[k->p].head) {
            snprintf(head, sizeof head, "%s%s", k->p == 1 ? "Bearer " : "", key);
            ID2(r, "setValue:forHTTPHeaderField:", STR(head), STR(AI[k->p].head));
        }
        if (AI[k->p].extra) ID2(r, "setValue:forHTTPHeaderField:", STR(AI[k->p].extra), STR("anthropic-version"));
        if (k->body) {
            ID1(r, "setHTTPMethod:", STR("POST"));
            ID2(r, "setValue:forHTTPHeaderField:", STR("application/json"), STR("Content-Type"));
            ID1(r, "setHTTPBody:", ((id(*)(id, SEL, const void *, unsigned long))msg)(cls("NSData"), sel("dataWithBytes:length:"), k->body, strlen(k->body)));
        }
        id d = ((id(*)(id, SEL, id, id *, id *))msg)(cls("NSURLConnection"), sel("sendSynchronousRequest:returningResponse:error:"), r, &resp, NULL);
        if (resp && CAN(resp, "statusCode")) code = NUM(resp, "statusCode");
        if (d) text = ((id(*)(id, SEL, id, unsigned long))msg)(ID(cls("NSString"), "alloc"), sel("initWithData:encoding:"), d, 4);
    }
    const char *t = text ? UTF(text) : "";
    size_t n = strlen(t) + 64;
    char *o = malloc(n);
    if (o) {
        snprintf(o, n, "%d\n%ld\n%s", k->rid, code, t);
        ((void (*)(id, SEL, SEL, id, signed char))msg)(me, sel("performSelectorOnMainThread:withObject:waitUntilDone:"), sel("aiDone:"), STR(o), 0);
        free(o);
    }
    if (text) ID(text, "release");
    ID(pool, "drain");
    free(k->model);
    free(k->body);
    free(k);
    return NULL;
}
static void aiDone(id self, SEL c, id s) {
    (void)self; (void)c;
    const char *t = UTF(s), *b = strchr(t, '\n');
    answerText(atoi(t), b ? b + 1 : "0\n");
}
static void aiAsk(int rid, int p, const char *model, const char *body) {
    struct ask *k = calloc(1, sizeof *k);
    pthread_t t;
    if (!k) { answerText(rid, "0\n"); return; }
    k->rid = rid;
    k->p = p;
    k->model = strdup(model);
    k->body = body ? strdup(body) : NULL;
    if (pthread_create(&t, NULL, aiRun, k) == 0) pthread_detach(t);
    else { free(k->model); free(k->body); free(k); answerText(rid, "0\n"); }
}

/* ---------- Ollama, word by word ---------- */

/* Ollama runs on this computer, so a plain connection to 127.0.0.1 is enough. Whole lines go to the page as they arrive,
   and closing the connection makes Ollama stop. HTTP/1.0 keeps the answer free of chunk sizes. */
static pthread_mutex_t olLock = PTHREAD_MUTEX_INITIALIZER;
static int olRid, olSock = -1;
struct olAsk { int rid; char *body; };

/* kind 's' is a piece of the answer, 'r' the end of it */
static void olSay(char kind, int rid, const char *t, size_t n) {
    char *o = malloc(n + 40);
    if (!o) return;
    int h = sprintf(o, "%c%d\n", kind, rid);
    memcpy(o + h, t, n);
    o[(size_t)h + n] = 0;
    id s = STR(o);
    if (s) ((void (*)(id, SEL, SEL, id, signed char))msg)(me, sel("performSelectorOnMainThread:withObject:waitUntilDone:"), sel("olDone:"), s, 0);
    free(o);
}
static void olDone(id self, SEL c, id s) {
    (void)self; (void)c;
    const char *t = UTF(s), *b = strchr(t, '\n');
    if (b) sendText(*t == 's' ? "__s" : "__r", atoi(t + 1), b + 1);
}
static int olSend(int fd, const char *b, size_t n) {
    while (n) {
        ssize_t k = send(fd, b, n, 0);
        if (k <= 0) return 0;
        b += k;
        n -= (size_t)k;
    }
    return 1;
}
static void *olRun(void *arg) {
    struct olAsk *k = arg;
    id pool = ID(ID(cls("NSAutoreleasePool"), "alloc"), "init");
    int fd = socket(AF_INET, SOCK_STREAM, 0), status = 0;
    struct sockaddr_in to;
    memset(&to, 0, sizeof to);
    to.sin_family = AF_INET;
    to.sin_port = htons(11434);
    to.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    struct timeval wait = {1200, 0};
    setsockopt(fd, SOL_SOCKET, SO_RCVTIMEO, &wait, sizeof wait);
    pthread_mutex_lock(&olLock);
    int on = olRid == k->rid;
    if (on) olSock = fd;
    pthread_mutex_unlock(&olLock);
    size_t n = 0, cap = 65536, len = strlen(k->body);
    char *b = malloc(cap), head[200];
    snprintf(head, sizeof head, "POST /api/chat HTTP/1.0\r\nHost: localhost:11434\r\nContent-Type: application/json\r\nContent-Length: %zu\r\n\r\n", len);
    if (on && b && fd >= 0 && connect(fd, (struct sockaddr *)&to, sizeof to) == 0 && olSend(fd, head, strlen(head)) && olSend(fd, k->body, len)) {
        for (;;) {
            if (n + 32768 > cap) {
                char *m = cap < 64u << 20 ? realloc(b, cap * 2) : NULL;
                if (!m) break;
                b = m;
                cap *= 2;
            }
            ssize_t got = recv(fd, b + n, 32768, 0);
            if (got <= 0) break;
            n += (size_t)got;
            b[n] = 0;
            if (!status) {
                char *e = strstr(b, "\r\n\r\n");
                if (!e) continue;
                char *sp = strchr(b, ' ');
                status = sp ? atoi(sp + 1) : 500;
                if (status < 100) status = 500;
                n -= (size_t)(e + 4 - b);
                memmove(b, e + 4, n + 1);
            }
            if (status != 200) continue;
            size_t end = n;
            while (end && b[end - 1] != '\n') end--;
            if (!end) continue;
            olSay('s', k->rid, b, end);
            n -= end;
            memmove(b, b + end, n + 1);
        }
    }
    if (status == 200 && n) olSay('s', k->rid, b, n);
    pthread_mutex_lock(&olLock);
    if (olSock == fd) { olSock = -1; olRid = 0; }
    pthread_mutex_unlock(&olLock);
    if (fd >= 0) close(fd);
    char *o = b ? malloc(n + 40) : NULL;
    if (o) {
        int h = sprintf(o, "%d\n", status);
        if (status != 200) memcpy(o + h, b, n); else n = 0;
        olSay('r', k->rid, o, (size_t)h + n);
        free(o);
    } else olSay('r', k->rid, "0\n", 2);
    free(b);
    free(k->body);
    free(k);
    ID(pool, "drain");
    return NULL;
}
static void olHalt(int rid) {
    pthread_mutex_lock(&olLock);
    if (olRid == rid) {
        olRid = 0;
        if (olSock >= 0) shutdown(olSock, SHUT_RDWR);
    }
    pthread_mutex_unlock(&olLock);
}
static void olStart(int rid, const char *body) {
    struct olAsk *k = calloc(1, sizeof *k);
    pthread_t t;
    if (!k || !(k->body = strdup(body))) { free(k); answerText(rid, "0\n"); return; }
    k->rid = rid;
    pthread_mutex_lock(&olLock);
    olRid = rid;
    pthread_mutex_unlock(&olLock);
    if (pthread_create(&t, NULL, olRun, k) == 0) pthread_detach(t);
    else { free(k->body); free(k); answerText(rid, "0\n"); }
}

/* ---------- opening a file ---------- */

/* Things that show something. Never programs, scripts or web pages. The page has the same list. */
static int shows(const char *name) {
    static const char *ok[] = {"pdf", "png", "jpg", "jpeg", "gif", "webp", "heic", "heif", "tif", "tiff", "bmp", "svg", "psd", "ai", "eps", "indd", "idml",
        "afdesign", "afphoto", "afpub", "sketch", "fig", "doc", "docx", "odt", "rtf", "pages", "xls", "xlsx", "ods", "numbers", "csv", "tsv", "ppt", "pptx",
        "odp", "key", "txt", "md", "ics", "vcf", "epub", "mp3", "m4a", "wav", "aif", "aiff", "mp4", "m4v", "mov", NULL};
    const char *d = strrchr(name, '.');
    for (int k = 0; d && ok[k]; k++) if (!strcasecmp(d + 1, ok[k])) return 1;
    return 0;
}
/* A copy with its proper name goes to a temporary folder and opens in the usual app. */
static int openCopy(const char *file, char *name) {
    char from[2400], dir[1300], to[2400];
    if (!plain(file) || !*name || *name == '.' || strlen(name) > 600 || !shows(name)) return 0;
    for (char *q = name; *q; q++) if (*q == '/' || *q == ':' || (unsigned char)*q < 32) *q = '-';
    snprintf(from, sizeof from, "%s/files/%s", DIR_, file);
    id tmp = ID(ID(cls("NSProcessInfo"), "processInfo"), "globallyUniqueString");
    const char *t = getenv("TMPDIR");
    snprintf(dir, sizeof dir, "%s/Offlance %.60s", t && *t && strlen(t) < 1000 ? t : "/tmp", UTF(tmp));
    size_t n = 0;
    char *b = readAll(from, &n);
    if (!b) return 0;
    int ok = 0;
    if (mkdir(dir, 0700) == 0) {
        snprintf(to, sizeof to, "%s/%s", dir, name);
        FILE *f = fopen(to, "wb");
        if (f) {
            ok = fwrite(b, 1, n, f) == n;
            if (fclose(f)) ok = 0;
        }
        if (ok) ok = ((signed char (*)(id, SEL, id))msg)(ID(cls("NSWorkspace"), "sharedWorkspace"), sel("openURL:"), ID1(cls("NSURL"), "fileURLWithPath:", STR(to))) ? 1 : 0;
    }
    free(b);
    return ok;
}

static void rename_(char *a);

/* Messages are "command\nargument". */
static void onMsg(id self, SEL c, id ctl, id m) {
    (void)c; (void)ctl;
    id body = ID(m, "body");
    if (!body || !((signed char (*)(id, SEL, id))msg)(body, sel("isKindOfClass:"), cls("NSString"))) return;
    const char *raw = UTF(body);
    if (!raw) return;
    char *s = strdup(raw), *a = s ? strchr(s, '\n') : NULL;
    if (!a) { free(s); return; }
    *a++ = 0;
    if (!strcmp(s, "save")) {
        if (!saveData(a)) js("__fail()");
    } else if (!strcmp(s, "put")) { /* id\nbase64 */
        char *b = strchr(a, '\n');
        if (b) {
            *b++ = 0;
            char p[2400];
            snprintf(p, sizeof p, "%s/files/%s", DIR_, a);
            if (!plain(a) || !writeData(unbase(b), p)) js("__fail()");
        }
    } else if (!strcmp(s, "backups")) { /* rid */
        char *l = listBackups();
        if (l) {
            size_t n = strlen(l) + 64;
            char *o = malloc(n);
            if (o) { snprintf(o, n, "__r(%d,'%s')", atoi(a), l); js(o); }
            free(o);
        }
        free(l);
    } else if (!strcmp(s, "keep")) { /* rid\nname */
        char *b = strchr(a, '\n');
        answer(atoi(a), b ? keepCopy(b + 1) : 0);
    } else if (!strcmp(s, "saveas") || !strcmp(s, "dl")) { /* saveas: rid\nname\nbase64, dl: name\nbase64 */
        int as = s[0] == 's', rid = 0;
        if (as) { rid = atoi(a); a = strchr(a, '\n'); if (a) a++; }
        char *b = a ? strchr(a, '\n') : NULL;
        if (b) {
            *b++ = 0;
            for (char *q = a; *q; q++) if (*q == '/' || *q == ':') *q = '-';
            id d = unbase(b);
            if (as) {
                id p = ID(cls("NSSavePanel"), "savePanel");
                ID1(p, "setNameFieldStringValue:", STR(a));
                int ok = 0;
                if (d && NUM(p, "runModal") == 1)
                    ok = ((signed char (*)(id, SEL, id, signed char))msg)(d, sel("writeToURL:atomically:"), ID(p, "URL"), 1) ? 1 : 0;
                answer(rid, ok);
            } else {
                char p[2400], *dot = strrchr(a, '.');
                const char *home = getenv("HOME");
                snprintf(p, sizeof p, "%s/Downloads/%s", home ? home : "", a);
                for (int k = 2; dot && k < 1000 && access(p, F_OK) == 0; k++)
                    snprintf(p, sizeof p, "%s/Downloads/%.*s %d%s", home ? home : "", (int)(dot - a), a, k, dot);
                if (!writeData(d, p)) js("__fail()");
            }
        }
    } else if (!strcmp(s, "open")) {
        if (mailUrl(a)) ID1(ID(cls("NSWorkspace"), "sharedWorkspace"), "openURL:", ID1(cls("NSURL"), "URLWithString:", STR(a)));
    } else if (!strcmp(s, "view")) { /* rid\nfile\nname */
        char *f = strchr(a, '\n'), *n = f ? strchr(f + 1, '\n') : NULL;
        if (n) { *f++ = 0; *n++ = 0; }
        answer(atoi(a), n ? openCopy(f, n) : 0);
    } else if (!strcmp(s, "aistream")) { /* rid\nrequest */
        char *b = strchr(a, '\n');
        if (b) { *b++ = 0; olStart(atoi(a), b); }
    } else if (!strcmp(s, "aihalt")) {
        olHalt(atoi(a));
    } else if (!strcmp(s, "folder")) {
        ID1(ID(cls("NSWorkspace"), "sharedWorkspace"), "openURL:", ID1(cls("NSURL"), "fileURLWithPath:", STR(DIR_)));
    } else if (!strcmp(s, "run")) { /* from in ms\nidle minutes\ntitle, "paused", or empty */
        if (!*a) state = 0;
        else if (!strcmp(a, "paused")) state = 2;
        else {
            char *b = strchr(a, '\n');
            state = 1;
            runFrom = (long)(atof(a) / 1000);
            idleMin = b ? atol(b + 1) : 0;
            cut = 0;
        }
        barText();
    } else if (!strcmp(s, "menu")) { /* words, one per line */
        rename_(a);
    } else if (!strcmp(s, "quit")) {
        quit(self, NULL, NULL);
    } else if (!strcmp(s, "notifask")) {
        askNotify();
    } else if (!strcmp(s, "notify")) { /* title\ntext */
        char *b = strchr(a, '\n');
        if (b) { *b++ = 0; notify(a, b); }
    } else if (!strcmp(s, "pickdir")) { /* rid */
        id p = ID(cls("NSOpenPanel"), "openPanel");
        SETB(p, "setCanChooseFiles:", 0);
        SETB(p, "setCanChooseDirectories:", 1);
        SETB(p, "setCanCreateDirectories:", 1);
        ID1(p, "setPrompt:", STR("Choose"));
        id path = NUM(p, "runModal") == 1 ? ID(ID(p, "URL"), "path") : NULL;
        const char *t = path ? UTF(path) : "";
        answerText(atoi(a), t && !strchr(t, '\n') ? t : "");
    } else if (!strcmp(s, "autoexp")) { /* rid\nfolder\nname\nhow many to keep\nbase64 */
        int rid = atoi(a), ok = 0;
        char *f[4] = {0}, *q = a;
        for (int k = 0; k < 4 && q; k++) {
            q = strchr(q, '\n');
            if (q) { *q++ = 0; f[k] = q; }
        }
        struct stat st;
        if (f[3] && f[0][0] == '/' && strlen(f[0]) < 3000 && ours(f[1]) && stat(f[0], &st) == 0 && S_ISDIR(st.st_mode)) {
            char p[4300];
            snprintf(p, sizeof p, "%s/%s", f[0], f[1]);
            ok = writeData(unbase(f[3]), p);
            if (ok && atoi(f[2]) > 0) prune(f[0], atoi(f[2]));
        }
        answer(rid, ok);
    } else if (!strcmp(s, "aikey") || !strcmp(s, "ailist") || !strcmp(s, "ai")) { /* rid\nservice, then: key, nothing, or model\nrequest */
        int rid = atoi(a);
        char *q = strchr(a, '\n'), *b = q ? strchr(q + 1, '\n') : NULL, *c2 = b ? strchr(b + 1, '\n') : NULL;
        if (q) *q++ = 0;
        if (b) *b++ = 0;
        int p = q ? aiWho(q) : -1;
        if (!strcmp(s, "aikey")) answer(rid, p >= 0 && b ? aiKeep(p, b) : 0);
        else if (p < 0 || (!s[2] && !c2)) answerText(rid, "0\n");
        else if (s[2]) aiAsk(rid, p, "", NULL);
        else { *c2++ = 0; aiAsk(rid, p, b, c2); }
    }
    free(s);
}

static void tick(id self, SEL c, id t) {
    (void)self; (void)c; (void)t;
    double n = now_(), gap = lastTick ? n - lastTick : 0;
    lastTick = n;
    if (state != 1) return;
    barText();
    if (idleMin <= 0) return;
    double away = idleSecs ? idleSecs(1, ~0u) : 0; /* 1 is the hardware state, ~0 is any input */
    if (gap > away) away = gap;                     /* the Mac was asleep */
    if (away < (double)idleMin * 60) cut = 0;
    else if (!cut) {
        cut = 1;
        char b[64];
        snprintf(b, sizeof b, "__idle(%.0f)", away);
        js(b);
    }
}

/* ---------- verve:// ---------- */

static const char *typeOf(const char *p) {
    const char *d = strrchr(p, '.');
    if (d) {
        if (!strcmp(d, ".html")) return "text/html; charset=utf-8";
        if (!strcmp(d, ".js")) return "text/javascript; charset=utf-8";
        if (!strcmp(d, ".css")) return "text/css; charset=utf-8";
        if (!strcmp(d, ".json")) return "application/json; charset=utf-8";
        if (!strcmp(d, ".woff2")) return "font/woff2";
    }
    return "application/octet-stream";
}

/* What a path holds, or NULL. The caller frees it. */
static char *fetchPath(const char *p, size_t *n) {
    char f[4400];
    if (!strcmp(p, "/data.js")) {
        char src[2200];
        dataFile(src, sizeof src);
        size_t dn = 0;
        char *d = readAll(src, &dn);
        /* A file that is there but can't be read is left alone: the page then says so and saves nothing. */
        if (!d && access(src, F_OK) == 0) return NULL;
        if (!dn) { free(d); d = strdup("null"); dn = 4; }
        char *o = malloc(dn + 200);
        if (!o || !d) { free(o); free(d); return NULL; }
        int h = sprintf(o, "window.VERVE={version:\"%s\",built:\"%s\",os:\"mac\",data:", VERSION, BUILT);
        memcpy(o + h, d, dn);
        memcpy(o + h + dn, "}", 2);
        free(d);
        *n = (size_t)h + dn + 1;
        return o;
    }
    if (strstr(p, "..")) return NULL;
    if (!strncmp(p, "/files/", 7) || !strncmp(p, "/backups/", 9)) {
        if (!plain(strrchr(p, '/') + 1)) return NULL;
        snprintf(f, sizeof f, "%s%s", DIR_, p);
    } else snprintf(f, sizeof f, "%s%s", RES, p);
    return readAll(f, n);
}

static void onLoad(id self, SEL c, id wv, id task) {
    (void)self; (void)c; (void)wv;
    id url = ID(ID(task, "request"), "URL"), path = ID(url, "path");
    const char *p = path ? UTF(path) : "/";
    size_t n = 0;
    char *b = fetchPath(p, &n);
    id h = ID(cls("NSMutableDictionary"), "dictionary");
    ID2(h, "setObject:forKey:", STR(typeOf(p)), STR("Content-Type"));
    ID2(h, "setObject:forKey:", STR("no-store"), STR("Cache-Control"));
    id r = ((id(*)(id, SEL, id, long, id, id))msg)(ID(cls("NSHTTPURLResponse"), "alloc"), sel("initWithURL:statusCode:HTTPVersion:headerFields:"), url, b ? 200 : 404, STR("HTTP/1.1"), h);
    ID1(task, "didReceiveResponse:", r);
    ID1(task, "didReceiveData:", ((id(*)(id, SEL, const void *, unsigned long))msg)(cls("NSData"), sel("dataWithBytes:length:"), b ? b : "", b ? n : 0));
    ID(task, "didFinish");
    ID(r, "release");
    free(b);
}
static void onStop(id self, SEL c, id wv, id task) { (void)self; (void)c; (void)wv; (void)task; }

/* ---------- web view callbacks ---------- */

struct block { void *isa; int flags, reserved; void *invoke; };

static void onPick(id self, SEL c, id wv, id params, id frame, id done) {
    (void)self; (void)c; (void)wv; (void)frame;
    id p = ID(cls("NSOpenPanel"), "openPanel");
    SETB(p, "setAllowsMultipleSelection:", ((signed char (*)(id, SEL))msg)(params, sel("allowsMultipleSelection")));
    id urls = NUM(p, "runModal") == 1 ? ID(p, "URLs") : NULL;
    ((void (*)(void *, id))((struct block *)done)->invoke)(done, urls);
}

static void onNav(id self, SEL c, id wv, id act, id done) {
    (void)self; (void)c; (void)wv;
    id url = ID(ID(act, "request"), "URL"), sc = url ? ID(url, "scheme") : NULL;
    const char *s = sc ? UTF(sc) : "";
    int ok = !strcmp(s, "verve") || !strcmp(s, "about") || !strcmp(s, "blob");
    if (!strcmp(s, "https") || !strcmp(s, "mailto")) ID1(ID(cls("NSWorkspace"), "sharedWorkspace"), "openURL:", url);
    ((void (*)(void *, long))((struct block *)done)->invoke)(done, ok);
}

static void onCrash(id self, SEL c, id wv) { (void)self; (void)c; ID(wv, "reload"); }

/* ---------- start ---------- */

static id item(id menu, const char *title, const char *action, const char *key) {
    return ID3(menu, "addItemWithTitle:action:keyEquivalent:", STR(title), action ? sel(action) : NULL, STR(key));
}
static id submenu(id parent, const char *title) {
    id i = ID(ID(cls("NSMenuItem"), "alloc"), "init"), m = ID1(ID(cls("NSMenu"), "alloc"), "initWithTitle:", STR(title));
    ID1(i, "setSubmenu:", m);
    ID1(parent, "addItem:", i);
    return m;
}
/* The page sends the menu's words in the chosen language, one per line, in this order. */
enum { MENU = 14 };
static id words[MENU];
static void rename_(char *a) {
    for (int i = 0; i < MENU && a; i++) {
        char *n = strchr(a, '\n');
        if (n) *n++ = 0;
        if (*a && words[i]) ID1(words[i], "setTitle:", STR(a));
        a = n;
    }
}
static void line(id m) { ID1(m, "addItem:", ID(cls("NSMenuItem"), "separatorItem")); }

static void launched(id self, SEL c, id note) {
    (void)c; (void)note;
    id bar0 = ID(ID(cls("NSMenu"), "alloc"), "init"), m = submenu(bar0, "Offlance"), i;
    words[0] = item(m, "About Offlance", "orderFrontStandardAboutPanel:", "");
    line(m);
    words[1] = item(m, "Hide Offlance", "hide:", "h");
    i = words[2] = item(m, "Hide Others", "hideOtherApplications:", "h");
    SETL(i, "setKeyEquivalentModifierMask:", 1L << 20 | 1L << 19);
    line(m);
    i = words[3] = item(m, "Quit Offlance", "quit:", "q");
    ID1(i, "setTarget:", self);
    m = words[4] = submenu(bar0, "Edit");
    words[5] = item(m, "Cut", "cut:", "x");
    words[6] = item(m, "Copy", "copy:", "c");
    words[7] = item(m, "Paste", "paste:", "v");
    words[8] = item(m, "Select All", "selectAll:", "a");
    m = words[9] = submenu(bar0, "Window");
    i = words[10] = item(m, "Open Offlance", "showWin:", "0");
    ID1(i, "setTarget:", self);
    words[11] = item(m, "Minimise", "performMiniaturize:", "m");
    i = words[12] = item(m, "Full Screen", "toggleFullScreen:", "f");
    SETL(i, "setKeyEquivalentModifierMask:", 1L << 20 | 1L << 18);
    words[13] = item(m, "Close", "performClose:", "w");
    ID1(app, "setMainMenu:", bar0);

    Rect r = {0, 0, 1280, 860};
    win = ((id(*)(id, SEL, Rect, unsigned long, unsigned long, signed char))msg)(ID(cls("NSWindow"), "alloc"), sel("initWithContentRect:styleMask:backing:defer:"), r, 15, 2, 0);
    SETB(win, "setReleasedWhenClosed:", 0);
    ID1(win, "setTitle:", STR("Offlance"));
    ((void (*)(id, SEL, Size))msg)(win, sel("setContentMinSize:"), (Size){420, 520});
    ID(win, "center");
    ID1(win, "setFrameAutosaveName:", STR("main"));

    id cfg = ID(ID(cls("WKWebViewConfiguration"), "alloc"), "init");
    ID2(cfg, "setURLSchemeHandler:forURLScheme:", self, STR("verve"));
    ID2(ID(cfg, "userContentController"), "addScriptMessageHandler:name:", self, STR("v"));
    web = ((id(*)(id, SEL, Rect, id))msg)(ID(cls("WKWebView"), "alloc"), sel("initWithFrame:configuration:"), r, cfg);
    ID1(web, "setUIDelegate:", self);
    ID1(web, "setNavigationDelegate:", self);
    if (CAN(web, "setInspectable:")) SETB(web, "setInspectable:", 1);
    ID1(win, "setContentView:", web);
    ID1(web, "loadRequest:", ID1(cls("NSURLRequest"), "requestWithURL:", ID1(cls("NSURL"), "URLWithString:", STR("verve://app/index.html"))));

    bar = ID(((id(*)(id, SEL, double))msg)(ID(cls("NSStatusBar"), "systemStatusBar"), sel("statusItemWithLength:"), -1.0), "retain");
    id b = ID(bar, "button");
    ID1(b, "setTarget:", self);
    ID1(b, "setAction:", sel("showWin:"));
    barText();
    ((id(*)(id, SEL, double, id, SEL, id, signed char))msg)(cls("NSTimer"), sel("scheduledTimerWithTimeInterval:target:selector:userInfo:repeats:"), 1.0, self, sel("tick:"), NULL, 1);
    /* Keeps the timer honest: no App Nap while Offlance is open. The Mac itself may still sleep. */
    ID(((id(*)(id, SEL, unsigned long long, id))msg)(ID(cls("NSProcessInfo"), "processInfo"), sel("beginActivityWithOptions:reason:"), 0x00FFFFFFULL & ~(1ULL << 20), STR("Timer")), "retain");
    showWin(self, NULL, NULL);
}

static signed char reopen(id self, SEL c, id a, signed char visible) { (void)a; (void)visible; showWin(self, c, NULL); return 1; }
static signed char no_(id self, SEL c, id a) { (void)self; (void)c; (void)a; return 0; }

static int copyFile(const char *a, const char *b) {
    FILE *f = fopen(a, "rb"), *g = f ? fopen(b, "wb") : NULL;
    char buf[65536];
    size_t n;
    int ok = g != NULL;
    while (ok && (n = fread(buf, 1, sizeof buf, f)) > 0) ok = fwrite(buf, 1, n, g) == n;
    if (f) { if (ferror(f)) ok = 0; fclose(f); }
    if (g && fclose(g)) ok = 0;
    return ok;
}
/* The data folder holds plain files and one level of folders (files, backups). */
static int copyDir(const char *a, const char *b) {
    DIR *d = opendir(a);
    struct dirent *e;
    struct stat s;
    int ok = 1;
    if (!d) return 0;
    mkdir(b, 0700);
    while (ok && (e = readdir(d))) {
        char x[3000], y[3000];
        if (!strcmp(e->d_name, ".") || !strcmp(e->d_name, "..")) continue;
        snprintf(x, sizeof x, "%s/%s", a, e->d_name);
        snprintf(y, sizeof y, "%s/%s", b, e->d_name);
        if (lstat(x, &s)) ok = 0;
        else if (S_ISDIR(s.st_mode)) ok = copyDir(x, y);
        else if (S_ISREG(s.st_mode)) ok = copyFile(x, y);
    }
    closedir(d);
    return ok;
}
int main(void) {
    signal(SIGPIPE, SIG_IGN);
    void *o = dlopen("/usr/lib/libobjc.A.dylib", RTLD_NOW);
    static const char *F[] = {"/System/Library/Frameworks/Foundation.framework/Foundation", "/System/Library/Frameworks/AppKit.framework/AppKit", "/System/Library/Frameworks/WebKit.framework/WebKit"};
    for (int i = 0; i < 3; i++) if (!dlopen(F[i], RTLD_NOW)) { fprintf(stderr, "Offlance: %s\n", dlerror()); return 1; }
    if (!o) { fprintf(stderr, "Offlance: %s\n", dlerror()); return 1; }
    cls = (id(*)(const char *))dlsym(o, "objc_getClass");
    sel = (SEL(*)(const char *))dlsym(o, "sel_registerName");
    msg = dlsym(o, "objc_msgSend");
    id (*newClass)(id, const char *, size_t) = (id(*)(id, const char *, size_t))dlsym(o, "objc_allocateClassPair");
    void (*regClass)(id) = (void (*)(id))dlsym(o, "objc_registerClassPair");
    signed char (*addM)(id, SEL, void *, const char *) = (signed char (*)(id, SEL, void *, const char *))dlsym(o, "class_addMethod");
    id (*proto)(const char *) = (id(*)(const char *))dlsym(o, "objc_getProtocol");
    signed char (*addP)(id, id) = (signed char (*)(id, id))dlsym(o, "class_addProtocol");
    dlopen("/System/Library/Frameworks/UserNotifications.framework/UserNotifications", RTLD_NOW);
    void *cg = dlopen("/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics", RTLD_NOW);
    if (cg) idleSecs = (double (*)(int, unsigned))dlsym(cg, "CGEventSourceSecondsSinceLastEventType");

    ID(ID(cls("NSAutoreleasePool"), "alloc"), "init");
    id res = ID(ID(cls("NSBundle"), "mainBundle"), "resourcePath");
    const char *home = getenv("HOME");
    snprintf(RES, sizeof RES, "%s/app", res ? UTF(res) : ".");
    if (!home || !*home) { fprintf(stderr, "Offlance: no home folder\n"); return 1; }
    char p[2300];
    char old[2048], part[2100];
    snprintf(DIR_, sizeof DIR_, "%s/Library/Application Support/Offlance", home);
    snprintf(part, sizeof part, "%s.part", DIR_);
    struct stat is;
    /* The app was called Volnido before 0.9.4, and Verve before 0.6. The newest data is copied over once and the old
       folder stays as it was. If the copy fails, the old folder is used, so nothing ever looks lost. */
    static const char *WAS[] = {"Volnido", "Verve"};
    for (int i = 0; i < 2 && stat(DIR_, &is); i++) {
        snprintf(old, sizeof old, "%s/Library/Application Support/%s", home, WAS[i]);
        if (stat(old, &is)) continue;
        if (!copyDir(old, part) || rename(part, DIR_)) snprintf(DIR_, sizeof DIR_, "%s", old);
        break;
    }
    mkdir(DIR_, 0700);
    snprintf(p, sizeof p, "%s/files", DIR_); mkdir(p, 0700);
    snprintf(p, sizeof p, "%s/backups", DIR_); mkdir(p, 0700);

    id k = newClass(cls("NSObject"), "OfflanceApp", 0);
    struct { const char *s; void *f; const char *t; } M[] = {
        {"applicationDidFinishLaunching:", (void *)launched, "v@:@"},
        {"applicationShouldHandleReopen:hasVisibleWindows:", (void *)reopen, "c@:@c"},
        {"applicationShouldTerminateAfterLastWindowClosed:", (void *)no_, "c@:@"},
        {"userContentController:didReceiveScriptMessage:", (void *)onMsg, "v@:@@"},
        {"webView:startURLSchemeTask:", (void *)onLoad, "v@:@@"},
        {"webView:stopURLSchemeTask:", (void *)onStop, "v@:@@"},
        {"webView:runOpenPanelWithParameters:initiatedByFrame:completionHandler:", (void *)onPick, "v@:@@@@?"},
        {"webView:decidePolicyForNavigationAction:decisionHandler:", (void *)onNav, "v@:@@@?"},
        {"webViewWebContentProcessDidTerminate:", (void *)onCrash, "v@:@"},
        {"aiDone:", (void *)aiDone, "v@:@"},
        {"olDone:", (void *)olDone, "v@:@"},
        {"tick:", (void *)tick, "v@:@"},
        {"showWin:", (void *)showWin, "v@:@"},
        {"quit:", (void *)quit, "v@:@"},
        {"reallyQuit:", (void *)reallyQuit, "v@:@"},
    };
    for (size_t i = 0; i < sizeof M / sizeof *M; i++) addM(k, sel(M[i].s), M[i].f, M[i].t);
    static const char *P[] = {"NSApplicationDelegate", "WKScriptMessageHandler", "WKURLSchemeHandler", "WKUIDelegate", "WKNavigationDelegate"};
    for (int i = 0; i < 5; i++) { id q = proto(P[i]); if (q) addP(k, q); }
    regClass(k);

    app = ID(cls("NSApplication"), "sharedApplication");
    SETL(app, "setActivationPolicy:", 0);
    me = ID(ID(k, "alloc"), "init");
    ID1(app, "setDelegate:", me);
    ID(app, "run");
    return 0;
}
