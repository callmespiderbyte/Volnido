/* Runs the file side of the app without a page. Only in test builds: win/build.py --test */
static void say(const char *s) { char *t = _strdup(s); printf("> %.60s\n", s); onMsg(t); free(t); }
static void get(const char *p) { size_t n = 0; char *b = fetchPath(p, &n); printf("  %s -> %s %u: %.90s\n", p, b ? "ok" : "none", (unsigned)n, b ? b : ""); free(b); }
static int selfTest(void) {
    char b[600], *d;
    WCHAR t[P];
    say("ailist\n70\nclaude"); MSG g; for (int i = 0; i < 1; ) if (GetMessageW(&g, NULL, 0, 0) > 0) { if (g.message == AIDONE) i++; DispatchMessageW(&g); }
    say("aikey\n71\nclaude\nsk-test-123456"); say("aikey\n72\nopenai\nsk open"); say("aikey\n73\ngemini\nAIza-test-1"); aiKeys[0][0] = 0;
    say("aikey\n74\nopenai\nsk-open-123"); say("ailist\n77\nclaude"); say("ai\n78\nclaude\nm\n{\"a\":\"x\ny \xc3\xbc\"}"); say("ai\n79\ngemini\ngemini-3.8-flash\n{}"); say("ai\n80\ngemini\n../x\n{}"); say("ai\n81\nopenai\nm\n{\"bad\":1}");
    for (int i = 0; i < 5; ) if (GetMessageW(&g, NULL, 0, 0) > 0) { if (g.message == AIDONE) i++; DispatchMessageW(&g); }
    say("aikey\n90\nclaude\n"); say("aikey\n91\nclaude\n"); say("aikey\n92\ngemini\n"); say("aikey\n93\nopenai\n"); say("ailist\n94\nclaude"); for (int i = 0; i < 1; ) if (GetMessageW(&g, NULL, 0, 0) > 0) { if (g.message == AIDONE) i++; DispatchMessageW(&g); }
    { /* A key saved under the old name, before 0.6 */
        WCHAR was[40]; CREDENTIALW c = {0}; aiOld(was, 1, 1); c.Type = CRED_TYPE_GENERIC; c.TargetName = was; c.UserName = L"Verve"; c.CredentialBlob = (BYTE *)"sk-old-1"; c.CredentialBlobSize = 8; c.Persist = CRED_PERSIST_LOCAL_MACHINE;
        CredWriteW(&c, 0); aiKeys[1][0] = 0; const char *k = aiKey(1); printf("old key found: %s\n", k ? k : "no"); aiKeep(1, ""); k = aiKey(1); printf("old key gone: %s\n", k ? "NO" : "yes");
    }
    { WCHAR was[40]; CREDENTIALW c = {0}; aiOld(was, 1, 0); c.Type = CRED_TYPE_GENERIC; c.TargetName = was; c.UserName = L"Volnido"; c.CredentialBlob = (BYTE *)"sk-old-2"; c.CredentialBlobSize = 8; c.Persist = CRED_PERSIST_LOCAL_MACHINE;
        CredWriteW(&c, 0); aiKeys[1][0] = 0; const char *k = aiKey(1); printf("Volnido key found: %s\n", k ? k : "no"); aiKeep(1, ""); }
    say("ailist\n100\nollama"); for (int i = 0; i < 1; ) if (GetMessageW(&g, NULL, 0, 0) > 0) { if (g.message == AIDONE) i++; DispatchMessageW(&g); }
    say("aistream\n101\n{\"q\":\"go\"}"); for (int i = 0; i < 1; ) if (GetMessageW(&g, NULL, 0, 0) > 0) { if (g.message == OLEND) i++; DispatchMessageW(&g); }
    say("aistream\n102\n{\"q\":\"missing\"}"); for (int i = 0; i < 1; ) if (GetMessageW(&g, NULL, 0, 0) > 0) { if (g.message == OLEND) i++; DispatchMessageW(&g); }
    say("aistream\n103\n{\"q\":\"slow\"}"); for (int i = 0; i < 1; ) if (GetMessageW(&g, NULL, 0, 0) > 0) { if (g.message == OLSAY) say("aihalt\n103"); if (g.message == OLEND) i++; DispatchMessageW(&g); }
    get("/index.html"); get("/lib/font.css"); get("/nope"); get("/data.js");
    say("keep\n1\nbefore-0.9.5"); say("save\n{\"v\":2,\"S\":{\"a\":\"\xc3\xa9 \xf0\x9f\x90\xa6\"}}"); say("save\nbroken"); say("put\ng12\naGVsbG8="); say("put\n..\\x\naGVsbG8="); say("put\n../x\naGVsbG8=");
    get("/files/g12"); say("view\n60\ng12\nA/B: \xc3\xbc \xe6\x97\xa5.pdf"); say("view\n61\ng12\nx.exe"); say("view\n62\ng12\nx.pdf.lnk"); say("view\n63\n..\\verve-data.json\nx.pdf"); say("view\n64\nnone\nx.pdf"); say("view\n65\ng12\nx.pdf "); get("/files/..\\verve-data.json"); say("keep\n3\n..\\evil"); say("keep\n4\nbefore-0.9.5"); say("backups\n5\n"); get("/data.js"); get("/backups/before-0.9.5.json");
    say("dl\nA/B: 1 \xc3\xbc.pdf\naGVsbG8="); say("dl\nA/B: 1 \xc3\xbc.pdf\naGVsbG8=");
    _snwprintf(t, P, L"%ls\\exp \u00fc", DIR_); CreateDirectoryW(t, NULL); d = utf8(t);
    for (int k = 1; k < 5; k++) { sprintf(b, "autoexp\n%d\n%s\nOfflance auto export 2026-12-0%d.zip\n2\naGVsbG8=", 10 + k, d, k); say(b); }
    say("autoexp\n20\nC:\\none\nOfflance auto export 2026-12-01.zip\n2\naGVsbG8="); sprintf(b, "autoexp\n21\n%s\n..\\x.zip\n2\naGVsbG8=", d); say(b);
    answerText(9, "C:\\Users\\\"q\"\\\xc3\xbc"); sprintf(b, "run\n%.0f\n3\nTitle", (now_() - 3700) * 1000); say(b); GetWindowTextA(win, b, 99); printf("title %s\n", b);
    strcpy(b, "/files/a%20b.txt?x"); unescape(b); printf("%s\n", b); lastTick = now_() - 400; tick(); say("run\npaused"); say("notify\nT\nB"); say("quit\n"); { MSG q; printf("quit asks to close %d\n", PeekMessageW(&q, win, WM_CLOSE, WM_CLOSE, PM_NOREMOVE)); } return 0;
}
