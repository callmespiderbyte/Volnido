/* Offlance for Windows. The same page as on the Mac, in a window with WebView2, plus the few things a page can't do alone:
   keep data in one folder, notice when you're away, show notifications, and open save and folder panels.
   Everything is inside one file: the page and Microsoft's small WebView2 loader are packed in as resources.
   Builds anywhere with: python3 win/build.py
   Licence: AGPL-3.0 */
#define COBJMACROS
#define CINTERFACE
#include <winsock2.h>
#include <ws2tcpip.h>
#include <windows.h>
#include <commdlg.h>
#include <shellapi.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <wincrypt.h>
#include <wincred.h>
#include <winhttp.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <wchar.h>
#define INITGUID /* the ids below are written into this file */
#include <initguid.h>
#include "WebView2.h"

#ifndef VERSION
#define VERSION "0.9.5"
#define BUILT "30 Dec 2026"
#endif
#define HOST L"https://verve.example"
#define P 1200

static HWND win;
static ICoreWebView2Environment *env;
static ICoreWebView2Controller *ctl;
static ICoreWebView2 *web;
static WCHAR DIR_[P], LOCAL_[P];
static NOTIFYICONDATAW tray;

/* ---------- text ---------- */

static WCHAR *wide(const char *s) {
    int n = MultiByteToWideChar(CP_UTF8, 0, s, -1, NULL, 0);
    WCHAR *w = malloc((size_t)(n > 0 ? n : 1) * sizeof *w);
    if (w) { w[0] = 0; MultiByteToWideChar(CP_UTF8, 0, s, -1, w, n); }
    return w;
}
static char *utf8(const WCHAR *w) {
    int n = WideCharToMultiByte(CP_UTF8, 0, w, -1, NULL, 0, NULL, NULL);
    char *s = malloc((size_t)(n > 0 ? n : 1));
    if (s) { s[0] = 0; WideCharToMultiByte(CP_UTF8, 0, w, -1, s, n, NULL, NULL); }
    return s;
}

/* ---------- files ---------- */

static char *readAll(const WCHAR *path, size_t *len) {
    HANDLE f = CreateFileW(path, GENERIC_READ, FILE_SHARE_READ, NULL, OPEN_EXISTING, 0, NULL);
    if (f == INVALID_HANDLE_VALUE) return NULL;
    LARGE_INTEGER z;
    char *b = NULL;
    if (GetFileSizeEx(f, &z) && z.QuadPart < 0x7fffff00) b = malloc((size_t)z.QuadPart + 1);
    DWORD got = 0;
    if (b && (!ReadFile(f, b, (DWORD)z.QuadPart, &got, NULL) || got != (DWORD)z.QuadPart)) { free(b); b = NULL; }
    CloseHandle(f);
    if (b) { b[got] = 0; if (len) *len = got; }
    return b;
}

/* Writes beside the file and swaps it in, so a crash can't leave half a file. */
static int writeAll(const WCHAR *path, const void *data, size_t n) {
    WCHAR tmp[P + 8];
    _snwprintf(tmp, P + 7, L"%ls.tmp", path);
    tmp[P + 7] = 0;
    HANDLE f = CreateFileW(tmp, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, 0, NULL);
    if (f == INVALID_HANDLE_VALUE) return 0;
    DWORD put = 0;
    int ok = WriteFile(f, data, (DWORD)n, &put, NULL) && put == n && FlushFileBuffers(f);
    CloseHandle(f);
    if (ok && MoveFileExW(tmp, path, MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH)) return 1;
    DeleteFileW(tmp);
    return 0;
}
static int there(const WCHAR *path) { return GetFileAttributesW(path) != INVALID_FILE_ATTRIBUTES; }

/* Names from the page may only be plain names: no folders, nothing hidden. */
static int plain(const char *s) {
    if (!*s || *s == '.' || strlen(s) > 120) return 0;
    for (; *s; s++)
        if (!((*s >= '0' && *s <= '9') || (*s >= 'A' && *s <= 'Z') || (*s >= 'a' && *s <= 'z') || strchr(" ._-", *s))) return 0;
    return 1;
}
static void at(WCHAR *out, const WCHAR *sub, const char *name, const WCHAR *ext) {
    _snwprintf(out, P - 1, L"%ls\\%ls%hs%ls", DIR_, sub, name, ext);
    out[P - 1] = 0;
}

static int saveData(const char *json) {
    WCHAR path[P], back[P];
    char day[16];
    size_t n = strlen(json);
    if (n < 2 || json[0] != '{' || json[n - 1] != '}') return 0;
    at(path, L"", "verve-data", L".json");
    if (!writeAll(path, json, n)) return 0;
    time_t now = time(NULL);
    strftime(day, sizeof day, "%Y-%m-%d", localtime(&now));
    at(back, L"backups\\", day, L".json");
    if (!there(back)) writeAll(back, json, n);
    return 1;
}
/* Copies the data as it is on disk now to backups/NAME.json. Never replaces a backup. */
static int keepCopy(const char *name) {
    WCHAR from[P], to[P];
    if (!plain(name)) return 0;
    at(from, L"", "verve-data", L".json");
    at(to, L"backups\\", name, L".json");
    return there(to) || CopyFileW(from, to, TRUE);
}
static char *listBackups(void) {
    WCHAR q[P];
    size_t cap = 4096, n = 1;
    char *o = malloc(cap);
    if (!o) return NULL;
    strcpy(o, "[");
    at(q, L"backups\\", "*", L".json");
    WIN32_FIND_DATAW d;
    HANDLE h = FindFirstFileW(q, &d);
    if (h != INVALID_HANDLE_VALUE) {
        do {
            char *s = utf8(d.cFileName);
            if (s && plain(s)) {
                size_t l = strlen(s);
                if (n + l + 8 > cap) {
                    char *b = realloc(o, cap *= 2);
                    if (!b) { free(s); break; }
                    o = b;
                }
                n += (size_t)sprintf(o + n, "%s\"%s\"", n > 1 ? "," : "", s);
            }
            free(s);
        } while (FindNextFileW(h, &d));
        FindClose(h);
    }
    strcpy(o + n, "]");
    return o;
}

/* Clears out the app's own scheduled exports, all but the newest few, whether Offlance made them or an earlier
   version called Volnido. Any other name is left alone. */
static int ours(const char *n) {
    const char *t = " auto export 0000-00-00.zip";
    if (strncmp(n, "Offlance", 8) && strncmp(n, "Volnido", 7)) return 0;
    for (n += *n == 'O' ? 8 : 7; *t; t++, n++)
        if (*t == '0' ? !(*n >= '0' && *n <= '9') : *t != *n) return 0;
    return !*n;
}
static int byDay(const void *a, const void *b) { return strcmp(strchr(a, ' '), strchr(b, ' ')); }
static void prune(const WCHAR *dir, int keep) {
    char names[400][40];
    WCHAR p[P];
    int n = 0;
    WIN32_FIND_DATAW d;
    _snwprintf(p, P - 1, L"%ls\\* auto export *.zip", dir);
    p[P - 1] = 0;
    HANDLE h = FindFirstFileW(p, &d);
    if (h == INVALID_HANDLE_VALUE) return;
    do {
        char *s = utf8(d.cFileName);
        if (s && ours(s)) strcpy(names[n++], s);
        free(s);
    } while (n < 400 && FindNextFileW(h, &d));
    FindClose(h);
    qsort(names, (size_t)n, sizeof names[0], byDay);
    for (int i = 0; i < n - keep; i++) {
        _snwprintf(p, P - 1, L"%ls\\%hs", dir, names[i]);
        DeleteFileW(p);
    }
}

static int writeB64(const char *b64, const WCHAR *path) {
    DWORD n = 0;
    if (!*b64) return writeAll(path, "", 0);
    if (!CryptStringToBinaryA(b64, 0, CRYPT_STRING_BASE64, NULL, &n, NULL, NULL)) return 0;
    BYTE *b = malloc(n ? n : 1);
    int ok = b && CryptStringToBinaryA(b64, 0, CRYPT_STRING_BASE64, b, &n, NULL, NULL) && writeAll(path, b, n);
    free(b);
    return ok;
}

/* ---------- page ---------- */

static void js(const char *code) {
#ifdef TEST
    printf("JS %.300s\n", code);
#endif
    WCHAR *w = wide(code);
    if (web && w) ICoreWebView2_ExecuteScript(web, w, NULL);
    free(w);
}
static void answer(int rid, int v) {
    char b[64];
    snprintf(b, sizeof b, "__r(%d,%d)", rid, v);
    js(b);
}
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

static int state; /* 0 nothing, 1 running, 2 paused */
static long long runFrom;
static long idleMin;
static int cut;
static double lastTick;

static double now_(void) {
    FILETIME f;
    GetSystemTimeAsFileTime(&f);
    return (double)(((unsigned long long)f.dwHighDateTime << 32 | f.dwLowDateTime) / 10000) / 1000 - 11644473600.0;
}
/* The taskbar shows the time, through the window's title. */
static void titleText(void) {
    WCHAR t[64] = L"Offlance";
    if (state == 1) {
        long long s = (long long)now_() - runFrom;
        if (s < 0) s = 0;
        _snwprintf(t, 63, L"%lld:%02lld:%02lld  Offlance", s / 3600, s / 60 % 60, s % 60);
    } else if (state == 2) wcscpy(t, L"Paused  Offlance");
    if (win) SetWindowTextW(win, t);
}
static void tick(void) {
    double n = now_(), gap = lastTick ? n - lastTick : 0;
    lastTick = n;
    if (state != 1) return;
    titleText();
    if (idleMin <= 0) return;
    LASTINPUTINFO l = {sizeof l, 0};
    double away = GetLastInputInfo(&l) ? (double)(DWORD)(GetTickCount() - l.dwTime) / 1000 : 0;
    if (gap > away) away = gap; /* the computer was asleep */
    if (away < (double)idleMin * 60) cut = 0;
    else if (!cut) {
        char b[64];
        cut = 1;
        snprintf(b, sizeof b, "__idle(%.0f)", away);
        js(b);
    }
}
static void notify(const char *title, const char *text) {
    WCHAR *a = wide(title), *b = wide(text);
    if (a && b) {
        tray.uFlags = NIF_INFO;
        tray.dwInfoFlags = NIIF_USER | NIIF_RESPECT_QUIET_TIME;
        wcsncpy(tray.szInfoTitle, a, 63);
        wcsncpy(tray.szInfo, b, 255);
        Shell_NotifyIconW(NIM_MODIFY, &tray);
    }
    free(a);
    free(b);
}

static void saveAs(int rid, const char *name, const char *b64) {
    WCHAR file[P] = L"", *n = wide(name), *ext = n ? wcsrchr(n, L'.') : NULL, filter[64] = L"";
    if (n) wcsncpy(file, n, P - 1);
    if (ext) { _snwprintf(filter, 40, L"%ls", ext + 1); _snwprintf(filter + wcslen(filter) + 1, 20, L"*%.12ls", ext); }
    OPENFILENAMEW o = {0};
    o.lStructSize = sizeof o;
    o.hwndOwner = win;
    o.lpstrFile = file;
    o.nMaxFile = P;
    o.lpstrFilter = ext ? filter : NULL;
    o.lpstrDefExt = ext ? ext + 1 : NULL;
    o.Flags = OFN_OVERWRITEPROMPT | OFN_NOCHANGEDIR | OFN_PATHMUSTEXIST | OFN_EXPLORER;
    answer(rid, GetSaveFileNameW(&o) ? writeB64(b64, file) : 0);
    free(n);
}
static void download(char *name, const char *b64) {
    PWSTR dir = NULL;
    WCHAR p[P], *n = wide(name), *dot = n ? wcsrchr(n, L'.') : NULL;
    if (n && SUCCEEDED(SHGetKnownFolderPath(&FOLDERID_Downloads, 0, NULL, &dir))) {
        _snwprintf(p, P - 1, L"%ls\\%ls", dir, n);
        for (int k = 2; dot && k < 1000 && there(p); k++) _snwprintf(p, P - 1, L"%ls\\%.*ls %d%ls", dir, (int)(dot - n), n, k, dot);
        if (!writeB64(b64, p)) js("__fail()");
    } else js("__fail()");
    if (dir) CoTaskMemFree(dir);
    free(n);
}
static void pickDir(int rid) {
    IFileOpenDialog *d = NULL;
    char *path = NULL;
    if (SUCCEEDED(CoCreateInstance(&CLSID_FileOpenDialog, NULL, CLSCTX_INPROC_SERVER, &IID_IFileOpenDialog, (void **)&d))) {
        IShellItem *i = NULL;
        PWSTR w = NULL;
        IFileOpenDialog_SetOptions(d, FOS_PICKFOLDERS | FOS_FORCEFILESYSTEM | FOS_PATHMUSTEXIST);
        if (SUCCEEDED(IFileOpenDialog_Show(d, win)) && SUCCEEDED(IFileOpenDialog_GetResult(d, &i))) {
            if (SUCCEEDED(IShellItem_GetDisplayName(i, SIGDN_FILESYSPATH, &w))) { path = utf8(w); CoTaskMemFree(w); }
            IShellItem_Release(i);
        }
        IFileOpenDialog_Release(d);
    }
    answerText(rid, path ? path : "");
    free(path);
}

/* Only a new email may leave the app: the mail app, or one of three web mails. */
static int mailUrl(const char *u) {
    const char *ok[] = {"mailto:", "https://mail.google.com/mail/?view=cm&", "https://outlook.live.com/mail/0/deeplink/compose?", "https://outlook.office.com/mail/deeplink/compose?"};
    for (int i = 0; i < 4; i++) if (!strncmp(u, ok[i], strlen(ok[i]))) return 1;
    return 0;
}

/* ---------- opening a file ---------- */

/* Things that show something. Never programs, scripts or web pages. The page has the same list. */
static int shows(const char *name) {
    static const char *ok[] = {"pdf", "png", "jpg", "jpeg", "gif", "webp", "heic", "heif", "tif", "tiff", "bmp", "svg", "psd", "ai", "eps", "indd", "idml",
        "afdesign", "afphoto", "afpub", "sketch", "fig", "doc", "docx", "odt", "rtf", "pages", "xls", "xlsx", "ods", "numbers", "csv", "tsv", "ppt", "pptx",
        "odp", "key", "txt", "md", "ics", "vcf", "epub", "mp3", "m4a", "wav", "aif", "aiff", "mp4", "m4v", "mov", NULL};
    const char *d = strrchr(name, '.');
    for (int k = 0; d && ok[k]; k++) if (!_stricmp(d + 1, ok[k])) return 1;
    return 0;
}
/* A copy with its proper name goes to a temporary folder and opens in the usual app. */
static int openCopy(const char *file, char *name) {
    WCHAR from[P], tmp[MAX_PATH + 1], dir[P], to[P];
    if (!plain(file) || !*name || *name == '.' || strlen(name) > 600 || !shows(name)) return 0;
    for (char *q = name; *q; q++) if (strchr("/\\:*?\"<>|", *q) || (unsigned char)*q < 32) *q = '-';
    at(from, L"files\\", file, L"");
    DWORD l = GetTempPathW(MAX_PATH + 1, tmp);
    if (!l || l > MAX_PATH) return 0;
    WCHAR *n = wide(name);
    if (!n) return 0;
    if (wcslen(n) > 120) wmemmove(n, n + wcslen(n) - 120, 121);
    int ok = 0;
    for (unsigned k = 0; k < 50 && !ok; k++) {
        _snwprintf(dir, P - 1, L"%lsOfflance %08lx%u", tmp, (unsigned long)GetTickCount(), k);
        dir[P - 1] = 0;
        ok = CreateDirectoryW(dir, NULL);
    }
    _snwprintf(to, P - 1, L"%ls\\%ls", dir, n);
    to[P - 1] = 0;
    free(n);
    if (!ok || !CopyFileW(from, to, TRUE)) return 0;
#ifdef TEST
    printf("opens %ls\n", wcsrchr(to, L'\\') + 1);
    return 1;
#endif
    return (INT_PTR)ShellExecuteW(win, L"open", to, NULL, dir, SW_SHOWNORMAL) > 32;
}

/* ---------- AI assistant ---------- */

/* The page never holds the key: it is saved in the Windows Credential Manager and added to the request here.
   Requests can only go to these addresses. The last one is Ollama on this computer: it has no key. */
#ifndef AI_BASE
#define AI_BASE(live, test) live
#endif
static const struct { const char *name, *base, *send, *list, *head, *extra; } AI[4] = {
    {"claude", AI_BASE("https://api.anthropic.com", "/claude"), "/v1/messages", "/v1/models?limit=100", "x-api-key", "2026-10-21"},
    {"openai", AI_BASE("https://api.openai.com", "/openai"), "/v1/responses", "/v1/models", "Authorization", NULL},
    {"gemini", AI_BASE("https://generativelanguage.googleapis.com", "/gemini"), "/v1beta/models/%s:generateContent", "/v1beta/models?pageSize=200", "x-goog-api-key", NULL},
    {"ollama", AI_BASE("http://127.0.0.1:11434", "/ollama"), "/api/chat", "/api/tags", NULL, NULL},
};
#define OLLAMA 3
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

static void aiName(WCHAR *out, int p) { _snwprintf(out, 40, L"Offlance AI key (%hs)", AI[p].name); }
/* The app was called Volnido before 0.9.4, and Verve before 0.6. A key saved then is still found, and goes when the key does. */
static void aiOld(WCHAR *out, int p, int k) { _snwprintf(out, 40, k ? L"Verve AI key (%hs)" : L"Volnido AI key (%hs)", AI[p].name); }
/* An empty key removes the saved one. */
static int aiKeep(int p, const char *key) {
    WCHAR name[40];
    aiName(name, p);
    aiKeys[p][0] = 0;
    for (int k = 0; !*key && k < 2; k++) { WCHAR was[40]; aiOld(was, p, k); CredDeleteW(was, CRED_TYPE_GENERIC, 0); }
    if (!*key) return CredDeleteW(name, CRED_TYPE_GENERIC, 0) || GetLastError() == ERROR_NOT_FOUND;
    if (!aiFits(key)) return 0;
    CREDENTIALW c = {0};
    c.Type = CRED_TYPE_GENERIC;
    c.TargetName = name;
    c.UserName = L"Offlance";
    c.CredentialBlob = (BYTE *)key;
    c.CredentialBlobSize = (DWORD)strlen(key);
    c.Persist = CRED_PERSIST_LOCAL_MACHINE;
    if (!CredWriteW(&c, 0)) return 0;
    snprintf(aiKeys[p], sizeof aiKeys[p], "%s", key);
    return 1;
}
static const char *aiKey(int p) {
    if (p == OLLAMA) return "";
    WCHAR name[40];
    CREDENTIALW *c;
    if (aiKeys[p][0]) return aiKeys[p];
    aiName(name, p);
    if (!CredReadW(name, CRED_TYPE_GENERIC, 0, &c)) {
        aiOld(name, p, 0);
        if (!CredReadW(name, CRED_TYPE_GENERIC, 0, &c)) {
            aiOld(name, p, 1);
            if (!CredReadW(name, CRED_TYPE_GENERIC, 0, &c)) return NULL;
        }
    }
    char k[600] = "";
    if (c->CredentialBlobSize < sizeof k) { memcpy(k, c->CredentialBlob, c->CredentialBlobSize); k[c->CredentialBlobSize] = 0; }
    CredFree(c);
    if (!aiFits(k)) return NULL;
    snprintf(aiKeys[p], sizeof aiKeys[p], "%s", k);
    return aiKeys[p];
}
#define AIDONE (WM_APP + 2)
/* Reads one answer. Returns the status, or 0 when there was no connection. */
static DWORD aiSend(const char *url, const WCHAR *heads, const char *body, char **out) {
    WCHAR *u = wide(url), host[200], path[600];
    URL_COMPONENTSW c = {0};
    DWORD code = 0, z = sizeof code, never = WINHTTP_OPTION_REDIRECT_POLICY_NEVER, n = body ? (DWORD)strlen(body) : 0;
    c.dwStructSize = sizeof c;
    c.lpszHostName = host; c.dwHostNameLength = 200;
    c.lpszUrlPath = path; c.dwUrlPathLength = 600;
    HINTERNET s = NULL, h = NULL, r = NULL;
    if (u && WinHttpCrackUrl(u, 0, 0, &c)) s = !strncmp(url, "http:", 5) ? WinHttpOpen(L"Offlance", WINHTTP_ACCESS_TYPE_NO_PROXY, NULL, NULL, 0) : WinHttpOpen(L"Offlance", WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY, NULL, NULL, 0);
    if (!s && u) s = WinHttpOpen(L"Offlance", WINHTTP_ACCESS_TYPE_DEFAULT_PROXY, NULL, NULL, 0);
    if (s) { WinHttpSetTimeouts(s, 20000, 20000, 60000, strncmp(url, "http:", 5) ? 300000 : 1200000); h = WinHttpConnect(s, host, c.nPort, 0); }
    if (h) r = WinHttpOpenRequest(h, body ? L"POST" : L"GET", path, NULL, NULL, NULL, c.nScheme == INTERNET_SCHEME_HTTPS ? WINHTTP_FLAG_SECURE : 0);
    if (r) WinHttpSetOption(r, WINHTTP_OPTION_REDIRECT_POLICY, &never, sizeof never);
    if (r && WinHttpSendRequest(r, heads, (DWORD)-1, (void *)body, n, n, 0) && WinHttpReceiveResponse(r, NULL)) {
        size_t cap = 65536, len = 0;
        char *b = malloc(cap);
        DWORD got = 0;
        while (b && WinHttpReadData(r, b + len, (DWORD)(cap - len - 1), &got) && got) {
            len += got;
            if (cap - len < 4096) { char *g = realloc(b, cap *= 2); if (!g) { free(b); b = NULL; } else b = g; }
        }
        if (b) {
            b[len] = 0;
            *out = b;
            WinHttpQueryHeaders(r, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER, NULL, &code, &z, NULL);
        }
    }
    if (r) WinHttpCloseHandle(r);
    if (h) WinHttpCloseHandle(h);
    if (s) WinHttpCloseHandle(s);
    free(u);
    return code;
}
/* Runs beside the window, so a slow answer never holds it up. The page gets "status\nanswer", 0 means no connection, 1 no key. */
static DWORD WINAPI aiRun(void *arg) {
    struct ask *k = arg;
    const char *key = aiKey(k->p);
    char url[700], *t = NULL;
    WCHAR heads[900];
    DWORD code = key ? 0 : 1;
    if (key && aiUrl(url, sizeof url, k->p, k->model, k->body)) {
        if (k->p == OLLAMA) wcscpy(heads, L"Content-Type: application/json");
        else _snwprintf(heads, 899, L"%hs: %hs%hs%hs%hs%hs", AI[k->p].head, k->p == 1 ? "Bearer " : "", key, AI[k->p].extra ? "\r\nanthropic-version: " : "", AI[k->p].extra ? AI[k->p].extra : "", k->body ? "\r\nContent-Type: application/json" : "");
        heads[899] = 0;
        code = aiSend(url, heads, k->body, &t);
    }
    size_t n = (t ? strlen(t) : 0) + 32;
    char *o = malloc(n);
    if (o) {
        snprintf(o, n, "%lu\n%s", (unsigned long)code, t ? t : "");
        if (!PostMessageW(win, AIDONE, (WPARAM)k->rid, (LPARAM)o)) free(o);
    }
    free(t);
    free(k->model);
    free(k->body);
    free(k);
    return 0;
}
static void aiAsk(int rid, int p, const char *model, const char *body) {
    struct ask *k = calloc(1, sizeof *k);
    if (!k) { answerText(rid, "0\n"); return; }
    k->rid = rid;
    k->p = p;
    k->model = _strdup(model);
    k->body = body ? _strdup(body) : NULL;
    HANDLE t = CreateThread(NULL, 0, aiRun, k, 0, NULL);
    if (t) CloseHandle(t);
    else { free(k->model); free(k->body); free(k); answerText(rid, "0\n"); }
}

/* ---------- Ollama, word by word ---------- */

/* Ollama runs on this computer, so a plain connection to 127.0.0.1 is enough. Whole lines go to the page as they arrive,
   and closing the connection makes Ollama stop. HTTP/1.0 keeps the answer free of chunk sizes. */
#ifndef OLPORT
#define OLPORT 11434
#endif
#define OLSAY (WM_APP + 3)
#define OLEND (WM_APP + 4)
static CRITICAL_SECTION olLock;
static int olRid;
static SOCKET olSock = INVALID_SOCKET;
struct olAsk { int rid; char *body; };
static void olPost(UINT kind, int rid, const char *t, size_t n) {
    char *o = malloc(n + 1);
    if (!o) return;
    memcpy(o, t, n);
    o[n] = 0;
    if (!PostMessageW(win, kind, (WPARAM)rid, (LPARAM)o)) free(o);
}
static int olSend(SOCKET fd, const char *b, size_t n) {
    while (n) {
        int k = send(fd, b, n > 65536 ? 65536 : (int)n, 0);
        if (k <= 0) return 0;
        b += k;
        n -= (size_t)k;
    }
    return 1;
}
static DWORD WINAPI olRun(void *arg) {
    struct olAsk *k = arg;
    SOCKET fd = socket(AF_INET, SOCK_STREAM, 0);
    int status = 0;
    struct sockaddr_in to = {0};
    to.sin_family = AF_INET;
    to.sin_port = htons(OLPORT);
    to.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    DWORD wait = 1200000;
    setsockopt(fd, SOL_SOCKET, SO_RCVTIMEO, (const char *)&wait, sizeof wait);
    EnterCriticalSection(&olLock);
    int on = olRid == k->rid;
    if (on) olSock = fd;
    LeaveCriticalSection(&olLock);
    size_t n = 0, cap = 65536, len = strlen(k->body);
    char *b = malloc(cap), head[200];
    snprintf(head, sizeof head, "POST /api/chat HTTP/1.0\r\nHost: localhost:11434\r\nContent-Type: application/json\r\nContent-Length: %lu\r\n\r\n", (unsigned long)len);
    if (on && b && fd != INVALID_SOCKET && connect(fd, (struct sockaddr *)&to, sizeof to) == 0 && olSend(fd, head, strlen(head)) && olSend(fd, k->body, len)) {
        for (;;) {
            if (n + 32768 > cap) {
                char *m = cap < 64u << 20 ? realloc(b, cap * 2) : NULL;
                if (!m) break;
                b = m;
                cap *= 2;
            }
            int got = recv(fd, b + n, 32000, 0);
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
            olPost(OLSAY, k->rid, b, end);
            n -= end;
            memmove(b, b + end, n + 1);
        }
    }
    if (status == 200 && n) olPost(OLSAY, k->rid, b, n);
    EnterCriticalSection(&olLock);
    if (olSock == fd) { olSock = INVALID_SOCKET; olRid = 0; }
    if (fd != INVALID_SOCKET) closesocket(fd);
    LeaveCriticalSection(&olLock);
    char *o = b ? malloc(n + 40) : NULL;
    if (o) {
        int h = sprintf(o, "%d\n", status);
        if (status != 200) memcpy(o + h, b, n); else n = 0;
        olPost(OLEND, k->rid, o, (size_t)h + n);
        free(o);
    } else olPost(OLEND, k->rid, "0\n", 2);
    free(b);
    free(k->body);
    free(k);
    return 0;
}
static void olHalt(int rid) {
    EnterCriticalSection(&olLock);
    if (olRid == rid) {
        olRid = 0;
        if (olSock != INVALID_SOCKET) shutdown(olSock, SD_BOTH);
    }
    LeaveCriticalSection(&olLock);
}
static void olStart(int rid, const char *body) {
    static int up;
    WSADATA w;
    if (!up) { up = 1; InitializeCriticalSection(&olLock); WSAStartup(MAKEWORD(2, 2), &w); }
    struct olAsk *k = calloc(1, sizeof *k);
    if (!k || !(k->body = _strdup(body))) { free(k); answerText(rid, "0\n"); return; }
    k->rid = rid;
    EnterCriticalSection(&olLock);
    olRid = rid;
    LeaveCriticalSection(&olLock);
    HANDLE t = CreateThread(NULL, 0, olRun, k, 0, NULL);
    if (t) CloseHandle(t);
    else { free(k->body); free(k); answerText(rid, "0\n"); }
}

/* Messages are "command\nargument". */
static void onMsg(char *s) {
    char *a = strchr(s, '\n');
    if (!a) return;
    *a++ = 0;
    if (!strcmp(s, "save")) {
        if (!saveData(a)) js("__fail()");
    } else if (!strcmp(s, "put")) { /* id\nbase64 */
        char *b = strchr(a, '\n');
        if (b) {
            WCHAR p[P];
            *b++ = 0;
            at(p, L"files\\", plain(a) ? a : "", L"");
            if (!plain(a) || !writeB64(b, p)) js("__fail()");
        }
    } else if (!strcmp(s, "backups")) { /* rid */
        char *l = listBackups();
        if (l) answerText(atoi(a), l);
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
            for (char *q = a; *q; q++) if (strchr("/\\:*?\"<>|", *q) || (unsigned char)*q < 32) *q = '-';
            if (as) saveAs(rid, a, b); else download(a, b);
        }
    } else if (!strcmp(s, "open")) {
        if (mailUrl(a)) {
            WCHAR *w = wide(a);
            if (w) ShellExecuteW(win, L"open", w, NULL, NULL, SW_SHOWNORMAL);
            free(w);
        }
    } else if (!strcmp(s, "view")) { /* rid\nfile\nname */
        char *f = strchr(a, '\n'), *n = f ? strchr(f + 1, '\n') : NULL;
        if (n) { *f++ = 0; *n++ = 0; }
        answer(atoi(a), n ? openCopy(f, n) : 0);
    } else if (!strcmp(s, "aistream")) { /* rid\nrequest */
        char *b = strchr(a, '\n');
        if (b) { *b++ = 0; olStart(atoi(a), b); }
    } else if (!strcmp(s, "aihalt")) {
        if (olRid) olHalt(atoi(a));
    } else if (!strcmp(s, "folder")) {
        ShellExecuteW(win, L"explore", DIR_, NULL, NULL, SW_SHOWNORMAL);
    } else if (!strcmp(s, "run")) { /* from in ms\nidle minutes\ntitle, "paused", or empty */
        if (!*a) state = 0;
        else if (!strcmp(a, "paused")) state = 2;
        else {
            char *b = strchr(a, '\n');
            state = 1;
            runFrom = (long long)(atof(a) / 1000);
            idleMin = b ? atol(b + 1) : 0;
            cut = 0;
        }
        titleText();
    } else if (!strcmp(s, "quit")) {
        PostMessageW(win, WM_CLOSE, 0, 0);
    } else if (!strcmp(s, "notify")) { /* title\ntext */
        char *b = strchr(a, '\n');
        if (b) { *b++ = 0; notify(a, b); }
    } else if (!strcmp(s, "pickdir")) { /* rid */
        pickDir(atoi(a));
    } else if (!strcmp(s, "autoexp")) { /* rid\nfolder\nname\nhow many to keep\nbase64 */
        int rid = atoi(a), ok = 0;
        char *f[4] = {0}, *q = a;
        for (int k = 0; k < 4 && q; k++) {
            q = strchr(q, '\n');
            if (q) { *q++ = 0; f[k] = q; }
        }
        WCHAR *dir = f[3] ? wide(f[0]) : NULL, p[P];
        DWORD t = dir ? GetFileAttributesW(dir) : INVALID_FILE_ATTRIBUTES;
        if (dir && *dir && ours(f[1]) && t != INVALID_FILE_ATTRIBUTES && (t & FILE_ATTRIBUTE_DIRECTORY)) {
            _snwprintf(p, P - 1, L"%ls\\%hs", dir, f[1]);
            p[P - 1] = 0;
            ok = writeB64(f[3], p);
            if (ok && atoi(f[2]) > 0) prune(dir, atoi(f[2]));
        }
        free(dir);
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
}

/* ---------- what the page asks for ---------- */

static const char *res(int id, DWORD *n) {
    HRSRC r = FindResourceW(NULL, MAKEINTRESOURCEW(id), (LPCWSTR)RT_RCDATA);
    HGLOBAL g = r ? LoadResource(NULL, r) : NULL;
    if (n) *n = r ? SizeofResource(NULL, r) : 0;
    return g ? LockResource(g) : NULL;
}
/* Resource 1 holds the page's files: name length, name, size, bytes, over and over. */
static char *packed(const char *name, size_t *n) {
    DWORD all;
    const char *p = res(1, &all), *e = p + all;
    while (p && p + 8 <= e) {
        unsigned l, z;
        memcpy(&l, p, 4);
        memcpy(&z, p + 4, 4);
        if (strlen(name) == l && !memcmp(p + 8, name, l)) {
            char *b = malloc(z + 1u);
            if (b) { memcpy(b, p + 8 + l, z); *n = z; }
            return b;
        }
        p += 8 + l + z;
    }
    return NULL;
}
static const WCHAR *typeOf(const char *p) {
    const char *d = strrchr(p, '.');
    if (d) {
        if (!strcmp(d, ".html")) return L"text/html; charset=utf-8";
        if (!strcmp(d, ".js")) return L"text/javascript; charset=utf-8";
        if (!strcmp(d, ".css")) return L"text/css; charset=utf-8";
        if (!strcmp(d, ".json")) return L"application/json; charset=utf-8";
        if (!strcmp(d, ".woff2")) return L"font/woff2";
    }
    return L"application/octet-stream";
}
/* What a path holds, or NULL. The caller frees it. */
static char *fetchPath(const char *p, size_t *n) {
    WCHAR f[P];
    if (!strcmp(p, "/data.js")) {
        size_t dn = 0;
        at(f, L"", "verve-data", L".json");
        char *d = readAll(f, &dn);
        /* A file that is there but can't be read is left alone: the page then says so and saves nothing. */
        if (!d && there(f)) return NULL;
        if (!dn) { free(d); d = _strdup("null"); dn = 4; }
        char *o = malloc(dn + 200);
        if (!o || !d) { free(o); free(d); return NULL; }
        int h = sprintf(o, "window.VERVE={version:\"%s\",built:\"%s\",os:\"win\",data:", VERSION, BUILT);
        memcpy(o + h, d, dn);
        memcpy(o + h + dn, "}", 2);
        free(d);
        *n = (size_t)h + dn + 1;
        return o;
    }
    if (!strncmp(p, "/files/", 7) || !strncmp(p, "/backups/", 9)) {
        const char *name = strchr(p + 1, '/') + 1;
        if (!plain(name)) return NULL;
        at(f, p[1] == 'f' ? L"files\\" : L"backups\\", name, L"");
        return readAll(f, n);
    }
    return packed(*p == '/' ? p + 1 : p, n);
}
static void unescape(char *s) {
    char *o = s;
    for (; *s; s++) {
        unsigned v;
        if (*s == '?' || *s == '#') break;
        if (*s == '%' && s[1] && s[2] && sscanf(s + 1, "%2x", &v) == 1) { *o++ = (char)v; s += 2; }
        else *o++ = *s;
    }
    *o = 0;
}

/* ---------- WebView2 callbacks: small fixed objects, one per event ---------- */

static ULONG STDMETHODCALLTYPE one(void *me) { (void)me; return 1; }
typedef struct { void *f[4]; } Table;
typedef struct { const Table *lpVtbl; const IID *iid; } Handler;
static HRESULT STDMETHODCALLTYPE qi(Handler *me, REFIID iid, void **out) {
    int ok = IsEqualIID(iid, &IID_IUnknown) || IsEqualIID(iid, me->iid);
    *out = ok ? me : NULL;
    return ok ? S_OK : E_NOINTERFACE;
}
#define HANDLER(name, fn, type) static const Table name##_t = {{(void *)qi, (void *)one, (void *)one, (void *)fn}}; static Handler name = {&name##_t, &IID_ICoreWebView2##type}

static HRESULT STDMETHODCALLTYPE gotMessage(void *me, ICoreWebView2 *w, ICoreWebView2WebMessageReceivedEventArgs *e) {
    (void)me; (void)w;
    LPWSTR t = NULL;
    if (SUCCEEDED(ICoreWebView2WebMessageReceivedEventArgs_TryGetWebMessageAsString(e, &t)) && t) {
        char *s = utf8(t);
        CoTaskMemFree(t);
        if (s) onMsg(s);
        free(s);
    }
    return S_OK;
}
static HRESULT STDMETHODCALLTYPE gotRequest(void *me, ICoreWebView2 *w, ICoreWebView2WebResourceRequestedEventArgs *e) {
    (void)me; (void)w;
    ICoreWebView2WebResourceRequest *q = NULL;
    LPWSTR u = NULL;
    if (FAILED(ICoreWebView2WebResourceRequestedEventArgs_get_Request(e, &q)) || !q) return S_OK;
    ICoreWebView2WebResourceRequest_get_Uri(q, &u);
    ICoreWebView2WebResourceRequest_Release(q);
    char *p = u && wcslen(u) >= wcslen(HOST) ? utf8(u + wcslen(HOST)) : NULL;
    if (u) CoTaskMemFree(u);
    if (!p) return S_OK;
    unescape(p);
    size_t n = 0;
    char *b = fetchPath(p, &n);
    WCHAR h[240];
    _snwprintf(h, 239, L"Content-Type: %ls\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: " HOST, typeOf(p));
    h[239] = 0;
    IStream *st = SHCreateMemStream((const BYTE *)(b ? b : ""), (UINT)n);
    ICoreWebView2WebResourceResponse *r = NULL;
    if (SUCCEEDED(ICoreWebView2Environment_CreateWebResourceResponse(env, st, b ? 200 : 404, b ? L"OK" : L"Not Found", h, &r)) && r) {
        ICoreWebView2WebResourceRequestedEventArgs_put_Response(e, r);
        ICoreWebView2WebResourceResponse_Release(r);
    }
    if (st) IStream_Release(st);
    free(b);
    free(p);
    return S_OK;
}
static void outside(LPWSTR u) {
    if (u && (!wcsncmp(u, L"https://", 8) || !wcsncmp(u, L"mailto:", 7))) ShellExecuteW(win, L"open", u, NULL, NULL, SW_SHOWNORMAL);
}
static HRESULT STDMETHODCALLTYPE gotNav(void *me, ICoreWebView2 *w, ICoreWebView2NavigationStartingEventArgs *e) {
    (void)me; (void)w;
    LPWSTR u = NULL;
    ICoreWebView2NavigationStartingEventArgs_get_Uri(e, &u);
    if (u && wcsncmp(u, HOST L"/", wcslen(HOST) + 1) && wcsncmp(u, L"about:", 6)) {
        ICoreWebView2NavigationStartingEventArgs_put_Cancel(e, TRUE);
        outside(u);
    }
    if (u) CoTaskMemFree(u);
    return S_OK;
}
static HRESULT STDMETHODCALLTYPE gotWindow(void *me, ICoreWebView2 *w, ICoreWebView2NewWindowRequestedEventArgs *e) {
    (void)me; (void)w;
    LPWSTR u = NULL;
    ICoreWebView2NewWindowRequestedEventArgs_get_Uri(e, &u);
    ICoreWebView2NewWindowRequestedEventArgs_put_Handled(e, TRUE);
    outside(u);
    if (u) CoTaskMemFree(u);
    return S_OK;
}
static HRESULT STDMETHODCALLTYPE gotCrash(void *me, ICoreWebView2 *w, ICoreWebView2ProcessFailedEventArgs *e) {
    (void)me;
    COREWEBVIEW2_PROCESS_FAILED_KIND k = 0;
    ICoreWebView2ProcessFailedEventArgs_get_ProcessFailedKind(e, &k);
    if (k == COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_EXITED) ICoreWebView2_Reload(w);
    return S_OK;
}
HANDLER(onMessage, gotMessage, WebMessageReceivedEventHandler);
HANDLER(onRequest, gotRequest, WebResourceRequestedEventHandler);
HANDLER(onNav, gotNav, NavigationStartingEventHandler);
HANDLER(onWindow, gotWindow, NewWindowRequestedEventHandler);
HANDLER(onCrash, gotCrash, ProcessFailedEventHandler);

static void failed(HRESULT hr) {
    if (hr != HRESULT_FROM_WIN32(ERROR_FILE_NOT_FOUND)) {
        WCHAR t[200];
        _snwprintf(t, 199, L"Offlance couldn't open its window. Restarting the computer often helps.\n\nIf it keeps happening, this code says why: %08lX", (unsigned long)hr);
        t[199] = 0;
        MessageBoxW(win, t, L"Offlance", MB_ICONERROR);
    } else if (MessageBoxW(win, L"Offlance needs Microsoft Edge WebView2, a free part of Windows that this computer doesn't have yet.\n\nOpen Microsoft's download page? Choose the Evergreen Bootstrapper there, install it, then open Offlance again.", L"Offlance", MB_YESNO | MB_ICONINFORMATION) == IDYES)
        ShellExecuteW(NULL, L"open", L"https://developer.microsoft.com/microsoft-edge/webview2/", NULL, NULL, SW_SHOWNORMAL);
    PostQuitMessage(1);
}
static void fill(void) {
    RECT r;
    if (!ctl) return;
    GetClientRect(win, &r);
    ICoreWebView2Controller_put_Bounds(ctl, r);
}
static HRESULT STDMETHODCALLTYPE gotController(void *me, HRESULT hr, ICoreWebView2Controller *c) {
    (void)me;
    if (FAILED(hr) || !c) { failed(hr); return S_OK; }
    ctl = c;
    ICoreWebView2Controller_AddRef(c);
    ICoreWebView2Controller_get_CoreWebView2(c, &web);
    ICoreWebView2Settings *s = NULL;
    if (SUCCEEDED(ICoreWebView2_get_Settings(web, &s)) && s) {
        ICoreWebView2Settings_put_IsStatusBarEnabled(s, FALSE);
        ICoreWebView2Settings_put_IsZoomControlEnabled(s, FALSE);
        ICoreWebView2Settings_Release(s);
    }
    EventRegistrationToken t;
    ICoreWebView2_add_WebMessageReceived(web, (void *)&onMessage, &t);
    ICoreWebView2_AddWebResourceRequestedFilter(web, HOST L"/*", COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL);
    ICoreWebView2_add_WebResourceRequested(web, (void *)&onRequest, &t);
    ICoreWebView2_add_NavigationStarting(web, (void *)&onNav, &t);
    ICoreWebView2_add_NewWindowRequested(web, (void *)&onWindow, &t);
    ICoreWebView2_add_ProcessFailed(web, (void *)&onCrash, &t);
    /* The page talks to the Mac app's name for this, so give it the same one here. */
    ICoreWebView2_AddScriptToExecuteOnDocumentCreated(web, L"window.webkit={messageHandlers:{v:{postMessage:s=>window.chrome.webview.postMessage(s)}}};"
        /* If the font didn't open with the page, ask for it again a few times. */
        L"addEventListener('load',()=>{let n=0;const again=()=>{if(n++<8&&[...document.fonts].some(f=>f.status=='error')){"
        L"const o=document.querySelector('link[href^=\"lib/font.css\"]'),l=o.cloneNode();l.href='lib/font.css?'+n;l.onload=()=>{o.remove();setTimeout(again,400)};o.after(l)}};setTimeout(again,150)})", NULL);
    fill();
    ICoreWebView2_Navigate(web, HOST L"/index.html");
    ICoreWebView2Controller_MoveFocus(ctl, COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
    return S_OK;
}
HANDLER(onController, gotController, CreateCoreWebView2ControllerCompletedHandler);
static HRESULT STDMETHODCALLTYPE gotEnv(void *me, HRESULT hr, ICoreWebView2Environment *e) {
    (void)me;
    if (FAILED(hr) || !e) { failed(hr); return S_OK; }
    env = e;
    ICoreWebView2Environment_AddRef(e);
    hr = ICoreWebView2Environment_CreateCoreWebView2Controller(e, win, (void *)&onController);
    if (FAILED(hr)) failed(hr);
    return S_OK;
}
HANDLER(onEnv, gotEnv, CreateCoreWebView2EnvironmentCompletedHandler);

/* ---------- start ---------- */

#define TRAY (WM_APP + 1)
static UINT again;
static void front(void) {
    if (IsIconic(win)) ShowWindow(win, SW_RESTORE);
    SetForegroundWindow(win);
}
static LRESULT CALLBACK proc(HWND h, UINT m, WPARAM w, LPARAM l) {
    if (again && m == again) { front(); return 0; }
    switch (m) {
    case WM_SIZE: fill(); return 0;
    case WM_MOVE: if (ctl) ICoreWebView2Controller_NotifyParentWindowPositionChanged(ctl); return 0;
    case WM_SETFOCUS: if (ctl) ICoreWebView2Controller_MoveFocus(ctl, COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC); return 0;
    case WM_GETMINMAXINFO: ((MINMAXINFO *)l)->ptMinTrackSize = (POINT){440, 560}; return 0;
    case WM_DPICHANGED: { RECT *r = (RECT *)l; SetWindowPos(h, NULL, r->left, r->top, r->right - r->left, r->bottom - r->top, SWP_NOZORDER | SWP_NOACTIVATE); return 0; }
    case AIDONE: answerText((int)w, (char *)l); free((char *)l); return 0;
    case OLSAY: sendText("__s", (int)w, (char *)l); free((char *)l); return 0;
    case OLEND: sendText("__r", (int)w, (char *)l); free((char *)l); return 0;
    case TRAY: if (l == WM_LBUTTONUP || l == NIN_BALLOONUSERCLICK) front(); return 0;
    case WM_TIMER: if (w == 1) tick(); else { KillTimer(h, 2); DestroyWindow(h); } return 0;
    /* The page saves a moment after each change. Closing asks for that save first. */
    case WM_CLOSE: if (web) { js("persist(1)"); ShowWindow(h, SW_HIDE); SetTimer(h, 2, 500, NULL); } else DestroyWindow(h); return 0;
    case WM_QUERYENDSESSION: js("persist(1)"); return TRUE;
    case WM_DESTROY: Shell_NotifyIconW(NIM_DELETE, &tray); PostQuitMessage(0); return 0;
    }
    return DefWindowProcW(h, m, w, l);
}

/* The data folder holds plain files and one level of folders (files, backups). */
static int copyDir(const WCHAR *a, const WCHAR *b) {
    WCHAR x[P], y[P];
    WIN32_FIND_DATAW f;
    int ok = 1;
    _snwprintf(x, P - 1, L"%ls\\*", a); x[P - 1] = 0;
    HANDLE h = FindFirstFileW(x, &f);
    if (h == INVALID_HANDLE_VALUE) return 0;
    CreateDirectoryW(b, NULL);
    do {
        if (!wcscmp(f.cFileName, L".") || !wcscmp(f.cFileName, L"..")) continue;
        if (_snwprintf(x, P - 1, L"%ls\\%ls", a, f.cFileName) < 0 || _snwprintf(y, P - 1, L"%ls\\%ls", b, f.cFileName) < 0) { ok = 0; break; }
        x[P - 1] = y[P - 1] = 0;
        ok = f.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY ? copyDir(x, y) : CopyFileW(x, y, FALSE);
    } while (ok && FindNextFileW(h, &f));
    if (ok && GetLastError() != ERROR_NO_MORE_FILES) ok = 0;
    FindClose(h);
    return ok;
}
static int folders(void) {
    PWSTR a = NULL, b = NULL;
    WCHAR p[P];
    if (FAILED(SHGetKnownFolderPath(&FOLDERID_RoamingAppData, KF_FLAG_CREATE, NULL, &a)) || FAILED(SHGetKnownFolderPath(&FOLDERID_LocalAppData, KF_FLAG_CREATE, NULL, &b))) return 0;
    if (wcslen(a) > 800 || wcslen(b) > 800) return 0;
    _snwprintf(DIR_, P - 1, L"%ls\\Offlance", a);
    _snwprintf(LOCAL_, P - 1, L"%ls\\Offlance", b);
    /* The app was called Volnido before 0.9.4, and Verve before 0.6. The newest data is copied once, the old folder stays.
       If the copy fails, the old folder is used, so nothing ever looks lost. */
    WCHAR old[P], part[P];
    _snwprintf(part, P - 1, L"%ls.part", DIR_); part[P - 1] = 0;
    static const WCHAR *WAS[] = {L"Volnido", L"Verve"};
    for (int i = 0; i < 2 && !there(DIR_); i++) {
        _snwprintf(old, P - 1, L"%ls\\%ls", a, WAS[i]); old[P - 1] = 0;
        if (!there(old)) continue;
        if (!copyDir(old, part) || !MoveFileW(part, DIR_)) wcscpy(DIR_, old);
        break;
    }
    CoTaskMemFree(a);
    CoTaskMemFree(b);
    CreateDirectoryW(DIR_, NULL);
    CreateDirectoryW(LOCAL_, NULL);
    at(p, L"files", "", L""); CreateDirectoryW(p, NULL);
    at(p, L"backups", "", L""); CreateDirectoryW(p, NULL);
    return there(p);
}

#ifdef TEST
#include "test.h"
#endif

int WINAPI wWinMain(HINSTANCE me, HINSTANCE prev, PWSTR args, int show) {
    (void)prev; (void)args;
    again = RegisterWindowMessageW(L"de.jomiro.offlance.show");
    CreateMutexW(NULL, FALSE, L"de.jomiro.offlance");
    if (GetLastError() == ERROR_ALREADY_EXISTS) { /* two windows would write over each other's data */
        AllowSetForegroundWindow(ASFW_ANY);
        PostMessageW(HWND_BROADCAST, again, 0, 0);
        return 0;
    }
    BOOL (WINAPI *dpi)(HANDLE) = (void *)GetProcAddress(GetModuleHandleW(L"user32.dll"), "SetProcessDpiAwarenessContext");
    if (dpi) dpi((HANDLE)-4); /* sharp on every screen */
    if (FAILED(OleInitialize(NULL)) || !folders()) { MessageBoxW(NULL, L"Offlance couldn't open its data folder.", L"Offlance", MB_ICONERROR); return 1; }

    HICON ic = LoadIconW(me, MAKEINTRESOURCEW(1));
    WNDCLASSEXW c = {0};
    c.cbSize = sizeof c;
    c.lpfnWndProc = proc;
    c.hInstance = me;
    c.hIcon = ic;
    c.hCursor = LoadCursorW(NULL, (LPCWSTR)IDC_ARROW);
    c.hbrBackground = (HBRUSH)(COLOR_WINDOW + 1);
    c.lpszClassName = L"Offlance";
    RegisterClassExW(&c);
    UINT (WINAPI *sysDpi)(void) = (void *)GetProcAddress(GetModuleHandleW(L"user32.dll"), "GetDpiForSystem");
    int d = sysDpi ? (int)sysDpi() : 96, ww = MulDiv(1280, d, 96), hh = MulDiv(860, d, 96);
    RECT wa;
    if (SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0)) {
        if (ww > wa.right - wa.left) ww = wa.right - wa.left;
        if (hh > wa.bottom - wa.top) hh = wa.bottom - wa.top;
    }
    win = CreateWindowExW(0, L"Offlance", L"Offlance", WS_OVERLAPPEDWINDOW, CW_USEDEFAULT, CW_USEDEFAULT, ww, hh, NULL, NULL, me, NULL);
    if (!win) return 1;
    tray.cbSize = sizeof tray;
    tray.hWnd = win;
    tray.uID = 1;
    tray.uFlags = NIF_ICON | NIF_TIP | NIF_MESSAGE;
    tray.uCallbackMessage = TRAY;
    tray.hIcon = ic;
    wcscpy(tray.szTip, L"Offlance");
    Shell_NotifyIconW(NIM_ADD, &tray);
#ifdef TEST
    return selfTest();
#endif
    ShowWindow(win, show);
    SetTimer(win, 1, 1000, NULL);

    /* The loader finds the WebView2 that Windows keeps up to date. It comes along inside this file. */
    WCHAR dll[P], data[P];
    DWORD n = 0;
    const char *b = res(2, &n);
    _snwprintf(dll, P - 1, L"%ls\\WebView2Loader.dll", LOCAL_);
    _snwprintf(data, P - 1, L"%ls\\WebView2", LOCAL_);
    if (b) writeAll(dll, b, n);
    HMODULE lib = LoadLibraryW(dll);
    HRESULT (WINAPI *make)(PCWSTR, PCWSTR, void *, void *) = lib ? (void *)GetProcAddress(lib, "CreateCoreWebView2EnvironmentWithOptions") : NULL;
    HRESULT hr = make ? make(NULL, data, NULL, &onEnv) : HRESULT_FROM_WIN32(GetLastError());
    if (FAILED(hr)) { failed(hr); return 1; }

    MSG m;
    while (GetMessageW(&m, NULL, 0, 0) > 0) {
        TranslateMessage(&m);
        DispatchMessageW(&m);
    }
    return (int)m.wParam;
}
