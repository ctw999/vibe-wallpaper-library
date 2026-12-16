package noel.tree;

import android.app.WallpaperManager;
import android.app.WallpaperInfo;
import android.content.Intent;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.*;
import android.widget.*;
import static android.view.ViewGroup.LayoutParams.*;

public final class MainActivity extends Studio {
    private enum Design {
        TREE(R.string.tree,R.drawable.tree,"翡翠流光  ·  照片互动",TreeWallpaper.class),
        NIGHT(R.string.night,R.drawable.night,"红金彩带  ·  持续烟花",NightWallpaper.class);
        final int title,cover;
        final String description;
        final Class<?> service;
        Design(int title,int cover,String description,Class<?> service){
            this.title=title;this.cover=cover;this.description=description;this.service=service;
        }
    }
    private boolean likedOnly;
    private String applied;
    private LinearLayout page,grid,tabs;
    private int side,columns,space;
    private boolean liked(Design d){return prefs.getBoolean("liked."+d.name(),false);}

    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        likedOnly=state!=null&&state.getBoolean("likedOnly");
        ScrollView scroll=new ScrollView(this);
        scroll.setVerticalScrollBarEnabled(false);
        GradientDrawable bg=new GradientDrawable();
        bg.setGradientType(GradientDrawable.RADIAL_GRADIENT);
        bg.setGradientCenter(.66f,0f);
        bg.setGradientRadius(dp(760));
        bg.setColors(new int[]{0xff201d39,0xff111220,0xff0b0d16});
        scroll.setBackground(bg);
        page=line(true);
        scroll.addView(page,new ScrollView.LayoutParams(MATCH_PARENT,WRAP_CONTENT,Gravity.CENTER_HORIZONTAL));
        scroll.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->{
            if(r-l!=or-ol||b-t!=ob-ot)layoutGallery(r-l,b-t);
        });
        setContentView(scroll);
    }

    @Override protected void onSaveInstanceState(Bundle state){
        state.putBoolean("likedOnly",likedOnly);
        super.onSaveInstanceState(state);
    }

    @Override protected void onResume(){
        super.onResume();
        String now="";
        try{
            WallpaperInfo wallpaper=WallpaperManager.getInstance(this).getWallpaperInfo();
            if(wallpaper!=null)now=wallpaper.getServiceName();
        }catch(SecurityException ignored){}
        if(!now.equals(applied)){
            applied=now;
            if(grid!=null)refresh();
        }
    }

    private void layoutGallery(int w,int h){
        if(w<=0||h<=0)return;
        page.removeAllViews();
        boolean wide=w>=dp(660);
        columns=w>=dp(560)?2:1;
        space=dp(wide?24:16);
        int available=w-dp(wide?80:36);
        side=Math.min((available-(columns-1)*space)/columns,
                Math.min(dp(640),Math.max(dp(300),h-dp(202))));
        int contentWidth=side*columns+space*(columns-1);
        int pad=(w-contentWidth)/2;
        page.setPadding(pad,dp(wide?30:18),pad,dp(30));
        LinearLayout head=line(false);
        ImageView mark=new ImageView(this);
        mark.setImageResource(R.drawable.appmark);
        head.addView(mark,dp(48),dp(48));
        gap(head,12);
        head.addView(text(getString(R.string.app),wide?28:23,INK,true));
        stretch(head);
        View settings=wide?button("壁纸设置",R.drawable.ic_tune,false):round(R.drawable.ic_tune,"壁纸设置",46,22);
        settings.setOnClickListener(v->settings(false,()->{}));
        head.addView(settings,wide?WRAP_CONTENT:dp(46),dp(46));
        page.addView(head,MATCH_PARENT,dp(52));
        gap(page,wide?20:10);
        tabs=line(false);
        page.addView(tabs,MATCH_PARENT,dp(52));
        View rule=new View(this);
        rule.setBackgroundColor(0x1cffffff);
        page.addView(rule,MATCH_PARENT,dp(1));
        gap(page,wide?22:16);
        grid=line(true);
        page.addView(grid,MATCH_PARENT,WRAP_CONTENT);
        refresh();
    }

    private void refresh(){
        grid.removeAllViews();
        updateTabs();
        int i=0;
        LinearLayout row=null;
        for(Design d:Design.values()){
            if(likedOnly&&!liked(d))continue;
            if(i%columns==0){
                if(i!=0)grid.addView(new Space(this),space,space);
                row=line(false);
                grid.addView(row,MATCH_PARENT,side);
            }else row.addView(new Space(this),space,space);
            row.addView(tile(d),side,side);
            i++;
        }
        if(i==0){
            LinearLayout empty=line(true);
            empty.setGravity(Gravity.CENTER);
            ImageView heart=new ImageView(this);
            heart.setImageDrawable(icon(R.drawable.ic_heart,TINT,36));
            empty.addView(heart,dp(36),dp(36));
            gap(empty,16);
            empty.addView(text("还没有收藏的壁纸",18,INK,true));
            gap(empty,6);
            empty.addView(text("点按封面上的爱心即可收藏",14,MUTED,false));
            gap(empty,24);
            TextView all=button("浏览全部壁纸",R.drawable.ic_grid,false);
            all.setOnClickListener(v->{likedOnly=false;refresh();});
            empty.addView(all,WRAP_CONTENT,dp(46));
            grid.addView(empty,MATCH_PARENT,Math.min(side,dp(350)));
        }
    }

    private void updateTabs(){
        tabs.removeAllViews();
        int likedCount=0;
        for(Design d:Design.values())if(liked(d))likedCount++;
        tab("全部壁纸",false,Design.values().length);
        gap(tabs,24);
        tab("我的收藏",true,likedCount);
    }

    private void tab(String label,boolean favorites,int n){
        boolean active=likedOnly==favorites;
        FrameLayout tab=new FrameLayout(this);
        LinearLayout inner=line(false);
        inner.addView(text(label,16,active?INK:MUTED,active));
        gap(inner,8);
        TextView total=text(String.valueOf(n),12,active?TINT:MUTED,true);
        total.setGravity(Gravity.CENTER);
        total.setBackground(box(active?0x32aa99ff:0x13ffffff,0,10));
        inner.addView(total,dp(23),dp(20));
        tab.addView(inner,WRAP_CONTENT,MATCH_PARENT);
        tab.setFocusable(true);
        tab.setSelected(active);
        tab.setOnClickListener(v->{if(likedOnly!=favorites){likedOnly=favorites;refresh();}});
        if(active){
            View line=new View(this);
            line.setBackground(box(TINT,0,2));
            tab.addView(line,new FrameLayout.LayoutParams(dp(32),dp(3),Gravity.BOTTOM|Gravity.CENTER_HORIZONTAL));
        }
        tabs.addView(tab,WRAP_CONTENT,MATCH_PARENT);
    }

    private FrameLayout tile(Design d){
        FrameLayout tile=new FrameLayout(this);
        boolean small=side<dp(335);
        int pad=dp(small?14:22);
        tile.setBackground(box(0xff171924,0,23));
        tile.setClipToOutline(true);
        tile.setForeground(press(0,0x2cffffff,23));
        tile.setFocusable(true);
        tile.setContentDescription("预览"+getString(d.title));
        tile.setOnClickListener(v->startActivity(new Intent(this,PreviewActivity.class)
            .putExtra("night",d==Design.NIGHT)));
        ImageView cover=new ImageView(this);
        cover.setImageResource(d.cover);
        cover.setScaleType(ImageView.ScaleType.CENTER_CROP);
        tile.addView(cover,MATCH_PARENT,MATCH_PARENT);
        View fade=new View(this);
        fade.setBackground(new GradientDrawable(GradientDrawable.Orientation.BOTTOM_TOP,
            new int[]{0xef070914,0xa0080912,0x00070914}));
        tile.addView(fade,new FrameLayout.LayoutParams(MATCH_PARENT,Math.min(dp(162),side/3),Gravity.BOTTOM));
        int size=small?40:46;
        ImageButton heart=round(R.drawable.ic_heart,"收藏",size,small?20:22);
        updateHeart(heart,d);
        heart.setOnClickListener(v->{
            prefs.edit().putBoolean("liked."+d.name(),!liked(d)).apply();
            if(likedOnly)refresh();
            else{
                updateHeart(heart,d);
                updateTabs();
            }
        });
        FrameLayout.LayoutParams top=new FrameLayout.LayoutParams(dp(size),dp(size),Gravity.END|Gravity.TOP);
        top.topMargin=top.rightMargin=dp(small?12:16);
        tile.addView(heart,top);
        if(d.service.getName().equals(applied)){
            TextView used=text("使用中",13,DARK,true);
            used.setGravity(Gravity.CENTER);
            used.setPadding(dp(12),0,dp(12),0);
            used.setCompoundDrawables(icon(R.drawable.ic_check,DARK,16),null,null,null);
            used.setCompoundDrawablePadding(dp(4));
            used.setBackground(box(TINT,0,18));
            FrameLayout.LayoutParams badge=new FrameLayout.LayoutParams(WRAP_CONTENT,dp(32),Gravity.START|Gravity.TOP);
            badge.topMargin=badge.leftMargin=dp(small?15:20);
            tile.addView(used,badge);
        }
        LinearLayout footer=line(false);
        footer.setPadding(pad,0,pad,pad);
        LinearLayout info=line(true);
        info.addView(text(getString(d.title),small?18:23,INK,true));
        gap(info,5);
        info.addView(text(d.description,small?12:14,0xffc2c4d7,false));
        footer.addView(info,new LinearLayout.LayoutParams(0,WRAP_CONTENT,1));
        ImageView play=new ImageView(this);
        play.setBackground(box(0x20ffffff,0x55ffffff,26));
        play.setImageResource(R.drawable.ic_play);
        int p=dp(small?10:12);
        play.setPadding(p,p,p,p);
        footer.addView(play,dp(size),dp(size));
        tile.addView(footer,new FrameLayout.LayoutParams(MATCH_PARENT,WRAP_CONTENT,Gravity.BOTTOM));
        return tile;
    }
    private void updateHeart(ImageButton heart,Design d){
        boolean on=liked(d);
        heart.setImageResource(on?R.drawable.ic_liked:R.drawable.ic_heart);
        heart.setColorFilter(on?0xffff8faf:INK);
        heart.setContentDescription((on?"取消收藏":"收藏")+getString(d.title));
    }
}
