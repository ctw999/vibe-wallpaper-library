attribute vec2 uv;
uniform float aspect,radius;
uniform vec2 center;
varying vec2 v;
void main(){
    v=uv;
    gl_Position=vec4((center+(uv*2.-1.)*radius)/vec2(aspect*5.,5.),0.,1.);
}
