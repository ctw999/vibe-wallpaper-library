package noel.tree;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.widget.*;
import java.util.*;
import static android.view.ViewGroup.LayoutParams.*;

public final class PreviewActivity extends Studio implements SurfaceHolder.Callback {
    private Player player;
    private TextView photos;
    private View controls,back,expand;
    private boolean night,fullscreen;
    private static final int PICK=4;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        night=getIntent().getBooleanExtra("night",false);
        player=new Player(this,night,saved==null);
        LinearLayout root=line(true);
        FrameLayout stage=new FrameLayout(this);
        SurfaceView preview=new SurfaceView(this);
        preview.getHolder().addCallback(this);
        preview.setOnTouchListener((v,event)->{player.touch(event);return true;});
        stage.addView(preview,MATCH_PARENT,MATCH_PARENT);
        root.addView(stage,new LinearLayout.LayoutParams(MATCH_PARENT,0,1));
        back=round(R.drawable.ic_back,"返回画廊",46,22);
        back.setOnClickListener(v->finish());
        expand=round(R.drawable.ic_expand,"全屏预览",46,22);
        expand.setOnClickListener(v->full(true));
        for(View button:new View[]{back,expand}){
            FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(dp(46),dp(46),
                    Gravity.TOP|(button==back?Gravity.START:Gravity.END));
            p.setMargins(dp(16),dp(16),dp(16),0);
            stage.addView(button,p);
        }
        controls=toolbar();
        root.addView(controls,MATCH_PARENT,WRAP_CONTENT);
        setContentView(root);
        if(saved!=null&&saved.getBoolean("full"))full(true);
    }

    private LinearLayout toolbar(){
        int w=getResources().getConfiguration().screenWidthDp;
        boolean narrow=w<680;
        LinearLayout bar=line(narrow);
        bar.setPadding(dp(narrow?14:28),dp(narrow?14:18),dp(narrow?14:28),dp(narrow?14:18));
        LinearLayout info=line(true);
        info.addView(text(getString(night?R.string.night:R.string.tree),narrow?18:21,INK,true));
        gap(info,4);
        info.addView(text(night?"轻触夜空放烟花  ·  左右滑动旋转":"轻触树身散开或聚合  ·  左右滑动旋转",13,MUTED,false));
        if(narrow){
            bar.addView(info,MATCH_PARENT,WRAP_CONTENT);
            gap(bar,12);
        }else bar.addView(info,new LinearLayout.LayoutParams(0,WRAP_CONTENT,1));
        LinearLayout actions=line(false);
        actions.setGravity(Gravity.CENTER);
        View settings=round(R.drawable.ic_tune,"壁纸设置",48,22);
        settings.setOnClickListener(v->settings(night,player::settings));
        actions.addView(settings,dp(48),dp(48));
        gap(actions,10);
        TextView extra;
        if(night){
            extra=button("重播开场",R.drawable.ic_again,false);
            extra.setOnClickListener(v->player.replay());
        }else{
            photos=button(Album.current(this).isEmpty()?"选择照片":"管理照片",R.drawable.ic_photo,false);
            photos.setOnClickListener(v->manage());
            extra=photos;
        }
        TextView apply=button("设为动态壁纸",R.drawable.ic_check,true);
        apply.setOnClickListener(v->applyWallpaper());
        if(w<400){
            extra.setCompoundDrawables(null,null,null,null);
            apply.setCompoundDrawables(null,null,null,null);
            extra.setPadding(0,0,0,0);
            apply.setPadding(0,0,0,0);
        }
        actions.addView(extra,new LinearLayout.LayoutParams(narrow?0:WRAP_CONTENT,dp(48),narrow?1:0));
        gap(actions,10);
        actions.addView(apply,new LinearLayout.LayoutParams(narrow?0:WRAP_CONTENT,dp(48),narrow?1.25f:0));
        bar.addView(actions,narrow?MATCH_PARENT:WRAP_CONTENT,WRAP_CONTENT);
        return bar;
    }

    @Override protected void onSaveInstanceState(Bundle out){
        out.putBoolean("full",fullscreen);
        super.onSaveInstanceState(out);
    }
    private void full(boolean on){
        fullscreen=on;
        for(View v:new View[]{controls,back,expand})v.setVisibility(on?View.GONE:View.VISIBLE);
        getWindow().getDecorView().setSystemUiVisibility(on?
            View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY:0);
        if(on)message("使用系统返回键退出全屏");
    }
    @Override public void onBackPressed(){
        if(fullscreen)full(false);else super.onBackPressed();
    }

    private void applyWallpaper() {
        Intent direct=new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
        direct.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,new ComponentName(this,night?NightWallpaper.class:TreeWallpaper.class));
        for(Intent intent:new Intent[]{direct,new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER),new Intent(Intent.ACTION_SET_WALLPAPER)}) {
            try {startActivity(intent);return;}
            catch(ActivityNotFoundException|SecurityException ignored) {}
        }
        message("请在系统壁纸设置中选择动态壁纸「"+getString(night?R.string.night:R.string.tree)+"」");
    }

    private void manage() {
        if(Album.current(this).isEmpty()) {pick();return;}
        new AlertDialog.Builder(this).setTitle("壁纸照片")
            .setMessage("可选择最多 12 张照片替换当前相册。清空只会移除壁纸中的副本。")
            .setPositiveButton("重新选择",(d,i)->pick())
            .setNeutralButton("清空照片",(d,i)->save(Collections.emptyList()))
            .setNegativeButton("取消",null).show();
    }
    private void pick() {
        Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*")
            .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
        try {startActivityForResult(intent,PICK);}
        catch(ActivityNotFoundException e) {message("此设备没有可用的照片选择器");}
    }
    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        if(request!=PICK || result!=RESULT_OK || data==null) return;
        ArrayList<Uri> list=new ArrayList<>();
        ClipData clip=data.getClipData();
        if(clip!=null) {
            for(int i=0;i<Math.min(12,clip.getItemCount());i++) list.add(clip.getItemAt(i).getUri());
        } else if(data.getData()!=null) list.add(data.getData());
        if(!list.isEmpty()) save(list);
    }
    private void save(List<Uri> images) {
        photos.setEnabled(false);
        new Thread(()->{
            int count=Album.replace(getApplicationContext(),images);
            runOnUiThread(()->{
                if(isDestroyed()) return;
                photos.setEnabled(true);
                photos.setText(Album.current(this).isEmpty()?"选择照片":"管理照片");
                player.photos();
                message(count<0?"读取失败，请重新选择":count==0?"已清空壁纸照片":"已添加 "+count+" 张，轻触树身展开");
            });
        },"NoelAlbum").start();
    }
    private void message(String text){Toast.makeText(this,text,Toast.LENGTH_SHORT).show();}
    @Override protected void onResume(){super.onResume();player.visible(true);}
    @Override protected void onPause(){player.visible(false);super.onPause();}
    @Override protected void onDestroy(){player.close();super.onDestroy();}
    @Override public void surfaceCreated(SurfaceHolder holder){}
    @Override public void surfaceChanged(SurfaceHolder holder,int format,int w,int h){player.surface(holder.getSurface(),w,h);}
    @Override public void surfaceDestroyed(SurfaceHolder holder){player.detach();}
}
