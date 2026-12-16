package noel.tree;

import android.service.wallpaper.WallpaperService;
import android.view.MotionEvent;
import android.view.SurfaceHolder;

public class TreeWallpaper extends WallpaperService {
    boolean night(){return false;}
    @Override public Engine onCreateEngine() {return new TreeEngine();}

    private final class TreeEngine extends Engine {
        private Player player;
        @Override public void onCreate(SurfaceHolder holder) {
            super.onCreate(holder);
            player=new Player(TreeWallpaper.this, night(), !isPreview());
            setTouchEventsEnabled(true);
            setOffsetNotificationsEnabled(false);
        }
        @Override public void onSurfaceChanged(SurfaceHolder holder,int format,int w,int h) {
            super.onSurfaceChanged(holder,format,w,h);
            player.surface(holder.getSurface(),w,h);
        }
        @Override public void onVisibilityChanged(boolean visible) {
            player.visible(visible);
        }
        @Override public void onTouchEvent(MotionEvent event) {
            if(getSharedPreferences("noel",0).getBoolean("touch",true)) player.touch(event);
        }
        @Override public void onSurfaceDestroyed(SurfaceHolder holder) {
            player.detach();
            super.onSurfaceDestroyed(holder);
        }
        @Override public void onDestroy() {
            player.close();
            super.onDestroy();
        }
    }
}
