package noel.tree;

import android.content.Context;
import android.graphics.*;
import android.net.Uri;
import android.text.TextUtils;
import android.util.Size;
import java.io.*;
import java.util.*;

final class Album {
    static String current(Context app) {
        return app.getSharedPreferences("noel",0).getString("album","");
    }

    // Keep only small private copies. The original URI grant can expire immediately.
    static synchronized int replace(Context app,List<Uri> selection) {
        List<String> files=new ArrayList<>();
        for(Uri uri:selection) {
            if(files.size()>=12) break;
            String file="photo-"+UUID.randomUUID()+".jpg";
            try {
                ImageDecoder.Source src=ImageDecoder.createSource(app.getContentResolver(),uri);
                Bitmap image=ImageDecoder.decodeBitmap(src,(decoder,info,source)->{
                    Size size=info.getSize();
                    int w=size.getWidth(), h=size.getHeight();
                    float factor=Math.min(1,Math.min(512f/Math.min(w,h),2048f/Math.max(w,h)));
                    w=Math.max(1,Math.round(w*factor));
                    h=Math.max(1,Math.round(h*factor));
                    int side=Math.min(w,h), x=(w-side)/2, y=(h-side)/2;
                    decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                    decoder.setTargetSize(w,h);
                    decoder.setCrop(new Rect(x,y,x+side,y+side));
                });
                try(FileOutputStream out=app.openFileOutput(file,0)){
                    if(!image.compress(Bitmap.CompressFormat.JPEG,91,out)) throw new IOException();
                } finally {image.recycle();}
                files.add(file);
            } catch(IOException|RuntimeException error) {app.deleteFile(file);}
        }
        if(!selection.isEmpty() && files.isEmpty()) return -1;
        String old=current(app);
        app.getSharedPreferences("noel",0).edit().putString("album",TextUtils.join(",",files)).apply();
        if(!old.isEmpty()) for(String file:old.split(",")) app.deleteFile(file);
        return files.size();
    }
}
