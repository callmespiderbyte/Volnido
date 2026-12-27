#import <AppKit/AppKit.h>
#include <dlfcn.h>
#include <objc/runtime.h>
#include <objc/message.h>
__asm__(".globl objc_msgSend\nobjc_msgSend:\n push %rbp\n mov %rsp,%rbp\n sub $192,%rsp\n mov %rdi,-8(%rbp)\n mov %rsi,-16(%rbp)\n mov %rdx,-24(%rbp)\n mov %rcx,-32(%rbp)\n mov %r8,-40(%rbp)\n mov %r9,-48(%rbp)\n movups %xmm0,-64(%rbp)\n movups %xmm1,-80(%rbp)\n movups %xmm2,-96(%rbp)\n movups %xmm3,-112(%rbp)\n call look\n mov %rax,%r11\n mov -8(%rbp),%rdi\n mov -16(%rbp),%rsi\n mov -24(%rbp),%rdx\n mov -32(%rbp),%rcx\n mov -40(%rbp),%r8\n mov -48(%rbp),%r9\n movups -64(%rbp),%xmm0\n movups -80(%rbp),%xmm1\n movups -96(%rbp),%xmm2\n movups -112(%rbp),%xmm3\n leave\n jmp *%r11\n");
static double fakeIdle(int a,unsigned b){return getenv("IDLE")?atof(getenv("IDLE")):0;}
void *h_dlopen(const char*p,int f){printf("dlopen %s\n",p);return dlopen(NULL,RTLD_NOW);}
static NSMutableDictionary*KC;static NSString*kn(NSDictionary*q){return [NSString stringWithFormat:@"%@|%@",[q objectForKey:@"svce"],[q objectForKey:@"acct"]];}
#define SEED if(!KC&&getenv("OLDKEY")){KC=[NSMutableDictionary new];[KC setObject:[NSData dataWithBytes:"sk-old-key" length:10] forKey:@"Verve AI key|claude"];}
static int fAdd(id q,id*o){SEED;if(!KC)KC=[NSMutableDictionary new];printf("KEYCHAIN add %s\n",[kn(q) UTF8String]);[KC setObject:[q objectForKey:@"v"] forKey:kn(q)];return 0;}
static int fGet(id q,id*o){SEED;printf("KEYCHAIN get %s\n",[kn(q) UTF8String]);id d=[KC objectForKey:kn(q)];if(!d)return -25300;*o=[d retain];return 0;}
static int fSet(id q,id s){if(![KC objectForKey:kn(q)])return -25300;printf("KEYCHAIN update\n");[KC setObject:[s objectForKey:@"v"] forKey:kn(q)];return 0;}
static int fDel(id q){if(![KC objectForKey:kn(q)])return -25300;printf("KEYCHAIN delete\n");[KC removeObjectForKey:kn(q)];return 0;}
static NSString*c1=@"class",*c2=@"genp",*c3=@"svce",*c4=@"acct",*c5=@"v",*c6=@"ret";
void *h_dlsym(void*h,const char*n){if(!strcmp(n,"SecItemAdd"))return fAdd;if(!strcmp(n,"SecItemCopyMatching"))return fGet;if(!strcmp(n,"SecItemUpdate"))return fSet;if(!strcmp(n,"SecItemDelete"))return fDel;
if(!strcmp(n,"kSecClass"))return &c1;if(!strcmp(n,"kSecClassGenericPassword"))return &c2;if(!strcmp(n,"kSecAttrService"))return &c3;if(!strcmp(n,"kSecAttrAccount"))return &c4;if(!strcmp(n,"kSecValueData"))return &c5;if(!strcmp(n,"kSecReturnData"))return &c6;if(!strcmp(n,"CGEventSourceSecondsSinceLastEventType"))return fakeIdle;return dlsym(h,n);}
@protocol WKScriptMessageHandler @end @protocol WKURLSchemeHandler @end @protocol WKUIDelegate @end @protocol WKNavigationDelegate @end
@interface NSObject(X) -(void)webView:(id)a startURLSchemeTask:(id)b;-(void)userContentController:(id)a didReceiveScriptMessage:(id)b;@end
@interface Task:NSObject{@public NSURLRequest*r;}@end @implementation Task
-(id)request{return r;}-(void)didReceiveResponse:(NSHTTPURLResponse*)x{printf("  %s -> %ld %s\n",[[[r URL] absoluteString] UTF8String],(long)[x statusCode],[[[x allHeaderFields] description] UTF8String]);}
-(void)didReceiveData:(NSData*)d{printf("  %lu bytes: %.*s\n",(unsigned long)[d length],(int)MIN(160,[d length]),(char*)[d bytes]);}-(void)didFinish{printf("  done\n");}@end
@interface Msg:NSObject{@public id b;}@end @implementation Msg -(id)body{return b;}@end
static id H;
@interface WKUserContentController:NSObject @end @implementation WKUserContentController -(void)addScriptMessageHandler:(id)h name:(id)n{printf("handler %s\n",[n UTF8String]);H=h;}@end
@interface WKWebViewConfiguration:NSObject{id u;}@end @implementation WKWebViewConfiguration -(id)userContentController{if(!u)u=[WKUserContentController new];return u;}-(void)setURLSchemeHandler:(id)h forURLScheme:(id)s{printf("scheme %s\n",[s UTF8String]);}@end
static void get(const char*p){Task*t=[Task new];t->r=[[NSURLRequest requestWithURL:[NSURL URLWithString:[NSString stringWithFormat:@"verve://app%s",p]]] retain];[H webView:nil startURLSchemeTask:t];}
static void say(const char*s){printf("> %.60s\n",s);Msg*m=[Msg new];m->b=[[NSString stringWithUTF8String:s] retain];[H userContentController:nil didReceiveScriptMessage:m];}
@interface WKWebView:NSView @end @implementation WKWebView -(id)initWithFrame:(NSRect)f configuration:(id)c{printf("webview %g %g\n",f.size.width,f.size.height);return [super initWithFrame:f];}-(void)setUIDelegate:(id)x{}-(void)setNavigationDelegate:(id)x{}-(void)setInspectable:(BOOL)b{printf("inspectable %d\n",b);}
-(void)evaluateJavaScript:(NSString*)s completionHandler:(id)c{printf("JS %.420s\n",[s UTF8String]);}
-(void)go:(id)t{say("ailist\n70\nclaude");if(getenv("OLDKEY"))sleep(1);say("aikey\n71\nclaude\nsk-test-123456");say("aikey\n72\nclaude\nsk-test-1234567");say("aikey\n73\ngemini\nAIza-test-1");say("aikey\n74\nopenai\nbad\nkey12345");say("aikey\n75\nopenai\nsk-open-123");say("aikey\n76\nother\nsk-open-123");say("ailist\n77\nclaude");say("ai\n78\nclaude\nm\n{\"a\":\"x\ny \xc3\xbc\"}");say("ai\n79\ngemini\ngemini-3.8-flash\n{}");say("ai\n80\ngemini\n../x\n{}");say("ai\n81\nopenai\nm\n{\"bad\":1}");get("/index.html");get("/lib/font.css");get("/data.js");get("/files/..%2f..%2fx");get("/files/nope");
 say("backups\n1\nundefined");say("keep\n2\nbefore-0.2.0");say("save\n{\"v\":2,\"S\":{\"a\":\"\xc3\xa9 \xf0\x9f\x90\xa6\"}}");say("save\nbroken");say("put\ng12\naGVsbG8=");say("put\n../x\naGVsbG8=");get("/files/g12");say("keep\n3\n../../evil");say("backups\n4\n");get("/data.js");get("/backups/before-0.2.0.json");get("/backups/2020-01-01.json");
 say("dl\nA/B 1.pdf\naGVsbG8=");say("dl\nA/B 1.pdf\naGVsbG8=");say("notifask\n");say("notify\nTimer paused\nX");say("autoexp\n9\n/tmp/hh/exp\nVolnido auto export 2026-12-24.zip\n2\naGVsbG8=");say("autoexp\n10\n/tmp/hh/none\nVolnido auto export 2026-12-24.zip\n2\naGVsbG8=");say("autoexp\n11\n/tmp/hh/exp\n../x.zip\n2\naGVsbG8=");setenv("IDLE","200",1);char b[99];sprintf(b,"run\n%.0f\n3\nTitle",([[NSDate date] timeIntervalSince1970]-3700)*1000);say(b);}
-(void)end:(id)t{say("aikey\n90\nclaude\n");say("aikey\n91\nclaude\n");say("run\npaused");say("run\n");printf("menu %s\n",[[[NSApp mainMenu] description] UTF8String]?"ok":"none");for(NSMenuItem*i in [[NSApp mainMenu] itemArray])for(NSMenuItem*j in [[i submenu] itemArray])printf("%s / %s %s\n",[[[i submenu] title] UTF8String],[[j title] UTF8String],[[j keyEquivalent] UTF8String]);say("quit\n");}
-(void)loadRequest:(NSURLRequest*)r{printf("load %s\n",[[[r URL] absoluteString] UTF8String]);[NSTimer scheduledTimerWithTimeInterval:.3 target:self selector:@selector(go:) userInfo:nil repeats:NO];[NSTimer scheduledTimerWithTimeInterval:3.5 target:self selector:@selector(end:) userInfo:nil repeats:NO];}@end
@interface NSStatusItem(X)@end @implementation NSStatusItem(X)-(id)button{return self;}@end
@interface NSApplication(Y)@end @implementation NSApplication(Y)-(void)reportException:(NSException*)e{printf("EXC %s\n",[[e description] UTF8String]);printf("%s\n",[[[e callStackSymbols] description] UTF8String]);exit(3);}@end
extern IMP objc_msg_lookup(id,SEL);static id nop(){return 0;}
IMP look(id o,SEL s){if(o&&!class_respondsToSelector(object_getClass(o),s)){printf("NOSEL %s %s\n",class_getName(object_getClass(o)),sel_getName(s));return (IMP)nop;}return objc_msg_lookup(o,s);}
