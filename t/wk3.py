import gi,sys,cairo;gi.require_version('Gtk','3.0');gi.require_version('WebKit2','4.1')
from gi.repository import Gtk,WebKit2,GLib
w=Gtk.OffscreenWindow();v=WebKit2.WebView();v.set_size_request(1300,900);w.add(v);w.show_all()
v.get_settings().set_enable_developer_extras(True);v.get_settings().set_enable_write_console_messages_to_stdout(True)
steps=[('w1',"act.obsample();draw();openAdd({kind:'project',c:'Mila',pp:mkPlan('own',{hr:false,o:{},est:0})})"),('w2',"shut();act.gop(projOf('Harbour Conf','Website').id);S.edit=true;draw()"),('w3',"go('hub');mnOpen(document.querySelector('[data-w=ready] .mm').dataset.i)"),('w4',"findOpen();FD.q='har';findDraw()")]
def nxt(i):
  if i==len(steps):Gtk.main_quit();return False
  n,js=steps[i];v.evaluate_javascript(js,-1,None,None,None,None,None)
  def snap():
    def done(o,r):
      o.get_snapshot_finish(r).write_to_png(f'/home/user/verve/t/s/{n}.png');nxt(i+1)
    v.get_snapshot(WebKit2.SnapshotRegion.VISIBLE,WebKit2.SnapshotOptions.NONE,None,done);return False
  GLib.timeout_add(900,snap);return False
v.load_uri('file:///home/user/verve/out/prototype.html');GLib.timeout_add(2500,nxt,0);GLib.timeout_add(25000,Gtk.main_quit);Gtk.main()
