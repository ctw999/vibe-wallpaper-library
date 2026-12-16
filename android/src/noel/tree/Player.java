package noel.tree;

import android.content.Context;
import android.opengl.*;
import android.os.*;
import android.util.Log;
import android.view.*;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import static android.opengl.EGL14.*;

// One render thread per preview or wallpaper surface. All GL work stays on this thread.
final class Player {
    private final Context app;
    private final HandlerThread thread=new HandlerThread("NoelGL");
    private final Handler render;
    private EGLDisplay display=EGL_NO_DISPLAY;
    private EGLSurface window=EGL_NO_SURFACE;
    private EGLContext context=EGL_NO_CONTEXT;
    private Artwork scene;
    private final boolean night,wallpaper;
    private boolean opening;
    private final android.content.SharedPreferences prefs;
    private int frameMs=33;
    private boolean visible;
    private int width,height;
    private long previous;
    private float startX,startY,lastX;
    private boolean moved;
    private final int slop;

    Player(Context owner,boolean night,boolean allowOpening) {
        this.night=night;
        wallpaper=owner instanceof android.service.wallpaper.WallpaperService;
        prefs=owner.getSharedPreferences("noel",0);
        opening=allowOpening && prefs.getBoolean("opening",true);
        app=owner.getApplicationContext();
        slop=ViewConfiguration.get(owner).getScaledTouchSlop();
        thread.start();
        render=new Handler(thread.getLooper());
    }

    void surface(Surface surface,int w,int h) {
        render.post(()->{
            width=w;
            height=h;
            if(!surface.isValid() || w<=0 || h<=0) return;
            try {
                if(scene==null) {
                    init(surface);
                    scene=night ? new Night(app,opening) : new Scene(app);
                    if(night)((Night)scene).wallpaper=wallpaper;
                    opening=false;
                    updateSettings();
                    scene.refreshPhotos();
                }
                scene.resize(w,h);
                // Prime even a hidden surface so Android has an initial frame.
                restart();
            } catch(Exception error) {
                Log.e("Noel","Cannot start wallpaper",error);
                release();
            }
        });
    }

    void visible(boolean show) {
        render.post(()->{
            visible=show;
            render.removeCallbacks(frame);
            if(show && scene!=null) {
                updateSettings();
                scene.refreshPhotos();
                restart();
            }
        });
    }

    private void updateSettings() {
        frameMs=1000/prefs.getInt("fps",30);
        scene.settings(prefs);
    }

    void settings() {
        render.post(()->{if(scene!=null) updateSettings();});
    }

    void replay() {
        render.post(()->{if(scene instanceof Night) ((Night)scene).replay();});
    }

    void photos() {
        render.post(()->{ if(scene!=null) scene.refreshPhotos(); });
    }

    private void restart() {
        render.removeCallbacks(frame);
        previous=0;
        render.post(frame);
    }

    private final Runnable frame=new Runnable(){
        public void run(){
            if(scene==null) return;
            long now=SystemClock.uptimeMillis();
            scene.draw(previous==0?0:Math.min(.08f,(now-previous)/1000f));
            previous=now;
            if(!eglSwapBuffers(display,window)) {
                Log.w("Noel","Surface unavailable "+eglGetError());
                release();
                return;
            }
            if(visible) render.postAtTime(this,now+frameMs);
        }
    };

    void touch(MotionEvent e) {
        float x=e.getX(), y=e.getY();
        switch(e.getActionMasked()){
            case MotionEvent.ACTION_DOWN:
                startX=lastX=x;
                startY=y;
                moved=false;
                break;
            case MotionEvent.ACTION_POINTER_DOWN:
            case MotionEvent.ACTION_CANCEL:
                moved=true;
                break;
            case MotionEvent.ACTION_MOVE:
                if(Math.hypot(x-startX,y-startY)>slop) moved=true;
                float delta=x-lastX;
                lastX=x;
                if(moved) render.post(()->{if(scene!=null) scene.drag(delta*6/Math.min(width,height));});
                break;
            case MotionEvent.ACTION_UP:
                if(!moved && Math.hypot(x-startX,y-startY)<=slop) render.post(()->{
                    if(scene!=null) scene.tap(x/width,y/height);
                });
                break;
        }
    }

    void detach() {
        CountDownLatch done=new CountDownLatch(1);
        if(!render.post(()->{
            release();
            done.countDown();
        })) return;
        try {done.await(1500,TimeUnit.MILLISECONDS);}
        catch(InterruptedException e){Thread.currentThread().interrupt();}
    }
    void close() {
        render.post(this::release);
        thread.quitSafely();
    }

    private void init(Surface surface) {
        display=eglGetDisplay(EGL_DEFAULT_DISPLAY);
        if(!eglInitialize(display,null,0,null,0)) throw new IllegalStateException("EGL display");
        int[] spec={EGL_SURFACE_TYPE,EGL_WINDOW_BIT,EGL_RENDERABLE_TYPE,EGL_OPENGL_ES2_BIT,
            EGL_RED_SIZE,8,EGL_GREEN_SIZE,8,EGL_BLUE_SIZE,8,EGL_ALPHA_SIZE,8,EGL_NONE};
        EGLConfig[] configs=new EGLConfig[1];
        int[] count=new int[1];
        if(!eglChooseConfig(display,spec,0,configs,0,1,count,0)||count[0]==0) throw new IllegalStateException("EGL config");
        context=eglCreateContext(display,configs[0],EGL_NO_CONTEXT,new int[]{EGL_CONTEXT_CLIENT_VERSION,2,EGL_NONE},0);
        window=eglCreateWindowSurface(display,configs[0],surface,new int[]{EGL_NONE},0);
        if(!eglMakeCurrent(display,window,window,context)) throw new IllegalStateException("EGL current "+eglGetError());
    }

    private void release() {
        render.removeCallbacks(frame);
        scene=null;
        if(display==EGL_NO_DISPLAY) return;
        eglMakeCurrent(display,EGL_NO_SURFACE,EGL_NO_SURFACE,EGL_NO_CONTEXT);
        if(window!=EGL_NO_SURFACE) eglDestroySurface(display,window);
        if(context!=EGL_NO_CONTEXT) eglDestroyContext(display,context);
        eglTerminate(display);
        eglReleaseThread();
        display=EGL_NO_DISPLAY;
        window=EGL_NO_SURFACE;
        context=EGL_NO_CONTEXT;
    }
}
