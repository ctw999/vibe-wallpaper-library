package noel.tree;

import android.app.*;
import android.content.*;
import android.content.res.ColorStateList;
import android.graphics.*;
import android.graphics.drawable.*;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.*;
import android.widget.*;
import static android.view.ViewGroup.LayoutParams.*;

abstract class Studio extends Activity {
    static final int INK=0xfff7f7ff, MUTED=0xffa7a9bf, TINT=0xffbfb3ff, DARK=0xff18142c;
    SharedPreferences prefs;

    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        prefs=getSharedPreferences("noel",MODE_PRIVATE);
    }

    int dp(float n){return Math.round(n*getResources().getDisplayMetrics().density);}
    LinearLayout line(boolean vertical){
        LinearLayout l=new LinearLayout(this);
        l.setOrientation(vertical?LinearLayout.VERTICAL:LinearLayout.HORIZONTAL);
        l.setGravity(Gravity.CENTER_VERTICAL);
        return l;
    }
    void gap(LinearLayout parent,int size){parent.addView(new Space(this),dp(size),dp(size));}
    void stretch(LinearLayout parent){parent.addView(new Space(this),new LinearLayout.LayoutParams(0,0,1));}
    GradientDrawable box(int color,int border,int radius){
        GradientDrawable d=new GradientDrawable();
        d.setCornerRadius(dp(radius));
        d.setColor(color);
        if(border!=0)d.setStroke(dp(1),border);
        return d;
    }
    RippleDrawable press(int color,int border,int radius){
        return new RippleDrawable(ColorStateList.valueOf(0x26ffffff),box(color,border,radius),box(-1,0,radius));
    }
    Drawable icon(int resource,int color,int size){
        Drawable d=getDrawable(resource).mutate();
        d.setTint(color);
        d.setBounds(0,0,dp(size),dp(size));
        return d;
    }
    TextView text(String label,int size,int color,boolean bold){
        TextView t=new TextView(this);
        t.setText(label);
        t.setTextSize(size);
        t.setTextColor(color);
        t.setSingleLine();
        t.setEllipsize(TextUtils.TruncateAt.END);
        t.setGravity(Gravity.CENTER_VERTICAL);
        t.setIncludeFontPadding(false);
        if(bold)t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }
    TextView button(String label,int resource,boolean primary){
        int fg=primary?DARK:INK;
        TextView b=text(label,15,fg,primary);
        b.setPadding(dp(19),0,dp(19),0);
        b.setGravity(Gravity.CENTER);
        b.setBackground(press(primary?TINT:0xff232536,primary?0:0x1affffff,26));
        if(resource!=0){
            b.setCompoundDrawables(icon(resource,fg,19),null,null,null);
            b.setCompoundDrawablePadding(dp(8));
        }
        b.setFocusable(true);
        return b;
    }
    ImageButton round(int res,String label,int size,int glyph){
        ImageButton b=new ImageButton(this);
        b.setBackground(press(0x99171928,0x26ffffff,32));
        b.setImageResource(res);
        int p=dp((size-glyph)/2f);
        b.setPadding(p,p,p,p);
        b.setScaleType(ImageView.ScaleType.FIT_CENTER);
        b.setContentDescription(label);
        return b;
    }

    // Preferences are shared with the wallpaper engines. They re-read them when visible.
    void settings(boolean night, Runnable changed){
        Dialog dialog=new Dialog(this);
        ScrollView scroll=new ScrollView(this);
        scroll.setBackground(box(0xff191b2a,0x23ffffff,28));
        LinearLayout form=line(true);
        form.setPadding(dp(24),dp(20),dp(24),dp(22));
        scroll.addView(form,MATCH_PARENT,WRAP_CONTENT);
        LinearLayout top=line(false);
        top.addView(text(night?"极光焰夜设置":"壁纸设置",22,INK,true));
        stretch(top);
        ImageButton close=round(R.drawable.ic_close,"关闭",40,20);
        close.setOnClickListener(v->dialog.dismiss());
        top.addView(close,dp(40),dp(40));
        form.addView(top,MATCH_PARENT,WRAP_CONTENT);
        if(night){
            choice(form,"烟花密度","density",new int[]{0,1,2},new String[]{"舒缓","标准","密集"},1,changed);
            toggle(form,"播放开场动画","opening",changed);
            gap(form,6);
            View rule=new View(this);
            rule.setBackgroundColor(0x20ffffff);
            form.addView(rule,MATCH_PARENT,dp(1));
        }
        choice(form,"通用帧率上限","fps",new int[]{20,30,60},new String[]{"20 帧","30 帧","60 帧"},30,changed);
        toggle(form,"显示圣诞祝福","greeting",changed);
        toggle(form,"桌面触控互动","touch",changed);
        gap(form,12);
        TextView done=button("完成",0,true);
        done.setOnClickListener(v->dialog.dismiss());
        form.addView(done,MATCH_PARENT,dp(48));
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE);
        dialog.setContentView(scroll);
        dialog.getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
        dialog.getWindow().setDimAmount(.58f);
        dialog.show();
        int width=getResources().getDisplayMetrics().widthPixels;
        dialog.getWindow().setLayout(Math.min(dp(418),width-dp(32)),WRAP_CONTENT);
    }
    private void toggle(LinearLayout form,String label,String key,Runnable changed){
        Switch sw=new Switch(this);
        sw.setText(label);
        sw.setTextSize(16);
        sw.setTextColor(INK);
        sw.setChecked(prefs.getBoolean(key,true));
        sw.setOnCheckedChangeListener((v,value)->{
            prefs.edit().putBoolean(key,value).apply();
            changed.run();
        });
        form.addView(sw,MATCH_PARENT,dp(52));
    }
    private void choice(LinearLayout form,String title,String key,int[] values,String[] labels,int fallback,Runnable changed){
        gap(form,16);
        form.addView(text(title,14,MUTED,false));
        gap(form,10);
        LinearLayout group=line(false);
        group.setBackground(box(0xff10111d,0,15));
        group.setPadding(dp(4),dp(4),dp(4),dp(4));
        Runnable select=()->{
            int chosen=prefs.getInt(key,fallback);
            for(int i=0;i<group.getChildCount();i++){
                TextView b=(TextView)group.getChildAt(i);
                boolean active=chosen==values[i];
                b.setSelected(active);
                b.setTextColor(active?DARK:MUTED);
                b.setBackground(press(active?TINT:0,0,12));
            }
        };
        for(int i=0;i<values.length;i++){
            int value=values[i];
            TextView b=text(labels[i],15,INK,true);
            b.setGravity(Gravity.CENTER);
            b.setFocusable(true);
            b.setOnClickListener(v->{
                prefs.edit().putInt(key,value).apply();
                select.run();
                changed.run();
            });
            group.addView(b,new LinearLayout.LayoutParams(0,dp(40),1));
        }
        select.run();
        form.addView(group,MATCH_PARENT,WRAP_CONTENT);
        gap(form,8);
    }
}
