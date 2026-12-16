package noel.tree;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.opengl.GLUtils;

import java.io.*;
import java.nio.*;

import static android.opengl.GLES20.*;

abstract class Artwork {
    final Context app;
    boolean greeting=true;
    Artwork(Context app) {this.app=app;}
    abstract void resize(int w,int h);
    abstract void draw(float dt);
    abstract void tap(float x,float y);
    void drag(float radians) {}
    void refreshPhotos() {}
    void settings(android.content.SharedPreferences prefs) {
        greeting=prefs.getBoolean("greeting",true);
    }

    static int compile(int type,String text) {
        int id=glCreateShader(type);
        glShaderSource(id,text);
        glCompileShader(id);
        int[] result=new int[1];
        glGetShaderiv(id,GL_COMPILE_STATUS,result,0);
        if(result[0]==0) throw new IllegalStateException(glGetShaderInfoLog(id));
        return id;
    }

    static int program(String vertex,String fragment) {
        int p=glCreateProgram();
        int v=compile(GL_VERTEX_SHADER,vertex), f=compile(GL_FRAGMENT_SHADER,fragment);
        glAttachShader(p,v);
        glAttachShader(p,f);
        glBindAttribLocation(p,0,"position");
        glBindAttribLocation(p,0,"uv");
        glBindAttribLocation(p,1,"aColor");
        glBindAttribLocation(p,2,"aInfo");
        glBindAttribLocation(p,3,"aTarget");
        glLinkProgram(p);
        int[] status=new int[1];
        glGetProgramiv(p,GL_LINK_STATUS,status,0);
        if(status[0]==0) throw new IllegalStateException(glGetProgramInfoLog(p));
        glDeleteShader(v);
        glDeleteShader(f);
        return p;
    }

    static ByteBuffer direct(int n) {
        return ByteBuffer.allocateDirect(n).order(ByteOrder.nativeOrder());
    }
    static FloatBuffer floats(float[] src) {
        FloatBuffer buf=direct(src.length*4).asFloatBuffer();
        buf.put(src).rewind();
        return buf;
    }
    final int texture(String file) throws IOException {
        try(InputStream in=app.getAssets().open(file)) {return texture(BitmapFactory.decodeStream(in));}
    }
    static int texture(Bitmap bitmap) {
        int[] id=new int[1];
        glGenTextures(1,id,0);
        glBindTexture(GL_TEXTURE_2D,id[0]);
        glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MIN_FILTER,GL_LINEAR);
        glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MAG_FILTER,GL_LINEAR);
        glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_S,GL_CLAMP_TO_EDGE);
        glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_T,GL_CLAMP_TO_EDGE);
        GLUtils.texImage2D(GL_TEXTURE_2D,0,bitmap,0);
        bitmap.recycle();
        return id[0];
    }
    final String source(String name) throws IOException {return new String(read(name),"UTF-8");}
    final byte[] read(String file) throws IOException {
        try(InputStream in=app.getAssets().open(file); ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buf=new byte[32768];
            int n;
            while((n=in.read(buf))!=-1) out.write(buf,0,n);
            return out.toByteArray();
        }
    }
}
