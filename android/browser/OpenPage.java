package noel.browser;

import android.app.Activity;
import android.content.*;
import android.content.res.AssetFileDescriptor;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.widget.TextView;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

// Deliver a single bundled page to the system browser. Never serve arbitrary files.
public class OpenPage extends Activity {
    private TextView message;
    private volatile boolean cancelled;
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        message=new TextView(this);
        message.setGravity(Gravity.CENTER);
        message.setTextSize(18);
        message.setTextColor(0xffbfb3ff);
        message.setText("正在浏览器中打开流光壁纸…");
        setContentView(message);
        new Thread(this::serve,"NoelPage").start();
    }

    private void show(String url){
        if(cancelled) return;
        Intent open=new Intent(Intent.ACTION_VIEW,Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE);
        try {
            startActivity(open.setPackage("com.android.chrome"));
        } catch(ActivityNotFoundException missing) {
            try {startActivity(open.setPackage(null));}
            catch(ActivityNotFoundException none) {
                cancelled=true;
                message.setText("请安装支持相机和 WebGL 2 的浏览器，再打开本应用。");
            }
        }
    }

    private void serve() {
        String route="/"+UUID.randomUUID()+"/noel.html";
        try(ServerSocket listener=new ServerSocket(0,4,InetAddress.getByName("127.0.0.1"));
            AssetFileDescriptor page=getAssets().openFd("tablet.html")) {
            String host="127.0.0.1:"+listener.getLocalPort();
            listener.setSoTimeout(1200);
            long until=SystemClock.elapsedRealtime()+90000;
            runOnUiThread(()->show("http://"+host+route));
            while(!cancelled && SystemClock.elapsedRealtime()<until) {
                try(Socket socket=listener.accept()) {
                    socket.setSoTimeout(2500);
                    if(!matches(socket.getInputStream(),route,host)) continue;
                    OutputStream out=socket.getOutputStream();
                    String headers="HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\n"+
                        "Content-Length: "+page.getLength()+"\r\nConnection: close\r\nCache-Control: no-store\r\n"+
                        "Referrer-Policy: no-referrer\r\nX-Frame-Options: DENY\r\n"+
                        "Permissions-Policy: camera=(self), microphone=()\r\n\r\n";
                    out.write(headers.getBytes(StandardCharsets.US_ASCII));
                    try(InputStream html=getAssets().open("tablet.html")) {
                        byte[] block=new byte[65536];
                        int n;
                        while((n=html.read(block))!=-1) out.write(block,0,n);
                    }
                    out.flush();
                    runOnUiThread(this::finish);
                    return;
                } catch(SocketTimeoutException|SocketException retry) {
                    // Browser preconnects may close without sending a request.
                }
            }
        } catch(IOException e) {
            runOnUiThread(()->message.setText("本机页面打开失败，请退出后重新打开。"));
            return;
        }
        if(!cancelled) runOnUiThread(this::finish);
    }

    private boolean matches(InputStream in,String route,String host) throws IOException {
        BufferedInputStream data=new BufferedInputStream(in);
        StringBuilder line=new StringBuilder();
        boolean first=true,correctHost=false;
        for(int i=0;i<16384;i++){
            int c=data.read();
            if(c<0) return false;
            if(c=='\r') continue;
            if(c!='\n') {line.append((char)c);continue;}
            if(line.length()==0) return !first && correctHost;
            String text=line.toString();
            if(first && !text.equals("GET "+route+" HTTP/1.1")) return false;
            if(text.equalsIgnoreCase("Host: "+host)) correctHost=true;
            first=false;
            line.setLength(0);
        }
        return false;
    }

    @Override protected void onDestroy(){cancelled=true;super.onDestroy();}
}
