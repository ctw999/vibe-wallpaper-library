package noel.tree;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.IOException;
import java.nio.*;
import java.util.Random;
import static android.opengl.GLES20.*;

// Aurora, a rotating jewelled tree and independent firework flights, all in GL.
final class Night extends Artwork {
    private final int sky,fir,ribbon,sparks,trail,flare,script,lettering,dust;
    private final Mesh tree,baubles,band,burst,tail,grains;
    private final FloatBuffer quad=floats(new float[]{0,0,1,0,0,1,1,1});
    private final Random random=new Random();
    private static final int[] HUE={0xffb954,0xff6b86,0x92c6ff,0x5ef1db,0xff9252,0xd9a0ff};
    private static final int[] LIGHT={0xfff0b1,0xffdb89,0xfffaff,0xffb795,0xff5a68,0xaccbff};
    private static final int[] COMETS={0xff2950,0xffb533,0xbfdfff};
    private final Flight[] flights=new Flight[14];
    private int slot,side=1,previousColor=-1;
    private float aspect,pixels,t,angle,arrival,pace=1.04f;
    private float intro;
    boolean wallpaper;
    private static final class Flight {
        float x,y,radius,age=10;
        int color,style;
    }

    Night(Context context,boolean showOpening) throws IOException {
        super(context);
        sky=shaders("sky","sky");
        fir=shaders("fir","fir");
        ribbon=shaders("ribbon","ribbon");
        sparks=shaders("sparks","sparks");
        trail=shaders("trail","sparks");
        flare=shaders("flare","flare");
        dust=shaders("dust","dust");
        float[] seeds=new float[38400*2];
        Random grainRandom=new Random(86);
        for(int i=0;i<seeds.length;i+=4){
            seeds[i]=i/2;
            seeds[i+2]=i/2+1;
            seeds[i+1]=seeds[i+3]=grainRandom.nextFloat();
        }
        grains=new Mesh(floats(seeds));
        tree=new Mesh("fir",10);
        baubles=new Mesh("ornaments",10);
        burst=new Mesh("sparks",7);
        float[] uv=new float[901*4];
        for(int i=0;i<=900;i++) {
            uv[i*4]=uv[i*4+2]=i/900f;
            uv[i*4+3]=1;
        }
        band=new Mesh(floats(uv));
        float[] seq=new float[4096];
        for(int i=0;i<2048;i++){
            seq[2*i]=i/2047f;
            seq[2*i+1]=random.nextFloat();
        }
        tail=new Mesh(floats(seq));
        script=program("attribute vec2 uv;uniform vec4 box; varying vec2 coord;"+
            "void main(){gl_Position=vec4(box.xy+(uv-.5)*box.zw,0.,1.);coord=vec2(uv.x,1.-uv.y);}",
            "precision mediump float;uniform sampler2D tex; uniform float amount; varying vec2 coord;"+
            "void main(){vec4 c=texture2D(tex,coord);float x=abs(coord.x-.5);"+
            "gl_FragColor=c*(1.-smoothstep(.309,.326,x))*(1.-smoothstep(amount,amount+.05,coord.x));}");
        lettering=texture("title.png");
        for(int i=0;i<flights.length;i++) flights[i]=new Flight();
        glEnable(GL_BLEND);
        if(showOpening) replay(); else skip();
    }

    void settings(SharedPreferences prefs){
        super.settings(prefs);
        int speed=prefs.getInt("density",1);
        pace=speed==0?1.42f:speed==2?.69f:1.04f;
    }
    void replay(){
        intro=0;
        arrival=11.78f;
        for(Flight f:flights) f.age=10;
    }
    void skip(){
        intro=15;
        arrival=-1.96f;
    }
    void resize(int w,int h){
        aspect=(float)w/h;
        pixels=h*.1f;
        glViewport(0,0,w,h);
    }

    void tap(float x,float y){
        if(intro<12.78f){skip();return;}
        launch((x*2-1),Math.max(-3.3f,Math.min(4.45f,5-y*10)),.65f+random.nextFloat()*.28f,-.24f);
    }
    void drag(float radians){angle+=radians;}

    // Reuse a bounded set of slots. Keep the event clock independent of the intro and frame rate.
    private void launch(float x,float y,float radius,float age){
        Flight f=flights[slot];
        slot=(slot+1)%flights.length;
        f.age=age;
        f.x=x;
        f.y=y;
        f.radius=radius;
        f.style=random.nextInt(6);
        f.color=(previousColor+1+random.nextInt(HUE.length-1))%HUE.length;
        previousColor=f.color;
    }
    private void advance(float dt){
        t=(t+dt)%3600;
        intro=Math.min(15,intro+dt);
        angle=(angle+.145f*dt)%6.2831853f;
        for(Flight f:flights) if(f.age<3) f.age+=dt;
        arrival-=dt;
        while(arrival<=0){
            side=-side;
            float x=side*(.53f+.19f*random.nextFloat());
            float y=(aspect<1?1.84f:1.05f)+random.nextFloat()*1.86f;
            launch(x,y,.79f+.29f*random.nextFloat(),-1-arrival);
            if(random.nextFloat()<.31f)
                launch(side*.805f,y-1.7f,.47f,-1.35f-arrival);
            arrival+=pace*(.85f+.27f*random.nextFloat());
        }
    }
    @Override void draw(float dt){
        advance(dt);
        float reveal=clamp((intro-8.48f)/2.43f);
        glDisable(GL_BLEND);
        useQuad(sky);
        scalar(sky,"reveal",reveal);
        scalar(sky,"intro",intro);
        drawQuad();
        glEnable(GL_BLEND);
        additive();
        for(Flight f:flights) if(f.age<2.7f) firework(f);

        // Leave room for the launcher dock without shrinking the sky or the fireworks.
        float fit=wallpaper&&greeting?.90f:1;
        use(fir);
        scalar(fir,"fit",fit);
        scalar(fir,"angle",angle);
        scalar(fir,"reveal",reveal);
        tree.points();
        if(intro>8.48f){
            glBlendFuncSeparate(GL_SRC_ALPHA,GL_ONE_MINUS_SRC_ALPHA,GL_ZERO,GL_ONE);
            baubles.points();
        }
        if(intro>10.46f){
            glBlendFunc(GL_ONE,GL_ONE_MINUS_SRC_ALPHA);
            use(ribbon);
            scalar(ribbon,"angle",angle);
            scalar(ribbon,"fit",fit);
            scalar(ribbon,"unwind",clamp((intro-10.46f)/2.06f)*1.08f);
            band.plane();
            additive();
            glow(0,3.77f*fit+5.3f*(1-fit),1.42f*fit,0xffb348,clamp((intro-10.46f)*2.2f)*(.98f+.09f*(float)Math.sin(t*2)),true);
            if(greeting){
                float width=Math.min(7.66f*fit,aspect*12.6f);
                useQuad(script);
                scalar(script,"amount",clamp((intro-11.55f)*.72f));
                glUniform4f(glGetUniformLocation(script,"box"),0,-.774f*fit+1.06f*(1-fit),width/(aspect*5),width/37.5f);
                glBindTexture(GL_TEXTURE_2D,lettering);
                drawQuad();
            }
        }
        if(intro<11.2f) opening(fit);
    }

    private void opening(float fit){
        additive();
        if(intro<3.67f){
            float u=Math.min(1,intro/3.31f);
            for(int i=0;i<3;i++){
                float start=1.84f+i*2.094395f;
                float a=start-2.14f*u-6.75f*u*u;
                float r=3.44f*(1-u);
                float x=(float)Math.cos(a)*r*Math.min(1.55f,aspect);
                float y=(float)Math.sin(a)*r;
                comet(start,0,intro,1,COMETS[i]);
                glow(x,y,1.05f,COMETS[i],1.22f*clamp((3.53f-intro)*5),false);
            }
        }
        if(intro>3.86f){
            use(dust);
            scalar(dust,"intro",intro);
            scalar(dust,"fit",fit);
            if(intro<5.19f){
                scalar(dust,"lines",1);
                grains.rays();
            }
            scalar(dust,"lines",0);
            grains.points();
        }
        if(intro>3.12f && intro<5.14f){
            float age=intro-3.86f;
            float charge=clamp((intro-3.12f)*5)*(1-clamp(age*2.8f));
            float flash=(float)Math.exp(-Math.abs(age-.10f)*(age<.10f?18:5.8));
            glow(0,0,3.6f+4*flash,0xffbd73,charge*.91f+flash*3.25f,false);
            glow(0,0,1.3f+1.9f*flash,0xffe4bf,charge*.66f+flash*1.54f,false);
        }
    }
    private void firework(Flight f){
        float age=f.age;
        if(age<=-1)return;
        float x=f.x*5*aspect;
        float size=f.radius*Math.min(1.83f,1.49f*aspect);
        if(age<.48f){
            comet(x,f.y,age,0,0xffcb79);
            if(age<0){
                float u=1+age;
                glow(x+.14f*(float)Math.sin(u*3.14f),f.y-(6+f.y)*(1-u)*(1-.43f*u),.50f,0xffc974,.77f,false);
            }
        }
        if(age<=0)return;
        int hue=HUE[f.color];
        if(age<.75f)glow(x,f.y,.94f*size,hue,1.34f*(float)Math.exp(-6*age),false);
        use(sparks);
        center(sparks,x,f.y);
        scalar(sparks,"age",age);
        scalar(sparks,"style",f.style);
        scalar(sparks,"radius",size);
        rgb(sparks,"hue",hue);
        rgb(sparks,"accent",LIGHT[f.color]);
        burst.points();
    }
    private void glow(float x,float y,float radius,int color,float intensity,boolean star){
        useQuad(flare);
        center(flare,x,y);
        scalar(flare,"radius",radius);
        scalar(flare,"power",intensity);
        scalar(flare,"star",star?1:0);
        rgb(flare,"hue",color);
        drawQuad();
    }
    private void comet(float x,float y,float age,int kind,int color){
        use(trail);
        center(trail,x,y);
        scalar(trail,"age",age);
        scalar(trail,"kind",kind);
        rgb(trail,"hue",color);
        tail.points();
    }

    private int shaders(String v,String f) throws IOException{
        return program(source("night/"+v+".vert"),source("night/"+f+".frag"));
    }
    private static float clamp(float f){return Math.max(0,Math.min(1,f));}
    private static void additive(){glBlendFuncSeparate(GL_ONE,GL_ONE,GL_ZERO,GL_ONE);}
    private static void scalar(int p,String name,float x){glUniform1f(glGetUniformLocation(p,name),x);}
    private static void center(int p,float x,float y){glUniform2f(glGetUniformLocation(p,"center"),x,y);}
    private static void rgb(int p,String name,int color){
        glUniform3f(glGetUniformLocation(p,name),(color>>16)/255f,((color>>8)&255)/255f,(color&255)/255f);
    }
    private void use(int program){
        glUseProgram(program);
        scalar(program,"aspect",aspect);
        scalar(program,"pixels",pixels);
        scalar(program,"t",t);
    }
    private void useQuad(int p){
        use(p);
        glBindBuffer(GL_ARRAY_BUFFER,0);
        glEnableVertexAttribArray(0);
        glVertexAttribPointer(0,2,GL_FLOAT,false,0,quad);
    }
    private static void drawQuad(){glDrawArrays(GL_TRIANGLE_STRIP,0,4);}

    private final class Mesh {
        private final int buffer,count,stride;
        Mesh(String name,int floats) throws IOException{
            byte[] bytes=read(name+".bin");
            ByteBuffer data=direct(bytes.length);
            data.put(bytes).rewind();
            stride=floats*4;
            count=bytes.length/stride;
            buffer=upload(data,bytes.length);
        }
        Mesh(FloatBuffer data){
            stride=8;
            count=data.capacity()/2;
            buffer=upload(data,data.capacity()*4);
        }
        private int upload(Buffer data,int n){
            int[] id=new int[1];
            glGenBuffers(1,id,0);
            glBindBuffer(GL_ARRAY_BUFFER,id[0]);
            glBufferData(GL_ARRAY_BUFFER,n,data,GL_STATIC_DRAW);
            return id[0];
        }
        void rays(){
            glBindBuffer(GL_ARRAY_BUFFER,buffer);
            glVertexAttribPointer(0,2,GL_FLOAT,false,stride,0);
            glDrawArrays(GL_LINES,0,8000);
        }
        void plane(){
            glBindBuffer(GL_ARRAY_BUFFER,buffer);
            glVertexAttribPointer(0,2,GL_FLOAT,false,stride,0);
            glDrawArrays(GL_TRIANGLE_STRIP,0,count);
        }
        void points(){
            glBindBuffer(GL_ARRAY_BUFFER,buffer);
            glVertexAttribPointer(0,stride==8?2:3,GL_FLOAT,false,stride,0);
            if(stride==40){
                glEnableVertexAttribArray(1);
                glVertexAttribPointer(1,3,GL_FLOAT,false,stride,12);
            }
            if(stride!=8){
                glEnableVertexAttribArray(2);
                glVertexAttribPointer(2,4,GL_FLOAT,false,stride,stride-16);
            }
            glDrawArrays(GL_POINTS,0,count);
            glDisableVertexAttribArray(1);
            glDisableVertexAttribArray(2);
        }
    }
}
