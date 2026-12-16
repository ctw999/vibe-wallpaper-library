attribute vec2 uv;
varying vec2 v;
void main(){
    v=uv;
    gl_Position=vec4(2.*v-1.,0.,1.);
}
