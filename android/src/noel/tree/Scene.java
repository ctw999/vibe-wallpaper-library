package noel.tree;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.opengl.GLUtils;
import android.opengl.Matrix;
import java.io.*;
import java.nio.*;
import java.util.ArrayList;
import static android.opengl.GLES20.*;

final class Scene extends Artwork {
    private final float[] projection=new float[16], model=new float[16], mvp=new float[16];
    private final FloatBuffer quad=floats(new float[]{0,0,1,0,0,1,1,1});
    private final ArrayList<Integer> photos=new ArrayList<>();
    private String album="";
    private final int sky,star,title,images;
    private final Mesh snow,ground,tree,ribbon,silk;
    private float aspect,scaleX,scaleY,pixels,time,angle,spread;
    boolean open;

    Scene(Context context) throws IOException {
        super(context);
        sky=texture("sky.jpg");
        star=texture("star.png");
        title=texture("title.png");
        images=program("attribute vec2 uv; uniform vec4 box; uniform float tilt; varying vec2 coord;"+
            "void main(){vec2 d=(uv-.5)*box.zw; float c=cos(tilt),s=sin(tilt);"+
            "gl_Position=vec4((box.xy+mat2(c,s,-s,c)*d)*vec2(1.,1.),0.,1.);coord=vec2(uv.x,1.-uv.y);}",
            "precision mediump float; uniform sampler2D tex; uniform float alpha; uniform float border; varying vec2 coord;"+
            "void main(){vec2 edges=min(coord,1.-coord);gl_FragColor=alpha*(min(edges.x,edges.y)<border?vec4(1.,.9,.68,1.):texture2D(tex,coord));}");
        snow=new Mesh("snowfall",false);
        ground=new Mesh("floorDust",false);
        tree=new Mesh("branches",false);
        ribbon=new Mesh("garland",false);
        silk=new Mesh("silk",true);
        glEnable(GL_BLEND);
        glClearColor(.005f,.03f,.04f,1);
    }

    void resize(int w,int h) {
        glViewport(0,0,w,h);
        aspect=(float)w/h;
        scaleX=Math.min(1,aspect*1.68f);
        scaleY=aspect<.58f?.94f:1;
        pixels=h*.1f;
        Matrix.orthoM(projection,0,-5*aspect,5*aspect,-5,5,-25,25);
    }

    void refreshPhotos() {
        String key=Album.current(app);
        if(album.equals(key)) return;
        for(int texture:photos) glDeleteTextures(1,new int[]{texture},0);
        photos.clear();
        if(!key.isEmpty()) for(String file:key.split(",")) {
            Bitmap image=BitmapFactory.decodeFile(app.getFileStreamPath(file).getPath());
            if(image!=null) photos.add(texture(image));
        }
        album=key;
    }

    void tap(float x,float y) {
        if(open || (Math.abs(x-.5f)<Math.min(.46f,.27f/aspect) && y>.15f && y<.86f)) open=!open;
    }

    void drag(float radians) {angle+=radians;}

    void draw(float dt) {
        time+=dt;
        angle+=dt*.16f;
        spread=Math.min(1,Math.max(0,spread+(open?1:-1)*dt*.67f));
        float f=spread*spread*(3-2*spread);
        glClear(GL_COLOR_BUFFER_BIT);
        beginImages();
        image(sky,0,0,Math.max(20,10*aspect),10,1,0,false);
        glBlendFuncSeparate(GL_ONE,GL_ONE,GL_ZERO,GL_ONE);
        snow.draw(0,false);
        ground.draw(time*.06f,true);
        tree.draw(angle,false);
        ribbon.draw(angle+time*.087f,false);
        silk.draw(angle+time*.087f,false);
        beginImages();
        float side=(2.18f+.065f*(float)Math.sin(time*2.3f))*(1-f);
        image(star,0,2.78f*scaleY,side,side,1-f,0,false);
        float width=Math.min(8.4f,aspect*9);
        if(greeting) image(title,0,3.84f,width,width*240/1800,1,0,false);
        drawPhotos(f);
    }

    private void drawPhotos(float f) {
        int count=photos.size();
        if(count==0) return;
        int cols=Math.min(count,Math.min(aspect<1?3:4,(int)Math.ceil(Math.sqrt(count*aspect))));
        int rows=(count+cols-1)/cols;
        float side=Math.min(2.6f, Math.min(7.6f*aspect/cols,5.6f/rows));
        for(int i=0;i<count;i++) {
            float level=.33f+((i*7+3)%12)*.05f;
            double a=angle-i*2.4;
            float alpha=f+(1-f)*Math.max(0,Math.min(1,((float)Math.cos(a)+.15f)*3));
            float x=(float)Math.sin(a)*level*2.24f*scaleX, y=(2.52f-5.13f*level)*scaleY;
            int row=i/cols, inRow=Math.min(cols,count-row*cols);
            float gx=(i%cols-(inRow-1)*.5f)*side*1.1f;
            float gy=((rows-1)*.5f-row)*side*1.13f+.06f*(float)Math.sin(time+i*4);
            float size=.86f*scaleX*(1-f)+side*f;
            image(photos.get(i),x+(gx-x)*f,y+(gy-y)*f,size,size,alpha,.06f*(float)Math.cos(i*4),true);
        }
    }

    private void beginImages() {
        glBlendFunc(GL_ONE,GL_ONE_MINUS_SRC_ALPHA);
        glUseProgram(images);
        glBindBuffer(GL_ARRAY_BUFFER,0);
        glEnableVertexAttribArray(0);
        glVertexAttribPointer(0,2,GL_FLOAT,false,0,quad);
    }

    private void image(int texture,float x,float y,float w,float h,float alpha,float tilt,boolean framed) {
        if(alpha<=0) return;
        glBindTexture(GL_TEXTURE_2D,texture);
        glUniform4f(glGetUniformLocation(images,"box"),x/(5*aspect),y/5,w/(5*aspect),h/5);
        glUniform1f(glGetUniformLocation(images,"alpha"),alpha);
        glUniform1f(glGetUniformLocation(images,"tilt"),tilt);
        glUniform1f(glGetUniformLocation(images,"border"),framed?.029f:0);
        glDrawArrays(GL_TRIANGLE_STRIP,0,4);
    }

    private final class Mesh {
        final int shader, buffer, count;
        final boolean strip;
        final int world,transform,clock,unit,explode;
        Mesh(String name,boolean filament) throws IOException {
            strip=filament;
            shader=program(source(name+".vert"),source(strip?"silk.frag":"points.frag"));
            world=glGetUniformLocation(shader,"modelMatrix");
            transform=glGetUniformLocation(shader,"mvp");
            clock=glGetUniformLocation(shader,"uTime");
            unit=glGetUniformLocation(shader,"uPixels");
            explode=glGetUniformLocation(shader,"uSpread");
            int[] id=new int[1];
            glGenBuffers(1,id,0);
            buffer=id[0];
            glBindBuffer(GL_ARRAY_BUFFER,buffer);
            if(strip) {
                FloatBuffer data=direct(901*16).asFloatBuffer();
                for(int i=0;i<=900;i++) for(int j=0;j<=1;j++) data.put(i/900f).put(j);
                data.rewind();
                count=1802;
                glBufferData(GL_ARRAY_BUFFER,count*8,data,GL_STATIC_DRAW);
            } else {
                byte[] bytes=read(name+".bin");
                ByteBuffer data=direct(bytes.length);
                data.put(bytes).rewind();
                count=bytes.length/52;
                glBufferData(GL_ARRAY_BUFFER,bytes.length,data,GL_STATIC_DRAW);
            }
        }

        void draw(float rotation,boolean floor) {
            Matrix.setIdentityM(model,0);
            if(this!=snow) Matrix.scaleM(model,0,scaleX,scaleY,1);
            if(floor) Matrix.rotateM(model,0,7.16f,1,0,0);
            Matrix.rotateM(model,0,rotation*57.29578f,0,1,0);
            Matrix.multiplyMM(mvp,0,projection,0,model,0);
            glUseProgram(shader);
            glUniformMatrix4fv(world,1,false,model,0);
            glUniformMatrix4fv(transform,1,false,mvp,0);
            glUniform1f(clock,time);
            glUniform1f(unit,pixels);
            glUniform1f(explode,spread);
            glBindBuffer(GL_ARRAY_BUFFER,buffer);
            glVertexAttribPointer(0,strip?2:3,GL_FLOAT,false,strip?8:52,0);
            if(!strip) {
                for(int i=1;i<=3;i++) glEnableVertexAttribArray(i);
                glVertexAttribPointer(1,3,GL_FLOAT,false,52,12);
                glVertexAttribPointer(2,4,GL_FLOAT,false,52,24);
                glVertexAttribPointer(3,3,GL_FLOAT,false,52,40);
            }
            glDrawArrays(strip?GL_TRIANGLE_STRIP:GL_POINTS,0,count);
            if(!strip) for(int i=1;i<=3;i++) glDisableVertexAttribArray(i);
        }
    }
}
